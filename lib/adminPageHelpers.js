// Small helpers shared by the admin page editor APIs (landing, who-we-help and service pages).

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Fixed routes under app/(user) win over /[slug], so a page with one of these slugs could never be shown.
export const RESERVED_SLUGS = [
	"about-us", "blog", "cart", "checkout", "contact-us", "location", "order-success", "pricing",
	"privacy-policy", "services", "terms-and-conditions", "thank-you", "whowehelp", "admin", "login", "api",
];

// accepts ["a", "b"] or "a, b"
export function cleanKeywords(value) {
	const arr = Array.isArray(value) ? value : String(value || "").split(",");
	return arr.map((k) => String(k).trim()).filter(Boolean);
}

// copies only the listed keys that are present in body
export function pick(body = {}, keys = []) {
	const out = {};
	for (const key of keys) {
		if (body[key] !== undefined) out[key] = body[key];
	}
	return out;
}
