import mongoose from "mongoose";

// The discount bar of one page (ServicePage, LandingPage and Homepage each hold one).
// lib/discount.js has the rules: cleanDiscountBar checks it before it is saved.
export const discountBarSchema = new mongoose.Schema(
	{
		enabled: { type: Boolean, default: false },
		// what slides across the bar
		text: { type: String, default: "" },
		// stored in capitals; the same code on several pages works for all of them
		code: { type: String, default: "", trim: true, uppercase: true },
		// percent: % off each package of the page; fixed: pounds off each package
		type: { type: String, enum: ["percent", "fixed"], default: "percent" },
		value: { type: Number, default: null },
		// "YYYY-MM-DD", the last day the code works (UK time). Empty: no end date.
		endsOn: { type: String, default: "" },
	},
	{ _id: false }
);
