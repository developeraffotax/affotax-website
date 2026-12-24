import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import LandingPage from "@/lib/Model/LandingPage/LandingPage";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { TIERS, normalisePrice, servicePageLink, syncServicePageFromLanding, validateTierPrices } from "@/lib/landingPricingSync";
import { cleanKeywords, pick } from "@/lib/adminPageHelpers";
import { cleanDiscountBar } from "@/lib/discount";

export const dynamic = "force-dynamic";

const EDITABLE = [
	"title",
	"metaTitle",
	"metaDescription",
	"keywords",
	"disabled",
	"HeroSection",
	"PricingSection",
	"HowItWorksSection",
	"WhyChooseUsSection",
	"FaqSection",
	"discountBar",
];

// A new page's packages are "Default"/empty until the admin enters prices.
const pricesNotSetUp = (pricing) =>
	TIERS.every((tier) => {
		const v = String(pricing?.[tier]?.pkgPrice ?? "").trim();
		return v === "" || v === "Default";
	});

// GET /api/admin/landing-pages/:slug -> the whole page for the editor
export async function GET(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	const page = await LandingPage.findOne({ slug: params.slug }).lean();
	if (!page) return Response.json({ message: "Landing page not found" }, { status: 404 });

	return Response.json(page);
}

// PUT /api/admin/landing-pages/:slug -> save every section at once.
// Package prices are copied to the "landing-<slug>" service page (what Stripe charges) in the same transaction.
export async function PUT(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	const { slug } = params;

	try {
		const data = pick(await request.json(), EDITABLE);
		if (data.keywords !== undefined) data.keywords = cleanKeywords(data.keywords);

		if (data.discountBar !== undefined) {
			const { discountBar, error } = cleanDiscountBar(data.discountBar);
			if (error) return Response.json({ message: error }, { status: 400 });
			data.discountBar = discountBar;
		}

		// keep the legacy per-section slug fields filled in
		for (const key of ["HeroSection", "HowItWorksSection", "WhyChooseUsSection"]) {
			if (data[key]) data[key].slug = slug;
		}
		if (Array.isArray(data.FaqSection)) data.FaqSection = data.FaqSection.map((f) => ({ ...f, slug }));

		const pricing = data.PricingSection;
		const syncPricing = pricing && !pricesNotSetUp(pricing);
		if (syncPricing) {
			const errors = validateTierPrices(pricing);
			if (errors.length) {
				return Response.json(
					{ message: `Enter a price for all three packages (numbers only, e.g. 99 or 149.50). ${errors.join("; ")}` },
					{ status: 400 },
				);
			}
			TIERS.forEach((tier) => {
				pricing[tier].pkgPrice = normalisePrice(pricing[tier].pkgPrice);
			});
		}

		await connectDB();

		const session = await mongoose.startSession();
		let found = true;
		let sync = null;
		try {
			await session.withTransaction(async () => {
				const res = await LandingPage.updateOne({ slug }, { $set: data }, { session, runValidators: true });
				if (res.matchedCount === 0) {
					found = false;
					return;
				}
				if (syncPricing) sync = await syncServicePageFromLanding(slug, pricing, session);
			});
		} finally {
			await session.endSession();
		}

		if (!found) return Response.json({ message: "Landing page not found" }, { status: 404 });

		revalidatePath(`/services/${slug}`);

		const page = await LandingPage.findOne({ slug }).lean();
		return Response.json({ success: true, page, sync });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to save landing page" }, { status: 500 });
	}
}

// DELETE /api/admin/landing-pages/:slug -> the landing page and its landing-<slug> checkout prices
export async function DELETE(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	const { slug } = params;

	try {
		await connectDB();
		const session = await mongoose.startSession();
		let found = false;
		try {
			await session.withTransaction(async () => {
				const res = await LandingPage.deleteOne({ slug }, { session });
				found = res.deletedCount > 0;
				if (!found) return;

				const prices = await ServicePage.findOneAndDelete({ link: servicePageLink(slug) }, { session, projection: { _id: 1 } }).lean();
				if (prices) {
					await ServicePage.updateMany({ "suggestedPackages.service": prices._id }, { $pull: { suggestedPackages: { service: prices._id } } }, { session });
				}
			});
		} finally {
			await session.endSession();
		}
		if (!found) return Response.json({ message: "Page not found" }, { status: 404 });

		revalidatePath(`/services/${slug}`);
		revalidatePath("/services");
		return Response.json({ success: true });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to delete page" }, { status: 500 });
	}
}
