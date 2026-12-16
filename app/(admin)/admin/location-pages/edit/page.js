import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const LocationPageEditor = dynamic(() => import("@/components/Admin/LocationPages/LocationPageEditor"), { ssr: false, loading: () => <AdminSkeleton variant="editor" /> });

// /admin/location-pages/edit?slug=<slug>
export default function EditLocationPage({ searchParams }) {
	const slug = searchParams?.slug;
	return <LocationPageEditor key={slug} slug={slug} />;
}
