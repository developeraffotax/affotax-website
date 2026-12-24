export default function TotalPrice({totalPrice, isDrawer, discountPence = 0, discountCode}) {

    // console.log(totalPrice)
    // const vat = (20 / 100) * totalPrice;
    // let finalTotal = totalPrice + vat;

 
    // discountPence: what the discount code takes off, worked out by the server (see Cart.jsx)
    const discount = Math.min(discountPence / 100, totalPrice);

    const vat = (0 / 100) * (totalPrice - discount);
    let finalTotal = totalPrice - discount + vat;


    return (
        <div className={` rounded-xl p-6 w-full mb-8 max-lg:max-w-xl max-lg:mx-auto ${isDrawer ? 'bg-white/25' : 'bg-gray-50'}`}>
                {/* <div className="flex items-center justify-between w-full mb-6">
                    <p className="font-normal text-xl leading-8 text-gray-400">Sub Total</p>
                    <h6 className="font-semibold text-xl leading-8 text-gray-900">$360.00</h6>
                </div> */}
                {/* <div className="flex items-center justify-between w-full pb-6 border-b border-gray-200">
                    <p className={`font-normal text-xl leading-8  ${isDrawer ? 'text-gray-200' : 'text-gray-600'}`}>Service Fee (20%)</p>
                    <h6 className={`font-semibold text-xl leading-8 ${isDrawer ? 'text-gray-200' : 'text-gray-600'}`}>£{vat.toFixed(2)}</h6>
                </div> */}
                {discount > 0 && (
                    <div className="w-full border-b border-gray-200 pb-4">
                        <div className="flex items-center justify-between w-full mb-2">
                            <p className={`font-normal text-xl leading-8 ${isDrawer ? 'text-gray-200' : 'text-gray-600'}`}>Subtotal</p>
                            <h6 className={`font-semibold text-xl leading-8 ${isDrawer ? 'text-gray-200' : 'text-gray-600'}`}>£{totalPrice.toFixed(2)}</h6>
                        </div>
                        <div className="flex items-center justify-between w-full">
                            <p className="font-normal text-xl leading-8 text-green-700">Discount{discountCode ? ` (${discountCode})` : ''}</p>
                            <h6 className="font-semibold text-xl leading-8 text-green-700">-£{discount.toFixed(2)}</h6>
                        </div>
                    </div>
                )}
                <div className="flex items-center justify-between w-full py-6">
                    <p className={`font-manrope font-medium text-2xl leading-9  ${isDrawer ? 'text-white' : 'text-gray-900'}`}>Total</p>
                    <h6 className="font-manrope font-medium text-2xl leading-9 text-orange-500">£{finalTotal.toFixed(2)}</h6>
                </div>
            </div>
    )
}