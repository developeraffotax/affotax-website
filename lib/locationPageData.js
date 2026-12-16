// Shared by the location-page API routes: validates the slug and keeps only editable fields.

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EDITABLE_FIELDS = [
	"slug",
	"name",
	"disabled",
	"metaTitle",
	"metaDescription",
	"keywords",
	"canonical",
	"hero",
	"howItWorks",
	"whyChooseUs",
	"cta",
	"hiddenContent",
	"locations",
	"showTrustPilotReviews",
	"showEmailPhone",
];

export function pickLocationPageData(body = {}) {
	const data = {};
	for (const key of EDITABLE_FIELDS) {
		if (body[key] !== undefined) data[key] = body[key];
	}
	if (typeof data.slug === "string") data.slug = data.slug.trim().toLowerCase();
	return data;
}

export function locationPath(slug) {
	return `/location/${slug}`;
}
