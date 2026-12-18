// Shape of a who-we-help page (lib/Model/Page). Shared by the public route, the admin API and
// the admin editor, so all three agree on what a page holds.
//
// A page is a hero followed by an ordered list of `sections`. Pages saved before sections
// existed keep their old fields (ContentWithImageSection, OurServicesSection,
// WhyChooseUsSection); normalizeWhoWeHelpPage reads those as sections until the page is saved again.

export const SECTION_KINDS = ["content", "steps", "services", "whyChooseUs"];

// content: how the text + image block is drawn
export const CONTENT_LAYOUTS = ["plain", "card", "bordered", "blob"];
// services: tick grid, tick slider, or a slider of image cards that link to a page
export const SERVICES_LAYOUTS = ["grid", "slider", "cards"];
// content: share of the row the image takes, in percent
export const IMAGE_WIDTHS = [30, 40, 50];

// The font of the whole page: the site's default, or Poppins
export const PAGE_FONTS = ["default", "poppins"];

// A hero button linking to `#instant-quote` scrolls to the quote form at the bottom of the page.
export const QUOTE_FORM_ID = "instant-quote";

const str = (v) => (typeof v === "string" ? v : "");
const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

// `legacyUrl`: pages saved before sections stored an image as a plain URL string
export function normalizeImage(image, legacyUrl) {
	return {
		url: str(image?.url) || str(legacyUrl),
		alt: str(image?.alt),
		// intrinsic size, so next/image can reserve the image's space before it loads
		width: Number(image?.width) || 0,
		height: Number(image?.height) || 0,
	};
}

// Keeps a stored entry's id, so saving a page doesn't give every section and item a new one
const OBJECT_ID = /^[a-f0-9]{24}$/i;
const withId = (source, fields) => (OBJECT_ID.test(String(source?._id)) ? { _id: String(source._id), ...fields } : fields);

export function normalizeHero(hero) {
	if (!hero) return null;
	return {
		heading: str(hero.heading), // a line break in the text is a line break on the page
		html: str(hero.html),
		image: normalizeImage(hero.image, hero.imageUrl),
		btnText: str(hero.btnText),
		btnLink: str(hero.btnLink),
		btnAnimate: !!hero.btnAnimate,
	};
}

// Keeps only the fields the section's kind uses. Returns null for an unknown kind.
export function normalizeSection(section) {
	if (!section || !SECTION_KINDS.includes(section.kind)) return null;

	const items = Array.isArray(section.items) ? section.items : [];
	const base = { kind: section.kind, heading: str(section.heading) };

	switch (section.kind) {
		case "content":
			return withId(section, {
				...base,
				layout: oneOf(section.layout, CONTENT_LAYOUTS, "plain"),
				html: str(section.html),
				image: normalizeImage(section.image),
				imagePosition: section.imagePosition === "Right" ? "Right" : "Left",
				imageWidth: oneOf(Number(section.imageWidth), IMAGE_WIDTHS, 30),
			});
		case "steps":
			return withId(section, {
				...base,
				description: str(section.description),
				items: items.map((i) => withId(i, { title: str(i?.title), content: str(i?.content) })),
			});
		case "services":
			return withId(section, {
				...base,
				layout: oneOf(section.layout, SERVICES_LAYOUTS, "grid"),
				description: str(section.description),
				// image and link are only shown by the "cards" layout
				items: items.map((i) => withId(i, { title: str(i?.title), content: str(i?.content), image: normalizeImage(i?.image), link: str(i?.link) })),
				note: str(section.note),
			});
		case "whyChooseUs":
			return withId(section, {
				...base,
				description: str(section.description),
				items: items.map((i) => withId(i, { title: str(i?.title), content: str(i?.content), image: normalizeImage(i?.image) })),
			});
	}
}

// The fixed layout pages had before sections: content blocks, then services, then why-choose-us
function legacySections(page) {
	const sections = (page.ContentWithImageSection || []).map((c) => ({
		_id: c._id,
		kind: "content",
		layout: "plain",
		heading: c.heading,
		html: c.html,
		image: { url: c.imageUrl },
		imagePosition: c.imagePosition,
		imageWidth: 40,
	}));

	const services = page.OurServicesSection;
	if (services) {
		sections.push({ kind: "services", layout: "grid", heading: services.heading, description: services.shortDescription, items: services.arr });
	}

	const why = page.WhyChooseUsSection;
	if (why) {
		sections.push({
			kind: "whyChooseUs",
			heading: why.heading,
			description: why.shortDescription,
			items: (why.arr || []).map((i) => ({ _id: i._id, title: i.title, content: i.content, image: { url: i.imageUrl } })),
		});
	}

	return sections;
}

/**
 * A Page document (read with .lean(), so a page without stored sections has none) in the shape
 * the template and the editor use.
 */
export function normalizeWhoWeHelpPage(page) {
	const sections = Array.isArray(page.sections) ? page.sections : legacySections(page);

	return {
		title: str(page.title),
		slug: page.slug,
		disabled: !!page.disabled,
		metaTitle: str(page.metaTitle),
		metaDescription: str(page.metaDescription),
		keywords: Array.isArray(page.keywords) ? page.keywords : [],
		font: oneOf(page.font, PAGE_FONTS, "default"),
		HeroSection: normalizeHero(page.HeroSection),
		sections: sections.map(normalizeSection).filter(Boolean),
	};
}
