import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import PricingPage from "@/lib/Model/PricingPage/PricingPage";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { TIERS, normalisePrice, validateTierPrices } from "@/lib/landingPricingSync";

export const dynamic = "force-dynamic";

// The /pricing page (and its copy on the homepage) charges through this link-less service page.
// Its three price _ids are hard-coded in components/Home/Subpages/ChoosePackage/ChoosePackage.jsx.
const PRICING_SERVICE_ID = "66e3edd95958a272b4d359c4";
const PRICE_IDS = ["66e3edbe001f439adee69a87", "66e3edbe001f439adee69a88", "66e3edbe001f439adee69a89"];

const str = (v) => (v === undefined || v === null ? "" : String(v));

// GET /api/admin/pricing-page
export async function GET() {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	const page = await PricingPage.findOne().lean();
	return Response.json(page || {});
}

// PUT /api/admin/pricing-page -> body: { title, first, second, third, finalArr }
export async function PUT(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const body = await request.json();

		const errors = validateTierPrices(body);
		if (errors.length) return Response.json({ message: errors.join(". ") }, { status: 400 });

		const finalArr = (body.finalArr || []).map(str).filter((s) => s.trim());
		const data = { title: str(body.title), finalArr };
		TIERS.forEach((tier) => {
			const t = body[tier] || {};
			data[tier] = {
				pkgName: str(t.pkgName),
				pkgPrice: normalisePrice(t.pkgPrice),
				pkgTurnover: str(t.pkgTurnover),
				footerText: str(t.footerText),
				packageIncludes: (t.packageIncludes || []).map(str).filter((s) => finalArr.includes(s)),
			};
		});

		await connectDB();
		const session = await mongoose.startSession();
		let checkoutSynced = false;
		try {
			await session.withTransaction(async () => {
				const existing = await PricingPage.findOne({}, { _id: 1 }).session(session);
				if (existing) await PricingPage.updateOne({ _id: existing._id }, { $set: data }, { session });
				else await PricingPage.create([data], { session });

				// what checkout charges: update the three prices in place, keeping their _ids and add-ons
				const service = await ServicePage.findById(PRICING_SERVICE_ID, { "prices._id": 1 }).session(session).lean();
				if (service) {
					const $set = {};
					const toAdd = [];
					TIERS.forEach((tier, i) => {
						const fields = {
							priceTitle: data[tier].pkgName,
							priceContent: data[tier].pkgTurnover,
							price: data[tier].pkgPrice,
							packageIncludes: data[tier].packageIncludes,
						};
						const index = (service.prices || []).findIndex((p) => String(p._id) === PRICE_IDS[i]);
						if (index >= 0) Object.entries(fields).forEach(([k, v]) => ($set[`prices.${index}.${k}`] = v));
						else toAdd.push({ _id: new mongoose.Types.ObjectId(PRICE_IDS[i]), ...fields, addOns: [] });
					});
					const update = { $set };
					if (toAdd.length) update.$push = { prices: { $each: toAdd } };
					await ServicePage.updateOne({ _id: PRICING_SERVICE_ID }, update, { session });
					checkoutSynced = true;
				}
			});
		} finally {
			await session.endSession();
		}

		revalidatePath("/");
		revalidatePath("/pricing");

		const page = await PricingPage.findOne().lean();
		return Response.json({ success: true, page, checkoutSynced });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to save the pricing page" }, { status: 500 });
	}
}
