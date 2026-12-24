// Server side of the discounts: finds the pages that offer a code (their discount bars) and the
// discount code of that name (admin's Discount Codes screen), and works out what the code takes off
// a cart, from the prices in the database. The cart (api/discount/validate) and the checkout
// (api/checkout_sessions) both use quoteDiscount, so they always agree.

import mongoose from "mongoose";
import { connectDB } from "@/lib/connectDB";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import LandingPage from "@/lib/Model/LandingPage/LandingPage";
import Homepage from "@/lib/Model/Homepage/Homepage";
import DiscountCode from "@/lib/Model/DiscountCode";
import { PRICING_SERVICE_ID } from "@/lib/constants";
import { servicePageLink } from "@/lib/landingPricingSync";
import { DISCOUNT_CODE_REGEX, discountPence, isDiscountExpired, isDiscountUsable, normaliseDiscountCode, toPence } from "@/lib/discount";

/**
 * Everything that offers one code.
 *
 * rules: price _id -> the discount bar that covers it. A bar's code takes money off only the
 * packages of the page that shows it:
 *   service page -> its own packages
 *   landing page -> the packages of its "landing-<slug>" service page
 *   homepage     -> the three main packages (PRICING_SERVICE_ID), also sold on /pricing
 *
 * general: the discount code of that name from the Discount Codes screen, or null. It covers every
 * package or the packages of its chosen pages; where a bar covers a package too, the bar is used.
 *
 * expired: true when the code exists but every offer has ended.
 */
async function findDiscountRules(code) {
	const match = { "discountBar.enabled": true, "discountBar.code": code };
	const [services, landings, homepage, ownCode] = await Promise.all([
		ServicePage.find({ ...match, pageType: { $ne: "pricing_only" }, disabled: { $ne: true } }, { discountBar: 1, "prices._id": 1 }).lean(),
		LandingPage.find({ ...match, disabled: { $ne: true } }, { slug: 1, discountBar: 1 }).lean(),
		Homepage.findOne(match, { discountBar: 1 }).lean(),
		DiscountCode.findOne({ code, enabled: true }).lean(),
	]);

	// a bar and a discount code share the fields the rules read: enabled, code, type, value, endsOn
	const isRunning = (offer) => isDiscountUsable(offer) && !isDiscountExpired(offer);
	const running = (page) => isRunning(page.discountBar);
	const bars = [...services, ...landings, ...(homepage ? [homepage] : [])].map((page) => page.discountBar);
	const offers = [...bars, ...(ownCode ? [ownCode] : [])].filter(isDiscountUsable);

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

	return { rules, general: ownCode && isRunning(ownCode) ? ownCode : null, expired: offers.length > 0 && !offers.some(isRunning) };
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

	const { rules, general, expired } = await findDiscountRules(wanted);
	if (rules.size === 0 && !general) return { ...none, reason: expired ? "expired" : "invalid" };

	const ids = [...new Set((priceIds || []).map(String))].filter((id) => mongoose.isValidObjectId(id));
	const ticked = new Set((addOnIds || []).map(String));
	const pages = ids.length ? await ServicePage.find({ "prices._id": { $in: ids } }, { prices: 1 }).lean() : [];

	const generalPages = new Set((general?.pages || []).map(String));
	const generalCovers = (page) => !!general && (general.appliesTo !== "pages" || generalPages.has(String(page._id)));

	// one line per package in the cart, in the cart's order, with the offer that covers it
	const covered = [];
	for (const page of pages) {
		for (const price of page.prices || []) {
			const priceId = String(price._id);
			if (!ids.includes(priceId)) continue;
			const addOns = (price.addOns || []).filter((addOn) => ticked.has(String(addOn._id)));
			const pence = toPence(price.price) + addOns.reduce((sum, addOn) => sum + toPence(addOn.price), 0);
			covered.push({ priceId, pence, offer: rules.get(priceId) || (generalCovers(page) ? general : null) });
		}
	}
	covered.sort((a, b) => ids.indexOf(a.priceId) - ids.indexOf(b.priceId));

	// A bar's fixed amount comes off each of its packages. A discount code's fixed amount comes off
	// the order once: it is used up line by line.
	let fixedLeft = general?.type === "fixed" ? toPence(general.value) : 0;
	const lines = covered.map(({ priceId, pence, offer }) => {
		let off = discountPence(offer, pence);
		if (offer && offer === general && general.type === "fixed") {
			off = Math.min(off, fixedLeft);
			fixedLeft -= off;
		}
		return { priceId, pence, discountPence: off };
	});

	const total = lines.reduce((sum, line) => sum + line.discountPence, 0);
	return { valid: true, code: wanted, lines, discountPence: total, ...(total === 0 ? { reason: "not_in_cart" } : {}) };
}

// For the admin API: the chosen pages of a discount code that still exist ([] for a code that
// covers every package). Returns null when the code is for chosen pages and none of them is left.
export async function existingDiscountPages(discountCode) {
	if (discountCode.appliesTo !== "pages") return [];
	const found = await ServicePage.find({ _id: { $in: discountCode.pages } }, { _id: 1 }).lean();
	return found.length ? found.map((page) => String(page._id)) : null;
}

// The line shown under the cart's discount code box
export function discountMessage(quote) {
	if (quote.reason === "expired") return "That discount code has expired.";
	if (!quote.valid) return "That discount code isn't valid.";
	if (quote.reason === "not_in_cart") return `${quote.code} is a valid code, but it doesn't cover the packages in your cart.`;
	return `${quote.code} applied: you save £${(quote.discountPence / 100).toFixed(2)}.`;
}
