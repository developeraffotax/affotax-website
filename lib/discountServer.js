// Server side of the discount bars: finds the pages that offer a code and works out what the code
// takes off a cart, from the prices in the database. The cart (api/discount/validate) and the
// checkout (api/checkout_sessions) both use quoteDiscount, so they always agree.

import mongoose from "mongoose";
import { connectDB } from "@/lib/connectDB";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import LandingPage from "@/lib/Model/LandingPage/LandingPage";
import Homepage from "@/lib/Model/Homepage/Homepage";
import { PRICING_SERVICE_ID } from "@/lib/constants";
import { servicePageLink } from "@/lib/landingPricingSync";
import { DISCOUNT_CODE_REGEX, discountPence, isDiscountExpired, isDiscountUsable, normaliseDiscountCode, toPence } from "@/lib/discount";

/**
 * price _id -> the discount bar that covers it, for one code. A code takes money off only the
 * packages of the pages that offer it:
 *   service page -> its own packages
 *   landing page -> the packages of its "landing-<slug>" service page
 *   homepage     -> the three main packages (PRICING_SERVICE_ID), also sold on /pricing
 * Returns { rules: Map, expired: true when the code exists but every offer has ended }.
 */
async function findDiscountRules(code) {
	const match = { "discountBar.enabled": true, "discountBar.code": code };
	const [services, landings, homepage] = await Promise.all([
		ServicePage.find({ ...match, pageType: { $ne: "pricing_only" }, disabled: { $ne: true } }, { discountBar: 1, "prices._id": 1 }).lean(),
		LandingPage.find({ ...match, disabled: { $ne: true } }, { slug: 1, discountBar: 1 }).lean(),
		Homepage.findOne(match, { discountBar: 1 }).lean(),
	]);

	const offers = [...services, ...landings, ...(homepage ? [homepage] : [])].filter((page) => isDiscountUsable(page.discountBar));
	const running = (page) => isDiscountUsable(page.discountBar) && !isDiscountExpired(page.discountBar);

	const rules = new Map();
	const cover = (prices, bar) => (prices || []).forEach((price) => rules.set(String(price._id), bar));

	services.filter(running).forEach((page) => cover(page.prices, page.discountBar));

	const liveLandings = landings.filter(running);
	if (liveLandings.length) {
		const barByLink = new Map(liveLandings.map((page) => [servicePageLink(page.slug), page.discountBar]));
		const priceHolders = await ServicePage.find({ link: { $in: [...barByLink.keys()] } }, { link: 1, "prices._id": 1 }).lean();
		priceHolders.forEach((holder) => cover(holder.prices, barByLink.get(holder.link)));
	}

	if (homepage && running(homepage)) {
		const main = await ServicePage.findById(PRICING_SERVICE_ID, { "prices._id": 1 }).lean();
		cover(main?.prices, homepage.discountBar);
	}

	return { rules, expired: offers.length > 0 && !offers.some(running) };
}

/**
 * What `code` takes off a cart. priceIds are the packages in the cart and addOnIds the ticked
 * add-ons, the same two lists the checkout receives.
 * Returns { valid, code, reason, lines: [{ priceId, pence, discountPence }], discountPence }.
 *   reason: "invalid" (no such code), "expired", or "not_in_cart" (a real code, but for other packages).
 */
export async function quoteDiscount(code, priceIds = [], addOnIds = []) {
	const wanted = normaliseDiscountCode(code);
	const none = { valid: false, code: wanted, lines: [], discountPence: 0 };
	if (!DISCOUNT_CODE_REGEX.test(wanted)) return { ...none, reason: "invalid" };

	await connectDB();

	const { rules, expired } = await findDiscountRules(wanted);
	if (rules.size === 0) return { ...none, reason: expired ? "expired" : "invalid" };

	const ids = [...new Set((priceIds || []).map(String))].filter((id) => mongoose.isValidObjectId(id));
	const ticked = new Set((addOnIds || []).map(String));
	const pages = ids.length ? await ServicePage.find({ "prices._id": { $in: ids } }, { prices: 1 }).lean() : [];

	const lines = [];
	for (const page of pages) {
		for (const price of page.prices || []) {
			const priceId = String(price._id);
			if (!ids.includes(priceId)) continue;
			const addOns = (price.addOns || []).filter((addOn) => ticked.has(String(addOn._id)));
			const pence = toPence(price.price) + addOns.reduce((sum, addOn) => sum + toPence(addOn.price), 0);
			lines.push({ priceId, pence, discountPence: discountPence(rules.get(priceId), pence) });
		}
	}

	const total = lines.reduce((sum, line) => sum + line.discountPence, 0);
	return { valid: true, code: wanted, lines, discountPence: total, ...(total === 0 ? { reason: "not_in_cart" } : {}) };
}

// The line shown under the cart's discount code box
export function discountMessage(quote) {
	if (quote.reason === "expired") return "That discount code has expired.";
	if (!quote.valid) return "That discount code isn't valid.";
	if (quote.reason === "not_in_cart") return `${quote.code} is a valid code, but it doesn't cover the packages in your cart.`;
	return `${quote.code} applied: you save £${(quote.discountPence / 100).toFixed(2)}.`;
}
