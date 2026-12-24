import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import Homepage from "@/lib/Model/Homepage/Homepage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanKeywords } from "@/lib/adminPageHelpers";
import { cleanDiscountBar } from "@/lib/discount";

export const dynamic = "force-dynamic";

const FIELDS = ["metaTitle", "metaDescription", "keywords", "googleReviewsCount"];
// sections are saved field by field, so fields the editor doesn't show (e.g. HeroSection.heading) are kept
const SECTIONS = {
	HeroSection: ["html"],
	HowItWorksSection: ["heading", "arr"],
	WhyChooseUsSection: ["heading", "arr"],
	CTASection: ["heading", "html"],
	LinksSection: ["heading", "arr"],
};

const str = (v) => (v === undefined || v === null ? "" : String(v));
// drops list rows left completely empty
const hasText = (item) => ["title", "content", "path"].some((k) => str(item?.[k]).trim());

// GET /api/admin/homepage
export async function GET() {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	const page = await Homepage.findOne().lean();
	if (!page) return Response.json({ message: "The homepage document is missing" }, { status: 404 });
	return Response.json(page);
}

// PUT /api/admin/homepage -> only the fields and sections that changed
export async function PUT(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const body = await request.json();
		const $set = {};

		for (const key of FIELDS) if (body[key] !== undefined) $set[key] = body[key];
		if ($set.keywords !== undefined) $set.keywords = cleanKeywords($set.keywords);
		if ($set.googleReviewsCount !== undefined) {
			const n = Number($set.googleReviewsCount);
			if (!Number.isInteger(n) || n < 0) return Response.json({ message: "Google reviews must be a whole number" }, { status: 400 });
			$set.googleReviewsCount = n;
		}

		if (body.discountBar !== undefined) {
			const { discountBar, error } = cleanDiscountBar(body.discountBar);
			if (error) return Response.json({ message: error }, { status: 400 });
			$set.discountBar = discountBar;
		}

		for (const [section, fields] of Object.entries(SECTIONS)) {
			const value = body[section];
			if (!value || typeof value !== "object") continue;
			for (const field of fields) {
				if (value[field] === undefined) continue;
				$set[`${section}.${field}`] =
					field === "arr" ? (value.arr || []).filter(hasText) : str(value[field]);
			}
		}

		await connectDB();
		if (Object.keys($set).length) {
			const res = await Homepage.updateOne({}, { $set }, { runValidators: true });
			if (res.matchedCount === 0) return Response.json({ message: "The homepage document is missing" }, { status: 404 });
		}

		revalidatePath("/");
		// /pricing sells the homepage's packages and shows the homepage's discount on them
		if ($set.discountBar) revalidatePath("/pricing");

		const page = await Homepage.findOne().lean();
		return Response.json({ success: true, page });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to save the homepage" }, { status: 500 });
	}
}
