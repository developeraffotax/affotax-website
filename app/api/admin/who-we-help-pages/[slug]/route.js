import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import Page from "@/lib/Model/Page/Page";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanKeywords, pick } from "@/lib/adminPageHelpers";
import { PAGE_FONTS, normalizeHero, normalizeSection, normalizeWhoWeHelpPage } from "@/lib/whoWeHelpPage";

export const dynamic = "force-dynamic";

const SETTINGS = ["title", "metaTitle", "metaDescription", "keywords", "disabled", "font"];

// The fixed layout a page had before `sections`; removed once the page is saved with sections.
const LEGACY_FIELDS = { ContentWithImageSection: "", OurServicesSection: "", WhyChooseUsSection: "" };

// GET /api/admin/who-we-help-pages/:slug -> the page in the editor's shape (see lib/whoWeHelpPage.js)
export async function GET(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	const page = await Page.findOne({ slug: params.slug }).lean();
	if (!page) return Response.json({ message: "Page not found" }, { status: 404 });

	return Response.json(normalizeWhoWeHelpPage(page));
}

// PUT /api/admin/who-we-help-pages/:slug -> save the settings, the hero and the sections
export async function PUT(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	const { slug } = params;

	try {
		const body = await request.json();
		const data = pick(body, SETTINGS);
		if (data.keywords !== undefined) data.keywords = cleanKeywords(data.keywords);
		if (data.font !== undefined && !PAGE_FONTS.includes(data.font)) data.font = "default";

		// null hides the hero
		if (body.HeroSection !== undefined) data.HeroSection = normalizeHero(body.HeroSection);

		const update = { $set: data };
		if (body.sections !== undefined) {
			if (!Array.isArray(body.sections)) return Response.json({ message: "sections must be a list" }, { status: 400 });
			data.sections = body.sections.map(normalizeSection).filter(Boolean);
			update.$unset = LEGACY_FIELDS;
		}

		await connectDB();
		// strict "throw": refuse to save rather than silently drop a field the loaded schema doesn't know
		const res = await Page.updateOne({ slug }, update, { runValidators: true, strict: "throw" });
		if (res.matchedCount === 0) return Response.json({ message: "Page not found" }, { status: 404 });

		revalidatePath(`/${slug}`);
		revalidatePath("/sitemap.xml"); // a page hidden or shown again changes the sitemap

		const page = await Page.findOne({ slug }).lean();
		return Response.json({ success: true, page: normalizeWhoWeHelpPage(page) });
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
		revalidatePath("/sitemap.xml");
		return Response.json({ success: true });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to delete page" }, { status: 500 });
	}
}
