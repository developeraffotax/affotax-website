
import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";



const ViewServicePages = dynamic(
	() => {
		return import("@/components/Admin/ServicePages/ViewServicePages");
	},
	{ ssr: false, loading: () => <AdminSkeleton variant="list" /> }
);



export default function View() {

	

	return <ViewServicePages  />;
}
