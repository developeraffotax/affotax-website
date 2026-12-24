// app/api/checkout/session/route.js
import { connectDB } from "@/lib/connectDB";
import { getPageSlug } from "@/lib/getPageSlug";
import Order from "@/lib/Model/Order";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import mongoose from "mongoose";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { quoteDiscount } from "@/lib/discountServer";
import { toPence } from "@/lib/discount";

function generateRandomNumber() {
	// Get current time in milliseconds
	const timestamp = new Date().getTime();

	// Use modulus to ensure the number is 6 digits
	const randomNum = timestamp % 10000000;

	// If the result is less than 6 digits, pad with leading zeros
	const sevenDigitNumber = randomNum.toString().padStart(7, "0");

	return sevenDigitNumber;
}



function calculateFeeAmountGBP(orderAmountGBP) {
	const feePercent = 0.029; // 2.9%
	const fixedFee = 0.20;    // £0.20
  
	const gross = (orderAmountGBP + fixedFee) / (1 - feePercent);
	const fee = gross - orderAmountGBP;
  
	return parseFloat(fee.toFixed(2));
  }






export async function POST(req) {
	const { cartItemsArr, totalPrice, selectedPriceIds, addOnIds, discountCode, expectedDiscountPence } = await req.json();
	
	
	const headersList = await headers();
	const origin = headersList.get("origin");
	
	const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);


	

	try {


		//---------------------------------Logic to save order with original items from the db--------------------------------------->

		const db = await connectDB();

		const orderNumber = generateRandomNumber();

		const pricePromises = selectedPriceIds.map((el) => {
			return ServicePage.findOne( { "prices._id": el.priceId }, { prices: { $elemMatch: { _id: el.priceId } }, title: 1, link: 1, pageType: 1 } ).lean();
		});

		const docs = await Promise.all(pricePromises);

		const pricesArr = [];

		docs.forEach((el) => {
			el.prices.forEach((price) => {
				const filteredAddOns = price.addOns?.filter((addOn) => {
					// console.log(addOn);
					return addOnIds.includes(addOn._id.toString());
				});
				// console.log(filteredAddOns);
				pricesArr.push({
					...price,
					pageTitle: el.title,
					// pageId: el._id,
					pageSlug: getPageSlug(el),
					addOns: filteredAddOns,
				});
			});
		});


		//---------------------------------Discount code: worked out here from the prices in the db, the amount the cart shows is never used--------------------------------------->

		const quote = discountCode ? await quoteDiscount(discountCode, selectedPriceIds.map((el) => el.priceId), addOnIds) : null;
		const quotedByPrice = new Map((quote?.valid ? quote.lines : []).map((line) => [line.priceId, line.discountPence]));

		// pence taken off each cart item; an item never goes below zero
		const discountByPrice = new Map(
			cartItemsArr.map((item) => [String(item._id), Math.min(quotedByPrice.get(String(item._id)) || 0, toPence(item.price))])
		);
		const discountPence = [...discountByPrice.values()].reduce((sum, pence) => sum + pence, 0);

		// The cart showed a different discount (the offer ended or was changed since the cart was loaded):
		// stop here so the customer sees the new total before paying.
		if (discountCode && expectedDiscountPence !== undefined && Number(expectedDiscountPence) !== discountPence) {
			return Response.json(
				{ message: "The discount on your cart has changed. Please check the new total and try again." },
				{ status: 409 }
			);
		}

		const payablePrice = Math.max(0, +totalPrice - discountPence / 100);  // total price after the discount code, before vat & stripe processing fee

		const totalPriceIncludingServiceFee = (payablePrice + payablePrice * (0 / 100)).toFixed(2);  // total price including 20% service fee but without stripe processing fee

		// Stripe can't take a card payment under £0.30 (a code that makes the whole order free)
		if (discountPence > 0 && +totalPriceIncludingServiceFee + calculateFeeAmountGBP(+totalPriceIncludingServiceFee) < 0.3) {
			return Response.json(
				{ message: "This discount covers your whole order, so there is nothing to pay by card. Please contact us to complete it." },
				{ status: 400 }
			);
		}

		let newOrderData = {
			items: pricesArr.map((el) => ({
				priceId: el._id,
				pageTitle: el.pageTitle,
				priceTitle: el.priceTitle,
				price: el.price,
				// pageId: el.pageId,
				pageSlug: el.pageSlug,
				addOns: el.addOns,
				...(discountByPrice.get(String(el._id)) ? { discount: (discountByPrice.get(String(el._id)) / 100).toFixed(2) } : {}),
			})),
			totalPriceWithoutVat:  payablePrice.toFixed(2).toString(2),  // its the total price wihout vat & stripe processing fee (the discount code is already taken off)
			
			totalPrice: (+totalPriceIncludingServiceFee + calculateFeeAmountGBP(+totalPriceIncludingServiceFee)).toFixed(2).toString(2),  // its the total price including vat(20 %) & stripe processing fee
			// payment_id: paymentId,
			// customer_id: customerDoc._id,
			orderNumber: orderNumber,
			payment_status: "pending",
			vat: (payablePrice * (0 / 100)).toFixed(2).toString(2),
			...(discountPence > 0 ? { discountCode: quote.code, discountAmount: (discountPence / 100).toFixed(2) } : {}),
		};

		 

		const order = new Order(newOrderData);

		const orderDoc = await order.save();

		//---------------------------------Logic to get session from stripe & passing cartitems from client not secure btw--------------------------------------->
		const newCartArr = [...cartItemsArr];

		
		// pushing the 20% service fee 
		// newCartArr.push({
		// 	priceTitle: "Service Fee",
		// 	pageTitle: "20%",
		// 	price: (+totalPrice * (20 / 100)).toFixed(2),
		// });

		newCartArr.push({
			priceTitle: "Stripe",
			pageTitle:  "Card Processing Fee",
			price: calculateFeeAmountGBP(+totalPriceIncludingServiceFee).toFixed(2),
		});

		

		const session = await stripe.checkout.sessions.create({
			payment_method_types: ["card"],
			line_items: newCartArr.map((item) => {

				const alsoIncludedTitleArr = item?.addOns?.filter((addOn) => {
					if (addOn.isChecked) {
						return true;
					}
				}).map((addOn) => `${addOn.priceTitle} Included `)

				const alsoIncludedTitleString = alsoIncludedTitleArr?.join(", ")

				console.log(alsoIncludedTitleArr)

				// what the discount code takes off this item (the card fee line has none)
				const itemDiscountPence = discountByPrice.get(String(item._id)) || 0;

				return (
					{
						price_data: {
							currency: "gbp",
		
							product_data: {
								name: `${item.priceTitle} | ${item.pageTitle}. ${alsoIncludedTitleString ? alsoIncludedTitleString : ''}`,
								...(itemDiscountPence > 0 ? { description: `Discount code ${quote.code}: £${(itemDiscountPence / 100).toFixed(2)} off (was £${(+item.price).toFixed(2)})` } : {}),
							},
		
							unit_amount: +(+item.price * 100).toFixed(2) - itemDiscountPence, // Amount in cents
						},
						quantity: item.quantity || 1,
					}
				)
			}),
			mode: "payment",

			//success_url: `${origin}/order-success?success=true&orderNumber=${orderNumber}&session_id={CHECKOUT_SESSION_ID}`,
			success_url: `${origin}/order-success?success=true&orderNumber=${orderNumber}&session_id={CHECKOUT_SESSION_ID}&amt=${newOrderData.totalPrice}`,
			cancel_url: `${origin}/?canceled=true`,

			metadata: {
				orderNumber: orderNumber,
				...(discountPence > 0 ? { discountCode: quote.code } : {}),
			},
		})

		return new Response( JSON.stringify({ url: session.url,  }), { status: 200 }
		);
	} catch (error) {
		console.error(error);
		return new Response(JSON.stringify({ error: error.message }), { status: 500, });
	}
}
