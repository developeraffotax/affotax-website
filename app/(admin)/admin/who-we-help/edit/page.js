import dynamic from "next/dynamic";

const WhoWeHelpEditor = dynamic(() => import("@/components/Admin/WhoWeHelpPages/WhoWeHelpEditor"), { ssr: false });

// /admin/who-we-help/edit?slug=<slug>  (no slug = create a new page)
export default function EditWhoWeHelpPage({ searchParams }) {
	const slug = searchParams?.slug;
	return <WhoWeHelpEditor key={slug || "new"} slug={slug} />;
}
