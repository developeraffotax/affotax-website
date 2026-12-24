// Discount bar rules shared by the browser and the server. Nothing here touches the database:
// lib/discountServer.js looks codes up, and lib/discountCode.js remembers the visitor's code.

export const DISCOUNT_TYPES = ["percent", "fixed"];

// 2-30 characters: letters, numbers, "-" and "_"
export const DISCOUNT_CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{1,29}$/;

export const normaliseDiscountCode = (value) => String(value ?? "").trim().toUpperCase();

/* ------------------------------ money ------------------------------ */

// "99", "£99.50" -> pence. Anything that isn't a price counts as 0.
export function toPence(value) {
	const n = Number(String(value ?? "").replace(/[£,\s]/g, ""));
	return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

// 9900 -> "99", 8910 -> "89.10" (the way prices are written on the site)
export const formatPence = (pence) => (pence % 100 === 0 ? String(pence / 100) : (pence / 100).toFixed(2));

/* ------------------------------ dates ------------------------------ */

// Today's date in the UK as "YYYY-MM-DD", so an offer ends at midnight UK time for every visitor.
export function todayInUK(now = new Date()) {
	const parts = new Intl.DateTimeFormat("en-GB", {
		timeZone: "Europe/London",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(now);
	const get = (type) => parts.find((p) => p.type === type)?.value;
	return `${get("year")}-${get("month")}-${get("day")}`;
}

// endsOn is the last day the code works; no endsOn means the offer has no end
export const isDiscountExpired = (bar, now) => !!bar?.endsOn && todayInUK(now) > bar.endsOn;

/* ------------------------------ rules ------------------------------ */

// switched on and complete enough to show and to discount with
export const isDiscountUsable = (bar) =>
	!!bar?.enabled && DISCOUNT_CODE_REGEX.test(bar.code || "") && DISCOUNT_TYPES.includes(bar.type) && Number(bar.value) > 0;

// Pence taken off one cart line (a package plus its ticked add-ons) that costs `pence`.
// A fixed amount comes off each package, and a line never goes below zero.
export function discountPence(bar, pence) {
	if (!bar || !(pence > 0)) return 0;
	const off = bar.type === "fixed" ? Math.round(Number(bar.value) * 100) : Math.round((pence * Number(bar.value)) / 100);
	return Math.max(0, Math.min(off, pence));
}

// "10% off" / "£20 off"
export const discountLabel = (bar) =>
	bar.type === "fixed" ? `£${formatPence(Math.round(Number(bar.value) * 100))} off` : `${Number(bar.value)}% off`;

// For price tags: { was: "99", now: "89.10" } when the discount takes something off, otherwise null
export function discountedPrice(bar, price) {
	const pence = toPence(price);
	const off = discountPence(bar, pence);
	return off > 0 ? { was: formatPence(pence), now: formatPence(pence - off) } : null;
}

// What a page hands to its client components: null unless the bar is on, complete and still running.
// Pages are static, so the browser checks the end date again (see components/DiscountBar).
export function publicDiscountBar(bar) {
	if (!isDiscountUsable(bar) || isDiscountExpired(bar)) return null;
	const discount = { code: bar.code, type: bar.type, value: Number(bar.value), endsOn: bar.endsOn || "" };
	return { ...discount, text: String(bar.text || "").trim() || `Limited-time offer: ${discountLabel(discount)}` };
}

/* ------------------------------ admin ------------------------------ */

// Checks what an admin editor sent. Returns { discountBar } ready to store, or { error }.
// A bar that is switched off is stored as typed, so a half-written offer can be saved for later.
export function cleanDiscountBar(input) {
	const enabled = !!input?.enabled;
	const type = input?.type === "fixed" ? "fixed" : "percent";
	const code = normaliseDiscountCode(input?.code);
	const blank = input?.value === "" || input?.value === null || input?.value === undefined;
	const number = blank ? NaN : Number(input.value);
	const value = Number.isFinite(number) && number > 0 ? Math.round(number * 100) / 100 : null;
	const endsOn = String(input?.endsOn ?? "").trim();
	const validDate = /^\d{4}-\d{2}-\d{2}$/.test(endsOn) && !Number.isNaN(Date.parse(endsOn));

	if (enabled) {
		if (!DISCOUNT_CODE_REGEX.test(code)) {
			return { error: "Discount bar: enter a code of 2-30 letters and numbers, e.g. SAVE10 (- and _ are allowed, spaces are not)" };
		}
		if (value === null) return { error: "Discount bar: enter how much the code takes off" };
		if (type === "percent" && value > 100) return { error: "Discount bar: a percentage can't be more than 100" };
		if (endsOn && !validDate) return { error: "Discount bar: the end date is not a valid date" };
	}

	return {
		discountBar: {
			enabled,
			text: String(input?.text ?? "").trim().slice(0, 200),
			code: code.slice(0, 30),
			type,
			value,
			endsOn: validDate ? endsOn : "",
		},
	};
}
