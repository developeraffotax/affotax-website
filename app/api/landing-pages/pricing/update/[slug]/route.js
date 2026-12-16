import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import LandingPage from "@/lib/Model/LandingPage/LandingPage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { TIERS, normalisePrice, syncServicePageFromLanding, validateTierPrices } from "@/lib/landingPricingSync";

// POST /api/landing-pages/pricing/update/:slug
// Saves the landing page pricing UI and copies each package's price to the matching
// "landing-<slug>" service page, which is what checkout/Stripe charges. Both writes share a transaction.
export async function POST(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	const { slug } = params;

	try {
		const pricingSection = await request.json();
		delete pricingSection.slug; // not part of the schema

		const errors = validateTierPrices(pricingSection);
		if (errors.length) {
			return Response.json({ message: `Prices must be numbers, e.g. 99 or 149.50. ${errors.join("; ")}` }, { status: 400 });
		}
		TIERS.forEach((tier) => {
			pricingSection[tier].pkgPrice = normalisePrice(pricingSection[tier].pkgPrice);
		});

		await connectDB();

		const session = await mongoose.startSession();
		let sync;
		let found = true;
		try {
			await session.withTransaction(async () => {
				const res = await LandingPage.updateOne({ slug }, { $set: { PricingSection: pricingSection } }, { session });
				if (res.matchedCount === 0) {
					found = false;
					return;
				}
				sync = await syncServicePageFromLanding(slug, pricingSection, session);
			});
		} finally {
			await session.endSession();
		}

		if (!found) return Response.json({ message: "Page Not Found" }, { status: 404 });

		revalidatePath(`/services/${slug}`);

		return Response.json({ success: true, sync }, { status: 201 });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to update pricing Page" }, { status: 500 });
	}
}




























// try {
// 	const db = await connectDB();

// 	const HeroSection = {
// 		heading,
// 		slug,
// 		imageUrl,
// 		html,
// 		btnText,
// 		btnLink
// 	}
// 	console.log(slug)
// 	// update here
// 	const res = await LandingPage.updateOne({slug: slug}, {$set: {
// 		HeroSection : HeroSection
// 	}})


// 	if (res.modifiedCount === 0) {
// 		return {
// 			success: false,
// 		};
// 	}

// 	return {
// 		success: true,
// 	};
// } catch (error) {
// 	console.log(error)
// 	return {
// 		success: false,
// 	};
// }