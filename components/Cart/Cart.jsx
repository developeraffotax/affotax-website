"use client";

import { useContext, useEffect, useRef, useState } from "react";
import CartItem from "./CartItem";
import TopChart from "./TopCart";
import TotalPrice from "./TotalPrice";
import CheckoutBtn from "./CheckoutBtn";
import CartItems from "./CartItems";
import Checkout from "../Checkout/Checkout";
import SquareForm from "../Checkout/SquareForm";
import SuggestedPackages from "./SuggestedPackages";
import { CartContext } from "@/app/(user)/layout";
import axios from "axios";
import DiscountCode from "./DiscountCode";
import { clearStoredDiscountCode, getStoredDiscountCode, storeDiscountCode } from "@/lib/discountCode";

export default function Cart() {
	const [cartItemsArr, setCartItemsArr] = useState([]);
	const [totalPrice, setTotalPrice] = useState(0);

	const [isLoading, setIsLoading] = useState(true);


	const [suggestedPackages, setSuggestedPackages] = useState([]);


	const cartContext = useContext(CartContext);

	// Discount code: the code being applied to this cart and the server's answer for it
	// ({ valid, code, message, lines: [{ priceId, discountPence }], discountPence }).
	const [discountCode, setDiscountCode] = useState("");
	const [discountAttempt, setDiscountAttempt] = useState(0);
	const [quote, setQuote] = useState(null);
	const [quoteLoading, setQuoteLoading] = useState(false);
	const quoteRequest = useRef(0);

	

	// useEffect(() => {
	// 	const getAndSetData = async () => {
	// 		setIsLoading(true);

	// 		const res = await axios.get("/api/service-page/get-all");

	// 		setIsLoading(false);

	// 		let dataArr = res.data;

	// 		const idsArr = localStorage.getItem("price_id")?.split(",") || [];

	// 		let tempArr = [];

	// 		idsArr.forEach((_id) => {																		 // NEW LOGIC TO SHOW ITEMS IN CART
	// 			dataArr.forEach((el) => {
	// 				el.prices.forEach((element) => {
	// 					if (element._id === _id) {

	// 						if (localStorage.getItem('addon_id')) {

	// 							const old_ids = localStorage.getItem('addon_id');
	// 							let ids_arr_addOns = old_ids.split(',');

	// 							if (element.addOns?.length > 0) {

	// 								ids_arr_addOns.forEach((addOn_id) => {

	// 									const addOnIndex = element.addOns.findIndex((doc) => doc._id === addOn_id);

	// 									if (addOnIndex >= 0) {
	// 										element.addOns[addOnIndex].isChecked = true;

	// 										const newPrice = +(element.price) + +(element.addOns[addOnIndex].price);
	// 										element.price = newPrice.toString();
	// 									}

	// 								})

	// 							}

	// 						}

	// 						element.pageTitle = el.title;
	// 						tempArr.unshift(element);

	// 					}
	// 				});
	// 			});
	// 		});

	// 		setCartItemsArr(tempArr);
	// 		//calculateTotalPrice()

	// 	};

	// 	getAndSetData();
	// }, []);

	useEffect(() => {


		const idsArr = localStorage.getItem("price_id")?.split(",") || [];
		const addonIds = localStorage.getItem("addon_id")?.split(",") || [];

		const getAndSetData = async () => {
			try {
				setIsLoading(true);
				const { data } = await axios.post(
					"/api/service-page/get-cart-items",
					{
						ids: idsArr?.filter(Boolean),
					},
				);



				console.log("THE SERVICE PAGES ARE", data)

				if (!data) return;

								// 🔥 Extract suggested packages from services
				let suggested = [];
						let tempArr = [];
						
				const priceMap = new Map();


				// ✅ Build a Map of all prices by id for O(1) lookup
				data.forEach((service) => {

				if (service.suggestedPackages?.length ) {
					const filtered = service.suggestedPackages.filter( pkg => !idsArr?.includes(pkg.priceId) );

					console.log("THE FILTERED", filtered)


					suggested.push(...filtered);
					}


					service.prices.forEach((priceObj) => {
						// keep reference to parent title for later use
						priceMap.set(priceObj._id, {
							...priceObj,
							pageTitle: service.title,
						});
					});
				});

		
				idsArr.forEach((_id) => {
					const element = priceMap.get(_id);
					if (element) {
						// ✅ Handle addons
						if (addonIds.length && element.addOns?.length > 0) {
							element.addOns = element.addOns.map((addOn) => {
								if (addonIds.includes(addOn._id)) {
									addOn.isChecked = true;
									element.price = (
										+element.price + +addOn.price
									).toString();
								}
								return addOn;
							});
						}

						tempArr.unshift(element);
					}
				});





					console.log("SUGGESTED", suggested)


				 	setSuggestedPackages(suggested);
				setCartItemsArr(tempArr);
			} catch (error) {
				console.log("Error occured!", error);
			} finally {
				setIsLoading(false);
			}
		};

		getAndSetData();
	}, []);

	useEffect(() => {
		calculateTotalPrice();
		cartContext.setCartItems(cartItemsArr.length);
	});

	// what is in the cart, in the shape the discount API and the checkout take
	const priceIds = cartItemsArr.map((el) => el._id);
	const addOnIds = cartItemsArr.flatMap((el) => (el.addOns || []).filter((addOn) => addOn.isChecked).map((addOn) => addOn._id));
	const cartKey = [...priceIds, "+", ...addOnIds].join(",");

	// A code saved by a discount bar (a click on the bar stores it) is filled in and applied automatically.
	useEffect(() => {
		if (isLoading) return;
		const stored = getStoredDiscountCode();
		if (stored) setDiscountCode(stored);
	}, [isLoading]);

	// The server works out what the code takes off, again whenever the code or the cart changes.
	useEffect(() => {
		const request = ++quoteRequest.current; // an answer to an older request is ignored
		if (!discountCode || priceIds.length === 0) {
			setQuote(null);
			setQuoteLoading(false);
			return;
		}

		setQuoteLoading(true);
		axios
			.post("/api/discount/validate", { code: discountCode, priceIds, addOnIds })
			.then(({ data }) => {
				if (request !== quoteRequest.current) return;
				setQuote(data);
				// keep a working code for the next visit to the cart, forget one that doesn't work
				if (data.valid) storeDiscountCode(data.code);
				else if (getStoredDiscountCode() === discountCode) clearStoredDiscountCode();
			})
			.catch(() => {
				if (request !== quoteRequest.current) return;
				setQuote({ valid: false, code: discountCode, lines: [], discountPence: 0, message: "We couldn't check that code. Please try again." });
			})
			.finally(() => {
				if (request === quoteRequest.current) setQuoteLoading(false);
			});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [discountCode, discountAttempt, cartKey]);

	const applyDiscountCode = (code) => {
		setDiscountCode(code);
		setDiscountAttempt((n) => n + 1); // checks again even when the same code is entered twice
	};

	const removeDiscountCode = () => {
		clearStoredDiscountCode();
		setDiscountCode("");
	};

	const discountPence = quote?.valid ? quote.discountPence : 0;
	const discountByPrice = Object.fromEntries((quote?.valid ? quote.lines : []).map((line) => [line.priceId, line.discountPence]));

	const removeFromCartHandler = (_id) => {
		const old_ids = localStorage.getItem("price_id");
		let ids_arr = old_ids.split(",");

		const resArr = ids_arr.filter((el) => el !== _id);

		localStorage.setItem("price_id", resArr);

		//need to edi here
		let arr = [...cartItemsArr];

		const res = arr.filter((el) => {
			return el._id !== _id;
		});

		setCartItemsArr(res);
		//calculateTotalPrice();
	};

	const calculateTotalPrice = () => {
		const tPrice = cartItemsArr.reduce((acc, cur) => {
			const price = +cur.price?.replace("£", "");

			return acc + price;
		}, 0);

		setTotalPrice(tPrice);
	};

	return (
		<>
			{isLoading ? (
				<div className="w-[100vw] h-[100vh] flex justify-center items-center">
					<div className="w-12 h-12   rounded-full animate-spin border-2 border-solid border-orange-500 border-t-transparent"></div>
				</div>
			) : (
				<section className="py-24 relative  ">
					{cartItemsArr.length === 0 && !isLoading ? (
						<div className="w-full  px-4 mx-auto text-center ">
							<p>Your cart is empty!</p>
						</div>
					) : (
						<div className="w-full max-w-7xl px-4 md:px-5 lg-6 mx-auto">
							<TopChart />

							<CartItems
								cartItemsArr={cartItemsArr}
								removeFromCartHandler={removeFromCartHandler}
								discountByPrice={discountByPrice}
							/>

							<DiscountCode
								code={discountCode}
								quote={quote}
								loading={quoteLoading}
								onApply={applyDiscountCode}
								onRemove={removeDiscountCode}
							/>

							<TotalPrice totalPrice={totalPrice} discountPence={discountPence} discountCode={quote?.code} />
							<CheckoutBtn
								cartItemsArr={cartItemsArr}
								totalPrice={totalPrice}
								discountCode={discountPence > 0 ? quote.code : ""}
								discountPence={discountPence}
								discountPending={quoteLoading}
								onDiscountChanged={() => setDiscountAttempt((n) => n + 1)}
							/>

							<SuggestedPackages
								setCartItemsArr={setCartItemsArr}
								cartItemsArr={cartItemsArr}
								suggestedPackages={suggestedPackages}
								removeFromCartHandler={removeFromCartHandler}
							/>
						</div>
					)}
				</section>
			)}
		</>
	);
}
