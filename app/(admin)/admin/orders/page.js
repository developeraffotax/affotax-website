import dynamicCmp from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const Orders = dynamicCmp(
	() => {
		return import("@/components/Admin/Orders/Orders");
	},
	{ ssr: false, loading: () => <AdminSkeleton variant="list" /> }
);

export default async function OrdersPage() {
	return <Orders />;
}
