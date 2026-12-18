import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import Page from "@/lib/Model/Page/Page";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { RESERVED_SLUGS, SLUG_REGEX, cleanKeywords } from "@/lib/adminPageHelpers";

export const dynamic = "force-dynamic";

// GET /api/admin/service-pages -> list for the admin table, in the shape PagesTable expects
export async function GET() {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	// a page without a link holds the /pricing page's checkout prices; the Pricing Page editor manages it
	const pages = await ServicePage.find({ link: { $nin: [null, ""] } }, { link: 1, title: 1, metaTitle: 1, disabled: 1, pageType: 1, "prices._id": 1 }).lean();

	// service pages first, then the landing pages' prices; the sort is stable, so each group keeps its order
	const typeRank = (p) => (p.pageType === "pricing_only" ? 1 : 0);
	pages.sort((a, b) => typeRank(a) - typeRank(b));

	return Response.json(
		pages.map((p) => ({
			_id: p._id,
			slug: p.link,
			title: p.title,
			metaTitle: p.metaTitle,
			disabled: !!p.disabled,
			pageType: p.pageType || "service",
			packages: p.prices?.length || 0,
			// ServicePage has no timestamps; the ObjectId holds the creation time
			createdAt: p._id.getTimestamp(),
		}))
	);
}

// POST /api/admin/service-pages -> create a service page (served at /<slug>)
export async function POST(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const body = await request.json();
		const slug = String(body.slug || "").trim().toLowerCase();
		const title = String(body.title || "").trim();

		if (!title) return Response.json({ message: "Page title is required" }, { status: 400 });
		if (!SLUG_REGEX.test(slug)) {
			return Response.json({ message: "URL must be lowercase letters, numbers and hyphens (e.g. vat-registration)" }, { status: 400 });
		}
		if (slug.startsWith("landing-")) {
			return Response.json(
				{ message: 'URLs starting with "landing-" hold a landing page\'s checkout prices and are created with the landing page. Create a landing page instead.' },
				{ status: 400 }
			);
		}
		if (RESERVED_SLUGS.includes(slug)) {
			return Response.json({ message: `"/${slug}" is already used by another page on the site` }, { status: 409 });
		}

		await connectDB();

		const [existingService, existingPage] = await Promise.all([ServicePage.exists({ link: slug }), Page.exists({ slug })]);
		if (existingService) return Response.json({ message: `A service page at "/${slug}" already exists` }, { status: 409 });
		if (existingPage) return Response.json({ message: `"/${slug}" is already used by a who-we-help page` }, { status: 409 });

		await ServicePage.create({
			link: slug,
			title,
			pageType: "service",
			metaTitle: body.metaTitle || title,
			metaDescription: body.metaDescription || "",
			keywords: cleanKeywords(body.keywords),
			content: "",
			prices: [],
			benefitsTitle: "",
			benefits: [],
			faqs: [],
			suggestedPackages: [],
		});

		revalidatePath(`/${slug}`);
		revalidatePath("/services");
		return Response.json({ success: true, slug }, { status: 201 });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to create page" }, { status: 500 });
	}
}
