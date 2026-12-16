import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const WhoWeHelpEditor = dynamic(() => import("@/components/Admin/WhoWeHelpPages/WhoWeHelpEditor"), { ssr: false, loading: () => <AdminSkeleton variant="editor" /> });

// /admin/who-we-help/edit?slug=<slug>  (no slug = create a new page)
export default function EditWhoWeHelpPage({ searchParams }) {
	const slug = searchParams?.slug;
	return <WhoWeHelpEditor key={slug || "new"} slug={slug} />;
}
