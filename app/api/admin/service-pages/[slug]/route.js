import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import LandingPage from "@/lib/Model/LandingPage/LandingPage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanKeywords, pick } from "@/lib/adminPageHelpers";
import { landingSlugFromLink, normalisePrice, syncLandingFromServicePage } from "@/lib/landingPricingSync";
import { cleanDiscountBar } from "@/lib/discount";

export const dynamic = "force-dynamic";

const EDITABLE = [
	"title",
	"metaTitle",
	"metaDescription",
	"keywords",
	"disabled",
	"canonical",
	"content",
	"prices",
	"benefitsTitle",
	"benefits",
	"faqs",
	"suggestedPackages",
	"discountBar",
];

const str = (v) => (v === undefined || v === null ? "" : String(v));
const isId = (v) => mongoose.isValidObjectId(v);
// keep an existing _id so carts and suggested packages that point at it keep working
const withId = (item, rest) => (isId(item?._id) ? { _id: item._id, ...rest } : rest);

// Checks and tidies the packages; returns { prices } or { error }.
function cleanPrices(prices) {
	if (!Array.isArray(prices)) return { error: "Packages are missing" };
	const out = [];
	for (const [i, p] of prices.entries()) {
		const name = str(p.priceTitle).trim();
		const label = `Package ${i + 1}${name ? ` (${name})` : ""}`;
		if (!name) return { error: `${label}: enter a package name` };
		const price = normalisePrice(p.price);
		if (price === null) return { error: `${label}: "${str(p.price)}" is not a valid price, use a number like 99 or 99.50` };

		const addOns = [];
		// text is stored as typed (only blank entries are dropped); prices are normalised for Stripe
		for (const a of p.addOns || []) {
			const addOnName = str(a.priceTitle).trim();
			if (!addOnName && !str(a.price).trim()) continue; // empty row
			const addOnPrice = normalisePrice(a.price);
			if (!addOnName) return { error: `${label}: an add-on is missing its name` };
			if (addOnPrice === null) return { error: `${label}, add-on "${addOnName}": "${str(a.price)}" is not a valid price` };
			addOns.push(withId(a, { priceTitle: str(a.priceTitle), price: addOnPrice, isChecked: !!a.isChecked }));
		}

		out.push(
			withId(p, {
				priceTitle: str(p.priceTitle),
				priceContent: str(p.priceContent),
				price,
				packageIncludes: (p.packageIncludes || []).map(str).filter((s) => s.trim()),
				addOns,
			})
		);
	}
	return { prices: out };
}

// "https://affotax.com/foo/" or "/foo" -> "foo"; the page renders it as `/${canonical}`
const cleanCanonical = (v) =>
	str(v)
		.trim()
		.replace(/^https?:\/\/[^/]+/i, "")
		.replace(/^\/+|\/+$/g, "");

// GET /api/admin/service-pages/:slug
export async function GET(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	const page = await ServicePage.findOne({ link: params.slug }).lean();
	if (!page) return Response.json({ message: "Page not found" }, { status: 404 });

	return Response.json(page);
}

// PUT /api/admin/service-pages/:slug -> save the whole page at once
export async function PUT(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	const { slug } = params;

	try {
		const data = pick(await request.json(), EDITABLE);

		if (data.keywords !== undefined) data.keywords = cleanKeywords(data.keywords);
		if (data.canonical !== undefined) data.canonical = cleanCanonical(data.canonical);
		if (data.disabled !== undefined) data.disabled = !!data.disabled;

		if (data.prices !== undefined) {
			const { prices, error } = cleanPrices(data.prices);
			if (error) return Response.json({ message: error }, { status: 400 });
			data.prices = prices;
		}
		if (data.discountBar !== undefined) {
			const { discountBar, error } = cleanDiscountBar(data.discountBar);
			if (error) return Response.json({ message: error }, { status: 400 });
			data.discountBar = discountBar;
		}
		if (data.benefits !== undefined) {
			data.benefits = (data.benefits || [])
				.map((b) => withId(b, { heading: str(b.heading), paragraph: str(b.paragraph) }))
				.filter((b) => b.heading.trim() || b.paragraph.trim());
		}
		if (data.faqs !== undefined) {
			data.faqs = (data.faqs || [])
				.map((f) => withId(f, { question: str(f.question), answer: str(f.answer) }))
				.filter((f) => f.question.trim());
		}

		await connectDB();

		const current = await ServicePage.findOne({ link: slug }, { _id: 1, pageType: 1, "prices._id": 1 }).lean();
		if (!current) return Response.json({ message: "Page not found" }, { status: 404 });

		if (data.suggestedPackages !== undefined) {
			const wanted = (data.suggestedPackages || []).filter((s) => isId(s?.service) && isId(s?.priceId));
			// drop suggestions whose service or package no longer exists
			const services = await ServicePage.find({ _id: { $in: wanted.map((s) => s.service) } }, { "prices._id": 1 }).lean();
			const validPrice = new Set(services.flatMap((s) => (s.prices || []).map((p) => `${s._id}:${p._id}`)));
			const seen = new Set();
			data.suggestedPackages = wanted
				.filter((s) => validPrice.has(`${s.service}:${s.priceId}`))
				.filter((s) => !seen.has(`${s.service}:${s.priceId}`) && seen.add(`${s.service}:${s.priceId}`))
				.map((s) => ({ service: s.service, priceId: s.priceId }));
		}

		// the editor sends only the fields that changed
		if (Object.keys(data).length) await ServicePage.updateOne({ link: slug }, { $set: data }, { runValidators: true });

		// packages that were removed: stop other pages suggesting them
		if (data.prices) {
			const kept = new Set(data.prices.filter((p) => p._id).map((p) => String(p._id)));
			const removed = (current.prices || []).map((p) => p._id).filter((id) => !kept.has(String(id)));
			if (removed.length) {
				await ServicePage.updateMany({ "suggestedPackages.priceId": { $in: removed } }, { $pull: { suggestedPackages: { priceId: { $in: removed } } } });
			}
		}

		revalidatePath("/services");
		if (current.pageType !== "pricing_only") revalidatePath(`/${slug}`);

		// a landing page's checkout prices: copy them back to the landing page
		let landingSync = null;
		if (landingSlugFromLink(slug) && data.prices) {
			landingSync = await syncLandingFromServicePage(slug, data.prices);
			if (landingSync) revalidatePath(`/services/${landingSync.slug}`);
		}

		const page = await ServicePage.findOne({ link: slug }).lean();
		return Response.json({ success: true, page, landingSynced: !!landingSync?.synced });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to save page" }, { status: 500 });
	}
}

// DELETE /api/admin/service-pages/:slug
export async function DELETE(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	const { slug } = params;

	try {
		await connectDB();

		const landingSlug = landingSlugFromLink(slug);
		if (landingSlug && (await LandingPage.exists({ slug: landingSlug }))) {
			return Response.json(
				{ message: `These are the checkout prices of the landing page /services/${landingSlug}. Delete the landing page instead.` },
				{ status: 409 }
			);
		}

		const page = await ServicePage.findOneAndDelete({ link: slug }, { projection: { _id: 1 } }).lean();
		if (!page) return Response.json({ message: "Page not found" }, { status: 404 });

		await ServicePage.updateMany({ "suggestedPackages.service": page._id }, { $pull: { suggestedPackages: { service: page._id } } });

		revalidatePath("/services");
		revalidatePath(`/${slug}`);
		return Response.json({ success: true });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to delete page" }, { status: 500 });
	}
}
