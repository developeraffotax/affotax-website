import { cache } from "react";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/connectDB";
import LocationPage from "@/lib/Model/LocationPage/LocationPage";
import LocationTemplate from "@/components/Location/LocationTemplate";

// Built at build time from MongoDB; admin edits call revalidatePath(`/location/<slug>`).
export const dynamic = "force-static";
// Pages created after the build are rendered on first request, then cached.
export const dynamicParams = true;

export async function generateStaticParams() {
	await connectDB();
	const pages = await LocationPage.find({ disabled: { $ne: true } })
		.select("slug")
		.lean();

	return pages.map((p) => ({ slug: p.slug }));
}

const getLocationPage = cache(async (slug) => {
	await connectDB();
	const page = await LocationPage.findOne({
		slug,
		disabled: { $ne: true },
	}).lean();

	return page ? JSON.parse(JSON.stringify(page)) : null;
});

export async function generateMetadata({ params }) {
	const page = await getLocationPage(params.slug);
	if (!page) return {};

	return {
		title: page.metaTitle,
		description: page.metaDescription,
		keywords: page.keywords,
		metadataBase: new URL("https://affotax.com"),
		alternates: {
			canonical: page.canonical || `/location/${page.slug}`,
		},
	};
}

export default async function LocationSlugPage({ params }) {
	const page = await getLocationPage(params.slug);
	if (!page) notFound();

	return <LocationTemplate page={page} />;
}
