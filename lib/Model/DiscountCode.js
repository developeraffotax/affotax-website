import mongoose from "mongoose";
import { DISCOUNT_SCOPES, DISCOUNT_TYPES } from "../discount";

// A discount code customers type into the cart. It needs no discount bar: the admin makes it on
// the Discount Codes screen. (The code of a page's discount bar lives on that page instead.)
const discountCodeSchema = new mongoose.Schema(
	{
		code: { type: String, required: true, unique: true, trim: true, uppercase: true },
		enabled: { type: Boolean, default: true },
		type: { type: String, enum: DISCOUNT_TYPES, default: "percent" },
		// percent: 10 = 10% off the packages it covers. fixed: 20 = £20 off the order, once.
		value: { type: Number, required: true },
		// "YYYY-MM-DD", the last day the code works (UK time). Empty = no end date.
		endsOn: { type: String, default: "" },
		// "all": every package. "pages": only the packages of the service pages in `pages`.
		appliesTo: { type: String, enum: DISCOUNT_SCOPES, default: "all" },
		pages: [{ type: mongoose.Schema.Types.ObjectId, ref: "ServicePage" }],
		// a reminder for the admin, never shown to customers
		note: { type: String, default: "" },
	},
	{ timestamps: true }
);

const DiscountCode = mongoose.models.DiscountCode || mongoose.model("DiscountCode", discountCodeSchema);

export default DiscountCode;
