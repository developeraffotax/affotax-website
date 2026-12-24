import Link from "next/link";
import { v4 as uuid } from "uuid";
import { RxCross1 } from "react-icons/rx";
import { formatPence, toPence } from "@/lib/discount";

const CartItem = ({ priceTitle, priceContent, price, packageIncludes, pageTitle, _id, addOns, removeFromCartHandler, isDrawer, discountPence}) => {
	// discountPence: what the cart's discount code takes off this item
	const reducedPrice = discountPence > 0 ? formatPence(Math.max(0, toPence(price) - discountPence)) : null;

	return (
		<>
			<div className={`${isDrawer ? 'bg-white/20' : 'bg-gray-50'} shadow-sm rounded-lg  p-8 w-full mb-8 ]`}>
            <div className="flex justify-between items-start  w-full border-b pb-4">
				<h3 className="text-xl font-semibold ">
					{priceTitle} | {pageTitle}
				</h3>
				<button className="mt-2" onClick={() => removeFromCartHandler(_id)}>
					{" "}
					<RxCross1 />
				</button>
			</div>

			<div className="flex flex-row max-lg:flex-col  gap-8 max-lg:gap-4 items-end max-lg:items-center justify-between mt-4">
				<div className={`flex flex-col gap-2  max-lg:w-full ${isDrawer ? 'w-[80%]' : 'w-[50%]'}`}>
					<p className="text-sm  ">{priceContent}</p>

					{
						!isDrawer ? (
							<>
							{packageIncludes?.length > 0 && (
								<h4 className="font-semibold text-md text-orange-500">
								Package includes:
								</h4>
							)}

							<ul className="list-disc text-sm">
								{packageIncludes
								?.filter((el) => el && el.trim() !== "") // ✅ removes empty/null/whitespace
								.map((el) => (
									<li key={uuid()} className="ml-4">
									{el}
									</li>
								))}
							</ul>
							</>
						) : null
						}


					{
						addOns?.find((addOn) => addOn.isChecked === true)  && (
							<ul>
								<h4 className="font-semibold text-md  my-2 "> <span className="px-3 py-[2px] bg-gradient-to-br from-orange-400 via-orange-400 via-50% to-orange-500 text-white rounded-md  "> Also Included </span></h4>

								{
									addOns.map((addOn) => {
										return addOn.isChecked ? <li key={addOn._id} className=" font-poppins "> <h5 className="inline">{addOn.priceTitle} | </h5> <strong className="inline text-lg ">£{addOn.price}</strong> </li> : null
									})
								}
							</ul>
						)
					}







				</div>

				<div className="flex items-center gap-2 justify-between max-lg:w-full">
                    <h6 className="  w-full max-w-[176px] hidden max-lg:block font-normal text-xl leading-8 text-gray-400">Price  </h6>
					<h6 className=" font-manrope font-bold text-2xl leading-9 w-full max-w-[176px] text-end max-lg:border-l">
					{reducedPrice !== null && <s className="mr-2 text-base font-medium text-gray-400">£{price}</s>}
					£{reducedPrice ?? price}
					</h6>
				</div>
			</div>
            </div>
		</>
	);
};

export default CartItem;
