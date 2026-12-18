import mongoose from "mongoose";
import { ImageSchema } from "./Section";

export const HeroSchema = new mongoose.Schema(
	{
		heading: {
			type: String,
		},

		slug: {
			type: String,
		},

		image: {
			type: ImageSchema,
		},

		// old pages store the image as a plain URL; `image` replaces it when the page is saved
		imageUrl: {
			type: String,
		},

		html: {
			type: String,
		},




		btnText: {
			type: String,
		},

		// a page path, or #instant-quote to scroll to the quote form
		btnLink: {
			type: String,
		},

		// bouncing button
		btnAnimate: {
			type: Boolean,
		},
	},

);
