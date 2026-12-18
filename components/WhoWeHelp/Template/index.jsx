import EmailPhone from "@/components/Home/Subpages/EmailPhone";
import TrustPilotReviews from "@/components/Home/Subpages/TrustPilotReviews";
import Hero from "./Hero";
import ContentWithImage from "./ContentWithImage";
import Steps from "./Steps";
import OurServices from "./OurServices";
import WhyChooseUs from "./WhyChooseUs";
import InstantQuoteForm from "./InstantQuoteForm";

// The background gradient flips direction from one band to the next, starting under the hero.
const gradient = (index) => (index % 2 === 0 ? "bg-gradient-to-tr" : "bg-gradient-to-br");

/**
 * Renders a who-we-help page: `page` is the output of normalizeWhoWeHelpPage (lib/whoWeHelpPage.js).
 * The hero comes first, then the page's sections in order, then the quote form, reviews and
 * contact strip that every page ends with.
 */
export default function Template({ page }) {
	const { HeroSection: hero, sections = [], font } = page;

	// Content blocks that follow each other share one background band
	const bands = [];
	for (const section of sections) {
		const last = bands[bands.length - 1];
		if (section.kind === "content" && last?.kind === "content") last.blocks.push(section);
		else if (section.kind === "content") bands.push({ kind: "content", blocks: [section] });
		else bands.push(section);
	}

	return (
		<div className={`w-full ${font === "poppins" ? "font-poppins" : ""}`}>
			{hero?.heading && <Hero {...hero} />}

			{bands.map((band, index) => {
				const key = band._id || index;

				switch (band.kind) {
					case "content":
						return (
							<div
								key={band.blocks[0]._id || index}
								className={`flex w-full flex-col gap-20 pt-16 items-center justify-center px-80 max-2xl:px-40 max-xl:px-10 ${gradient(index)} from-orange-300/5 to-orange-900/20`}
							>
								{band.blocks.map((block, i) => (
									<ContentWithImage key={block._id || i} {...block} />
								))}
							</div>
						);
					case "steps":
						return <Steps key={key} {...band} gradient={gradient(index)} />;
					case "services":
						return <OurServices key={key} {...band} gradient={gradient(index)} />;
					case "whyChooseUs":
						return <WhyChooseUs key={key} {...band} gradient={gradient(index)} />;
					default:
						return null;
				}
			})}

			<InstantQuoteForm bg_gradient={gradient(bands.length)} />
			<TrustPilotReviews />
			<EmailPhone />
		</div>
	);
}
