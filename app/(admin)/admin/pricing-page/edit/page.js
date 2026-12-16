
import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";



const EditPricingComponent = dynamic(
	() => {
		return import("@/components/Admin/Pricing/PricingPageEditor");
	},
	{ ssr: false, loading: () => <AdminSkeleton variant="editor" /> }
);



export default function EditPricingPage() {

	

	return <EditPricingComponent  />;
}









// export default function EditPricingPage() {

	

// 	return <EditPricingComponent  />;
// }
