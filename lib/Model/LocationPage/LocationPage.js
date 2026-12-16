import mongoose from "mongoose";

// Text fields marked "html" are rendered as HTML on the page (inline tags such as <br /> are allowed).

const ImageSchema = new mongoose.Schema(
	{
		url: { type: String, default: "" },
		alt: { type: String, default: "" },
		// intrinsic size, used by next/image so the layout matches the original static imports
		width: { type: Number, default: 0 },
		height: { type: Number, default: 0 },
	},
	{ _id: false },
);

const ButtonSchema = new mongoose.Schema({
	text: { type: String, default: "" },
	link: { type: String, default: "" },
	variant: { type: String, enum: ["solid", "outline"], default: "solid" },
});

const ItemSchema = new mongoose.Schema({
	title: { type: String, default: "" }, // html
	content: { type: String, default: "" }, // html
	icon: { type: ImageSchema, default: () => ({}) },
});

const LinkSchema = new mongoose.Schema({
	label: { type: String, default: "" },
	link: { type: String, default: "" },
});

const LocationPageSchema = new mongoose.Schema(
	{
		slug: { type: String, required: true, unique: true, trim: true },
		name: { type: String, default: "" }, // label shown in the admin list
		disabled: { type: Boolean, default: false },

		// SEO
		metaTitle: { type: String, default: "" },
		metaDescription: { type: String, default: "" },
		keywords: { type: [String], default: [] },
		canonical: { type: String, default: "" }, // defaults to /location/<slug> when empty

		hero: {
			heading: { type: String, default: "" }, // html
			content: { type: String, default: "" }, // html
			image: { type: ImageSchema, default: () => ({}) },
			buttons: { type: [ButtonSchema], default: [] },
		},

		howItWorks: {
			enabled: { type: Boolean, default: true },
			heading: { type: String, default: "" },
			intro: { type: String, default: "" }, // html
			items: { type: [ItemSchema], default: [] },
		},

		whyChooseUs: {
			enabled: { type: Boolean, default: true },
			// "cards": heading + intro + icon cards; "content": free rich-text block
			layout: { type: String, enum: ["cards", "content"], default: "cards" },
			// true: cards wrap 3 per row; false: all cards share one row on desktop
			cardsWrap: { type: Boolean, default: false },
			heading: { type: String, default: "" },
			intro: { type: String, default: "" }, // html
			items: { type: [ItemSchema], default: [] },
			content: { type: String, default: "" }, // html, used by the "content" layout
		},

		cta: {
			enabled: { type: Boolean, default: true },
			heading: { type: String, default: "" },
			content: { type: String, default: "" }, // html
			buttonText: { type: String, default: "Get a Quote" },
			buttonLink: { type: String, default: "/contact-us" },
		},

		// Visually hidden SEO text
		hiddenContent: { type: String, default: "" },

		locations: {
			enabled: { type: Boolean, default: false },
			heading: { type: String, default: "" },
			links: { type: [LinkSchema], default: [] },
		},

		showTrustPilotReviews: { type: Boolean, default: true },
		showEmailPhone: { type: Boolean, default: true },
	},
	{ timestamps: true },
);

export default mongoose.models.LocationPage ||
	mongoose.model("LocationPage", LocationPageSchema);
