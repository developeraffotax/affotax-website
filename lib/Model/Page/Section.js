import mongoose from "mongoose";

// One block of a who-we-help page. `kind` decides which of the fields below are used;
// lib/whoWeHelpPage.js lists the kinds and layouts and keeps only the fields a kind needs.

export const ImageSchema = new mongoose.Schema(
	{
		url: { type: String, default: "" },
		alt: { type: String, default: "" },
		// intrinsic size, used by next/image so the layout matches the original static imports
		width: { type: Number, default: 0 },
		height: { type: Number, default: 0 },
	},
	{ _id: false },
);

const SectionItemSchema = new mongoose.Schema({
	title: { type: String, default: "" },
	content: { type: String, default: "" }, // why-choose-us cards: HTML allowed
	image: { type: ImageSchema }, // why-choose-us cards, services "cards" layout
	link: { type: String }, // services "cards" layout
});

export const SectionSchema = new mongoose.Schema({
	kind: { type: String, enum: ["content", "steps", "services", "whyChooseUs"], required: true },
	heading: { type: String, default: "" },

	// steps, services, whyChooseUs
	description: { type: String },
	items: { type: [SectionItemSchema], default: undefined },

	// content: "plain" | "card" | "bordered" | "blob"; services: "grid" | "slider" | "cards"
	layout: { type: String },

	// content
	html: { type: String },
	image: { type: ImageSchema },
	imagePosition: { type: String, enum: ["Left", "Right"] },
	imageWidth: { type: Number }, // percent of the row

	// services: a line of text under the list
	note: { type: String },
});
