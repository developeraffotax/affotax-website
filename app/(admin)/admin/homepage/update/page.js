import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const HomepageComponent = dynamic( () => { return import("@/components/Admin/Homepage/HomepageEditor"); }, { ssr: false, loading: () => <AdminSkeleton variant="editor" /> } );

export default function UpdateHomePagePage() {
	return <HomepageComponent />;
}
