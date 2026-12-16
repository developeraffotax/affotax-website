import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import Page from "@/lib/Model/Page/Page";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { SLUG_REGEX, cleanKeywords } from "@/lib/adminPageHelpers";
import { predefinedWhoWeHelpSlugs } from "@/data/constants";

export const dynamic = "force-dynamic";

// Fixed routes under app/(user) win over /[slug], so a page with one of these slugs could never be shown.
const RESERVED_SLUGS = [
	"about-us", "blog", "cart", "checkout", "contact-us", "location", "order-success", "pricing",
	"privacy-policy", "services", "terms-and-conditions", "thank-you", "whowehelp", "admin", "login", "api",
];

// POST /api/admin/who-we-help-pages -> create a who-we-help page (served at /<slug>)
export async function POST(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const body = await request.json();
		const slug = String(body.slug || "").trim().toLowerCase();
		const title = String(body.title || "").trim();

		if (!title) return Response.json({ message: "Page title is required" }, { status: 400 });
		if (!SLUG_REGEX.test(slug)) {
			return Response.json({ message: "Slug must be lowercase letters, numbers and hyphens (e.g. dentist-accountants)" }, { status: 400 });
		}
		if (RESERVED_SLUGS.includes(slug) || predefinedWhoWeHelpSlugs.includes(slug)) {
			return Response.json({ message: `"/${slug}" is already used by another page on the site` }, { status: 409 });
		}

		await connectDB();

		const [existingPage, existingService] = await Promise.all([
			Page.exists({ slug }),
			ServicePage.exists({ link: slug }),
		]);
		if (existingPage) return Response.json({ message: `A who-we-help page with the slug "${slug}" already exists` }, { status: 409 });
		if (existingService) return Response.json({ message: `"/${slug}" is already used by a service page` }, { status: 409 });

		await Page.create({
			title,
			slug,
			metaTitle: body.metaTitle || title,
			metaDescription: body.metaDescription || "",
			keywords: cleanKeywords(body.keywords),
			HeroSection: { slug, heading: title, html: "", imageUrl: "", btnText: "Get Started", btnLink: "/contact-us" },
			ContentWithImageSection: [],
			OurServicesSection: null,
			WhyChooseUsSection: null,
		});

		revalidatePath(`/${slug}`);
		return Response.json({ success: true, slug }, { status: 201 });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to create page" }, { status: 500 });
	}
}
