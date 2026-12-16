import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const ServicePageEditor = dynamic(() => import("@/components/Admin/ServicePages/ServicePageEditor"), { ssr: false, loading: () => <AdminSkeleton variant="editor" /> });

// ?page=<link> edits that page; no ?page creates a new one
export default function Create({ searchParams }) {
	const slug = searchParams.page || null;
	return <ServicePageEditor key={slug || "new"} slug={slug} />;
}











// db.servicepages.updateMany(
// 	{ "prices.price": { $regex: "^£" } },
// 	{
// 		$set: {
// 			"prices.$[elem].price": {
// 				$replaceOne: {
// 					input: "$price",
// 					find: "£",
// 					replacement: "",
// 				},
// 			},
// 		},
// 	},

// 	{
// 		arrayFilters: [{ "elem.price": { $regex: "^£" } }],
// 	}
// );









// Query to update the price in prices remove the £ sign


// db.servicepages.updateMany(
//     { "prices.price": { $regex: "^£" } },
//     [
//         {
//             $set: {
//                 prices: {
//                     $map: {
//                         input: "$prices",
//                         as: "elem",
//                         in: {
//                             $mergeObjects: [
//                                 "$$elem",
//                                 {
//                                     price: {
//                                         $cond: {
//                                             if: { $regexMatch: { input: "$$elem.price", regex: "^£" } },
//                                             then: { $replaceOne: { input: "$$elem.price", find: "£", replacement: "" } },
//                                             else: "$$elem.price"
//                                         }
//                                     }
//                                 }
//                             ]
//                         }
//                     }
//                 }
//             }
//         }
//     ]
// );
