import dynamic from "next/dynamic";

const LocationPageEditor = dynamic(() => import("@/components/Admin/LocationPages/LocationPageEditor"), { ssr: false });

// /admin/location-pages/edit?slug=<slug>
export default function EditLocationPage({ searchParams }) {
	const slug = searchParams?.slug;
	return <LocationPageEditor key={slug} slug={slug} />;
}
