import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const LandingPageEditor = dynamic(() => import("@/components/Admin/LandingPages/LandingPageEditor"), { ssr: false, loading: () => <AdminSkeleton variant="editor" /> });

// /admin/landing-page/edit?slug=<slug>  (no slug = create a new page)
export default function EditLandingPage({ searchParams }) {
	const slug = searchParams?.slug;
	return <LandingPageEditor key={slug || "new"} slug={slug} />;
}
