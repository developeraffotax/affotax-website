import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import Page from "@/lib/Model/Page/Page";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanKeywords, pick } from "@/lib/adminPageHelpers";

export const dynamic = "force-dynamic";

// HeroSection / OurServicesSection / WhyChooseUsSection may be null: null hides the section on the page.
const EDITABLE = [
	"title",
	"metaTitle",
	"metaDescription",
	"keywords",
	"disabled",
	"HeroSection",
	"ContentWithImageSection",
	"OurServicesSection",
	"WhyChooseUsSection",
];

// GET /api/admin/who-we-help-pages/:slug
export async function GET(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	const page = await Page.findOne({ slug: params.slug }).lean();
	if (!page) return Response.json({ message: "Page not found" }, { status: 404 });

	return Response.json(page);
}

// PUT /api/admin/who-we-help-pages/:slug -> save every section at once
export async function PUT(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	const { slug } = params;

	try {
		const data = pick(await request.json(), EDITABLE);
		if (data.keywords !== undefined) data.keywords = cleanKeywords(data.keywords);

		for (const key of ["HeroSection", "OurServicesSection", "WhyChooseUsSection"]) {
			if (data[key]) data[key].slug = slug;
		}
		if (Array.isArray(data.ContentWithImageSection)) {
			data.ContentWithImageSection = data.ContentWithImageSection.map((s) => ({ ...s, slug }));
		}

		await connectDB();
		const res = await Page.updateOne({ slug }, { $set: data }, { runValidators: true });
		if (res.matchedCount === 0) return Response.json({ message: "Page not found" }, { status: 404 });

		revalidatePath(`/${slug}`);

		const page = await Page.findOne({ slug }).lean();
		return Response.json({ success: true, page });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to save page" }, { status: 500 });
	}
}

// DELETE /api/admin/who-we-help-pages/:slug
export async function DELETE(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		await connectDB();
		const res = await Page.deleteOne({ slug: params.slug });
		if (res.deletedCount === 0) return Response.json({ message: "Page not found" }, { status: 404 });

		revalidatePath(`/${params.slug}`);
		return Response.json({ success: true });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to delete page" }, { status: 500 });
	}
}
