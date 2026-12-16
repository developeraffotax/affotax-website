import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import LocationPage from "@/lib/Model/LocationPage/LocationPage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { SLUG_REGEX, locationPath, pickLocationPageData } from "@/lib/locationPageData";

export const dynamic = "force-dynamic";

// GET /api/location-pages  -> list for the admin table
export async function GET() {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		await connectDB();
		const pages = await LocationPage.find({})
			.select("slug name metaTitle disabled updatedAt")
			.sort({ slug: 1 })
			.lean();

		return Response.json(pages);
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to load location pages" }, { status: 500 });
	}
}

// POST /api/location-pages  -> create a page
export async function POST(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const data = pickLocationPageData(await request.json());

		if (!data.slug || !SLUG_REGEX.test(data.slug)) {
			return Response.json(
				{ message: "Slug must be lowercase letters, numbers and hyphens (e.g. accountants-in-york)" },
				{ status: 400 },
			);
		}

		await connectDB();
		const page = await LocationPage.create(data);

		revalidatePath(locationPath(page.slug));
		revalidatePath("/sitemap.xml");

		return Response.json(page, { status: 201 });
	} catch (error) {
		console.log(error);
		if (error?.code === 11000) {
			return Response.json({ message: "A location page with this slug already exists" }, { status: 409 });
		}
		return Response.json({ message: "Failed to create location page" }, { status: 500 });
	}
}
