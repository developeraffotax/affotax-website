import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const ViewPages = dynamic(
	() => {
		return import("@/components/Admin/LandingPages/ViewPages");
	},
	{ ssr: false, loading: () => <AdminSkeleton variant="list" /> }
);

export default function ViewPagesPage() {
	return <ViewPages />;
}
