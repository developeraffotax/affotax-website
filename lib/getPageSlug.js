// Builds the slug stored on each order item from the service page document
export function getPageSlug(page) {
	// no link (e.g. "Recommended Packages") -> home
	if (!page?.link) return "/";

	// landing pricing pages -> /services/<link without "landing-">
	if (page.pageType === "pricing_only" && page.link.startsWith("landing-")) {
		return `/services/${page.link.replace(/^landing-/, "")}`;
	}

	// normal service pages keep their link as is (e.g. "p11d-form")
	return page.link;
}