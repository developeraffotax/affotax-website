'use client'

import axios from 'axios';
import { useState } from 'react';
 




// discountCode / discountPence: the discount the cart is showing. The server works it out again and
// refuses to start the payment if it differs, so the customer never pays more than the cart said.
export default function CheckoutBtn({cartItemsArr, totalPrice, discountCode, discountPence = 0, discountPending, onDiscountChanged}) {

  
    
        const [isLoading, setIsLoading] = useState(false)
        const [errorMessage, setErrorMessage] = useState('')


//     const selectedPriceIds = cartItemsArr.map((el) => {
//         return {
//             priceId: el._id,
//             addOnIds: el.addOns.map((addOn) => {

//                 return addOn._id;


//             }),

//         }
//    })


    


    const onSubmit = async (e) => {



        e.preventDefault()

        // wait for the discount to be worked out, so the total sent matches the total shown
        if (isLoading || discountPending) return;

        setErrorMessage('')
        setIsLoading(true)


        const addOnIds = []
       const selectedPriceIds = cartItemsArr.map((el) => {

        
        el.addOns.forEach(addOn => {

            if (addOn.isChecked) {
                addOnIds.push(addOn._id)
            }
        } ) 
            return {
                priceId: el._id,
                // addOnIds: el.addOns.filter((addOn) => {

                //     return addOn.isChecked;


                // }),
                 

            }
       })


       


 
        try {
            const {data, status} = await axios.post('/api/checkout_sessions', {
                    // productId: '' , will use this implememtation for security purpose

                    cartItemsArr: cartItemsArr,
                    totalPrice: (+totalPrice).toFixed(2),

                    selectedPriceIds: selectedPriceIds,
                    addOnIds: addOnIds,

                    discountCode: discountCode || '',
                    expectedDiscountPence: discountCode ? discountPence : 0,

            })
    
 
            if(status === 200) {
                 window.location.href = data.url
            }


        } catch (error) {
            console.log(error)

            // messages written for the customer (e.g. the discount changed since the cart was loaded)
            const message = error?.response?.data?.message;
            if (message) setErrorMessage(message);
            if (error?.response?.status === 409) onDiscountChanged?.();
        } finally {
            setIsLoading(false)
        }


        


    }

    
    return(
        <div className="flex items-center flex-col sm:flex-row justify-center gap-3  border-b py-12 ">
                <form onSubmit={onSubmit}>
      <section>
        <button className='px-6 rounded-full w-full max-w-[280px] py-4 text-center justify-center items-center bg-orange-600 font-semibold text-lg text-white flex transition-all duration-500 hover:bg-orange-700' type="submit"  >
         
          {
            isLoading ? "Processing..." : 'Continue to Payment'
          }

          <svg className="ml-2" xmlns="http://www.w3.org/2000/svg" width="23" height="22" viewBox="0 0 23 22"
                        fill="none">
                        <path d="M8.75324 5.49609L14.2535 10.9963L8.75 16.4998" stroke="white" stroke-width="1.6"
                            stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
        </button>
        {errorMessage && <p className="mt-3 max-w-[280px] text-center text-sm font-medium text-red-600" role="alert">{errorMessage}</p>}
      </section>
    </form>


                {/* <button
                    onClick={() => router.push('/checkout')}
                    className="rounded-full w-full max-w-[280px] py-4 text-center justify-center items-center bg-orange-600 font-semibold text-lg text-white flex transition-all duration-500 hover:bg-orange-700">Continue
                    to Payment
                    <svg className="ml-2" xmlns="http://www.w3.org/2000/svg" width="23" height="22" viewBox="0 0 23 22"
                        fill="none">
                        <path d="M8.75324 5.49609L14.2535 10.9963L8.75 16.4998" stroke="white" stroke-width="1.6"
                            stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                </button> */}
            </div>
    )
}



































































// export default function CheckoutBtn() {

//     const router = useRouter();


    
//     return(
//         <div className="flex items-center flex-col sm:flex-row justify-center gap-3  border-b py-12 ">
//                 {/* <button
//                     className="rounded-full py-4 w-full max-w-[280px]  flex items-center bg-orange-50 justify-center transition-all duration-500 hover:bg-orange-100">
//                     <span className="px-2 font-semibold text-lg leading-8 text-orange-600">Add Coupon Code</span>
//                     <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22" fill="none">
//                         <path d="M8.25324 5.49609L13.7535 10.9963L8.25 16.4998" stroke="#4F46E5" stroke-width="1.6"
//                             stroke-linecap="round" stroke-linejoin="round" />
//                     </svg>
//                 </button> */}
//                 <button
//                     onClick={() => router.push('/checkout')}
//                     className="rounded-full w-full max-w-[280px] py-4 text-center justify-center items-center bg-orange-600 font-semibold text-lg text-white flex transition-all duration-500 hover:bg-orange-700">Continue
//                     to Payment
//                     <svg className="ml-2" xmlns="http://www.w3.org/2000/svg" width="23" height="22" viewBox="0 0 23 22"
//                         fill="none">
//                         <path d="M8.75324 5.49609L14.2535 10.9963L8.75 16.4998" stroke="white" stroke-width="1.6"
//                             stroke-linecap="round" stroke-linejoin="round" />
//                     </svg>
//                 </button>
//             </div>
//     )
// }