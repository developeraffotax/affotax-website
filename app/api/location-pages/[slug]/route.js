import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import LocationPage from "@/lib/Model/LocationPage/LocationPage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { SLUG_REGEX, locationPath, pickLocationPageData } from "@/lib/locationPageData";

export const dynamic = "force-dynamic";

const notFound = () => Response.json({ message: "Location page not found" }, { status: 404 });

// GET /api/location-pages/:slug
export async function GET(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		await connectDB();
		const page = await LocationPage.findOne({ slug: params.slug }).lean();
		if (!page) return notFound();

		return Response.json(page);
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to load location page" }, { status: 500 });
	}
}

// PUT /api/location-pages/:slug  -> update, then revalidate the live page
export async function PUT(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const data = pickLocationPageData(await request.json());

		if (data.slug !== undefined && !SLUG_REGEX.test(data.slug)) {
			return Response.json(
				{ message: "Slug must be lowercase letters, numbers and hyphens (e.g. accountants-in-york)" },
				{ status: 400 },
			);
		}

		await connectDB();
		const page = await LocationPage.findOneAndUpdate(
			{ slug: params.slug },
			{ $set: data },
			{ new: true, runValidators: true },
		).lean();
		if (!page) return notFound();

		revalidatePath(locationPath(page.slug));
		if (page.slug !== params.slug) revalidatePath(locationPath(params.slug));
		revalidatePath("/sitemap.xml");

		return Response.json(page);
	} catch (error) {
		console.log(error);
		if (error?.code === 11000) {
			return Response.json({ message: "A location page with this slug already exists" }, { status: 409 });
		}
		return Response.json({ message: "Failed to update location page" }, { status: 500 });
	}
}

// DELETE /api/location-pages/:slug
export async function DELETE(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		await connectDB();
		const deleted = await LocationPage.findOneAndDelete({ slug: params.slug });
		if (!deleted) return notFound();

		revalidatePath(locationPath(params.slug));
		revalidatePath("/sitemap.xml");

		return Response.json({ success: true });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to delete location page" }, { status: 500 });
	}
}
