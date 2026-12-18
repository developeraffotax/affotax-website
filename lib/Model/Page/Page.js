import mongoose from "mongoose";
import {HeroSchema} from "./HeroSection";
import { SectionSchema } from "./Section";
import { ContentWithImageSectionSchema } from "./SecondSection";
import { OurServicesSectionSchema } from "./ThirdSection";
import {WhyChooseUsSectionSchema } from "./FourthSection";

// A who-we-help page, served at /<slug>. Read it through normalizeWhoWeHelpPage (lib/whoWeHelpPage.js).
const PageSchema = new mongoose.Schema(
	{

		title: {
			type: String
		},

		slug: {
			type: String
		},

        HeroSection: {
			type: HeroSchema,
		},

		// The page's blocks, in the order they are shown. No default: a page saved before
		// sections existed has none, and is read from the three fields below instead.
		sections: {
			type: [SectionSchema],
			default: undefined,
		},

		// Old fixed layout. Removed from a page the first time it is saved with sections.
		ContentWithImageSection: {
			type: [ContentWithImageSectionSchema],
			default: undefined,
		},

        OurServicesSection: {
			type: OurServicesSectionSchema,
		},

		WhyChooseUsSection: {
			type: WhyChooseUsSectionSchema,
		},





		metaTitle: {
			type: String,
		},
		metaDescription: {
			type: String,
		},

		keywords: {
			type: [String],
		},

		disabled: {
			type: Boolean
		},

		// "default" (the site font) or "poppins"
		font: {
			type: String,
		},




	},
	{
		timestamps: true,
	}
);
// console.log(mongoose.models)
const Page = mongoose.models?.Page || mongoose.model("Page", PageSchema);

export default Page;
