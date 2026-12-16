
import dynamic from "next/dynamic";



const EditPricingComponent = dynamic(
	() => {
		return import("@/components/Admin/Pricing/PricingPageEditor");
	},
	{ ssr: false }
);



export default function EditPricingPage() {

	

	return <EditPricingComponent  />;
}









// export default function EditPricingPage() {

	

// 	return <EditPricingComponent  />;
// }
