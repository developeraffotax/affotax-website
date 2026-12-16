import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import LandingPage from "@/lib/Model/LandingPage/LandingPage";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { servicePageLink } from "@/lib/landingPricingSync";
import { SLUG_REGEX, cleanKeywords } from "@/lib/adminPageHelpers";

export const dynamic = "force-dynamic";

// POST /api/admin/landing-pages -> create a landing page and its "landing-<slug>" pricing service page
export async function POST(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const body = await request.json();
		const slug = String(body.slug || "").trim().toLowerCase();
		const title = String(body.title || "").trim();

		if (!title) return Response.json({ message: "Page title is required" }, { status: 400 });
		if (!SLUG_REGEX.test(slug)) {
			return Response.json({ message: "Slug must be lowercase letters, numbers and hyphens (e.g. vat-returns-online)" }, { status: 400 });
		}

		await connectDB();

		const [existingLanding, existingService] = await Promise.all([
			LandingPage.exists({ slug }),
			ServicePage.exists({ link: servicePageLink(slug) }),
		]);
		if (existingLanding || existingService) {
			return Response.json({ message: `A landing page with the slug "${slug}" already exists` }, { status: 409 });
		}

		const seo = {
			metaTitle: body.metaTitle || title,
			metaDescription: body.metaDescription || "",
			keywords: cleanKeywords(body.keywords),
		};

		const session = await mongoose.startSession();
		try {
			await session.withTransaction(async () => {
				await LandingPage.create(
					[
						{
							title,
							slug,
							...seo,
							HeroSection: { slug, heading: title, html: "", imageUrl: "", btnText: "", btnLink: "" },
							PricingSection: { title: "" }, // packages default to "Default" until prices are entered
							HowItWorksSection: { slug, heading: "", arr: [] },
							WhyChooseUsSection: { slug, heading: "", shortDescription: "", arr: [] },
							OurServicesSection: { slug, arr: [] },
							ContentWithImageSection: [],
							FaqSection: [],
						},
					],
					{ session },
				);
				await ServicePage.create(
					[{ link: servicePageLink(slug), title, pageType: "pricing_only", prices: [], ...seo }],
					{ session },
				);
			});
		} finally {
			await session.endSession();
		}

		revalidatePath(`/services/${slug}`);
		return Response.json({ success: true, slug }, { status: 201 });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to create landing page" }, { status: 500 });
	}
}
