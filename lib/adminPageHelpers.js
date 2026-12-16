// Small helpers shared by the admin page editor APIs (landing pages, who-we-help pages).

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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
