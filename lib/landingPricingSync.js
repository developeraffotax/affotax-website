// Keeps a landing page's pricing UI (LandingPage.PricingSection.first/second/third) in step with
// the prices Stripe charges (ServicePage "landing-<slug>" prices[0..2]). The tiers are matched by position,
// which is how components/Landing Page/ChoosePackage picks the price _id for each buy button.

import LandingPage from "@/lib/Model/LandingPage/LandingPage";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";

export const TIERS = ["first", "second", "third"];

export const servicePageLink = (landingSlug) => `landing-${landingSlug}`;
export const landingSlugFromLink = (link) => (link?.startsWith("landing-") ? link.replace(/^landing-/, "") : null);

// "£99", " 99 ", "99.5" -> "99" / "99.5"; returns null when it isn't a usable price
export function normalisePrice(value) {
	const str = String(value ?? "").replace(/[£,\s]/g, "");
	return /^\d+(\.\d{1,2})?$/.test(str) ? str : null;
}

// Returns a list of problems with the tier prices, empty when all are valid.
export function validateTierPrices(pricingSection) {
	const errors = [];
	TIERS.forEach((tier, i) => {
		const raw = pricingSection?.[tier]?.pkgPrice;
		if (normalisePrice(raw) === null) {
			errors.push(`Package ${i + 1} (${pricingSection?.[tier]?.pkgName || tier}): "${raw ?? ""}" is not a valid price`);
		}
	});
	return errors;
}

/**
 * Landing page -> service page: copies price, package name and description (pkgTurnover ->
 * priceContent). Updates the existing price entries in place (so their _ids, which
 * carts and suggested packages point at, stay the same) and creates any tier that is missing.
 */
export async function syncServicePageFromLanding(landingSlug, pricingSection, session) {
	const servicePage = await ServicePage.findOne({ link: servicePageLink(landingSlug) }).session(session);
	if (!servicePage) {
		return { synced: false, reason: `No service page with link "${servicePageLink(landingSlug)}" was found` };
	}

	const changes = [];
	TIERS.forEach((tier, i) => {
		const t = pricingSection[tier] || {};
		const price = normalisePrice(t.pkgPrice);
		const existing = servicePage.prices[i];

		if (existing) {
			if (existing.price !== price) changes.push(`${t.pkgName || tier}: £${existing.price} → £${price}`);
			existing.price = price;
			if (t.pkgName) existing.priceTitle = t.pkgName;
			if (t.pkgTurnover !== undefined) {
				if ((existing.priceContent || "") !== t.pkgTurnover) {
					changes.push(`${t.pkgName || tier} description: "${existing.priceContent || ""}" → "${t.pkgTurnover}"`);
				}
				existing.priceContent = t.pkgTurnover;
			}
		} else {
			servicePage.prices.push({
				priceTitle: t.pkgName,
				priceContent: t.pkgTurnover,
				price,
				packageIncludes: (t.packageIncludes || []).filter(Boolean),
			});
			changes.push(`${t.pkgName || tier}: created at £${price}`);
		}
	});

	await servicePage.save({ session });
	return { synced: true, link: servicePage.link, changes };
}

/**
 * Service page -> landing page, for edits made in the service page admin. The price, package
 * name and description (priceContent <-> pkgTurnover) of the first three prices are copied.
 */
export async function syncLandingFromServicePage(link, prices = []) {
	const slug = landingSlugFromLink(link);
	if (!slug) return null;

	const $set = {};
	TIERS.forEach((tier, i) => {
		const p = prices[i];
		if (!p) return;
		const price = normalisePrice(p.price);
		if (price !== null) $set[`PricingSection.${tier}.pkgPrice`] = price;
		if (p.priceTitle) $set[`PricingSection.${tier}.pkgName`] = p.priceTitle;
		if (p.priceContent !== undefined) $set[`PricingSection.${tier}.pkgTurnover`] = p.priceContent;
	});
	if (!Object.keys($set).length) return { slug, synced: false };

	const res = await LandingPage.updateOne({ slug, PricingSection: { $exists: true } }, { $set });
	return { slug, synced: res.matchedCount > 0 };
}
