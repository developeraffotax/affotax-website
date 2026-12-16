import Link from "next/link";
import Image from "next/image";
import TrustPilotReviews from "@/components/Home/Subpages/TrustPilotReviews";
import EmailPhone from "@/components/Home/Subpages/EmailPhone";

// Renders a LocationPage document (lib/Model/LocationPage). The markup mirrors the
// original hand-written location pages so migrated pages look the same.

const Html = ({ as: Tag = "div", html, ...rest }) => (
	<Tag {...rest} dangerouslySetInnerHTML={{ __html: html || "" }} />
);

function DbImage({ image, className, fallbackAlt = "" }) {
	if (!image?.url) return null;

	const hasSize = image.width > 0 && image.height > 0;

	return (
		<Image
			className={className}
			src={image.url}
			alt={image.alt || fallbackAlt}
			width={hasSize ? image.width : 0}
			height={hasSize ? image.height : 0}
			sizes={hasSize ? undefined : "100vw"}
			style={hasSize ? undefined : { width: "100%", height: "auto" }}
		/>
	);
}

const Divider = () => (
	<div className="flex mt-6 justify-center">
		<div className="w-16 h-1 rounded-full bg-primary inline-flex" />
	</div>
);

const buttonClass = {
	solid: "inline-flex text-secondary shadow-md shadow-black/15 bg-primary border-0 py-2 px-6 hover:outline-primary outline-1 outline outline-transparent hover:bg-transparent hover:text-primary rounded-md text-lg font-semibold",
	outline:
		"inline-flex text-primary shadow-md shadow-black/15 bg-transparent border-0 py-2 px-6 outline-primary outline-1 outline hover:bg-primary hover:text-secondary rounded-md text-lg font-semibold",
};

function Hero({ hero }) {
	if (!hero) return null;

	return (
		<section className=" text-gray-600 w-full bg-slate-50 pt-8 px-80 max-2xl:px-40 max-xl:px-10  max-lg:px-8 bgImage">
			<div className="container mx-auto ">
				<div className=" flex pb-24  flex-row max-lg:flex-col  max-lg:px-4 max-lg:py-8  items-center  justify-between  ">
					<div className="items-start pt-10 max-lg:pt-0 w-[50%] max-w-2xl text-left  flex flex-col  mb-16 md:mb-0  max-lg:w-full max-lg:text-left max-lg:items-center max-lg:pr-0 ">
						<Html
							as="h1"
							className=" text-5xl  max-lg:text-4xl mb-4 font-bold  text-tertiary max-lg:text-left"
							html={hero.heading}
						/>
						<Html
							className="location-rich mb-8  text-tertiary/[70] text-xl max-lg:text-lg"
							html={hero.content}
						/>
						{hero.buttons?.length > 0 && (
							<div className="flex justify-center text-nowrap ">
								{hero.buttons.map((btn, i) => (
									<Link key={btn._id || i} href={btn.link || "/"}>
										<button
											className={`${i > 0 ? "ml-4 " : ""}${buttonClass[btn.variant] || buttonClass.solid}`}
										>
											{" "}
											{btn.text}{" "}
										</button>
									</Link>
								))}
							</div>
						)}
					</div>

					<div className=" w-[50%]  max-lg:w-full  max-lg:mb-4 scale-125">
						<DbImage
							className="object-cover object-center rounded  drop-shadow-xl "
							image={hero.image}
							fallbackAlt="hero"
						/>
					</div>
				</div>
			</div>
		</section>
	);
}

function HowItWorks({ section }) {
	if (!section?.enabled) return null;
	const items = section.items || [];

	return (
		<section className="bg-slate-50 py-12 sm:py-16 lg:py-12 xl:py-12 w-full drop-shadow-lg px-80 max-2xl:px-40 max-xl:px-20  max-lg:px-8  ">
			<div className="mx-auto max-w-7xl px-4  max-lg:px-4">
				<div className="text-center mb-12">
					<Html
						as="h2"
						className="sm:text-3xl text-2xl font-medium title-font text-gray-900 mb-4"
						html={section.heading}
					/>
					{section.intro && <Html className="location-rich" html={section.intro} />}
					<Divider />
				</div>
				<ul className="mx-auto mt-12 grid grid-cols-1 gap-10 sm:mt-16 lg:mt-20 lg:grid-cols-4">
					{items.map((item, i) => (
						<li key={item._id || i} className="flex-start group relative flex lg:flex-col">
							{i < items.length - 1 && (
								<span
									className="absolute left-[18px] top-14 h-[calc(100%_-_32px)] w-px bg-gray-300 lg:right-0 lg:left-auto lg:top-[18px] lg:h-px lg:w-[calc(100%_-_72px)]"
									aria-hidden="true"
								/>
							)}
							<div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-300 bg-gray-50 transition-all duration-200 group-hover:border-gray-200 group-hover:bg-gray-200">
								<DbImage image={item.icon} className="p-2" fallbackAlt="icon" />
							</div>
							<div className="ml-6 lg:ml-0 lg:mt-10">
								<Html
									as="h3"
									className="text-xl font-bold text-gray-900 before:mb-2 before:block before:font-mono before:text-sm before:text-gray-500"
									html={item.title}
								/>
								<Html as="h4" className="mt-2 text-base text-gray-700" html={item.content} />
							</div>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

function Cta({ cta }) {
	if (!cta?.enabled) return null;

	return (
		<div className=" mt-20  text-center items-center bg-slate-50 w-full rounded-xl p-12 max-lg:p-6 drop-shadow-md ">
			<Html as="h2" className=" title-font text-3xl font-semibold " html={cta.heading} />
			<Html className="location-rich mt-4 text-md " html={cta.content} />
			{cta.buttonText && (
				<Link href={cta.buttonLink || "/contact-us"}>
					<button className="drop-shadow-md transition-all  mt-4 inline-flex text-secondary bg-primary border-0 py-2 px-6 hover:outline-primary outline-1 outline outline-transparent hover:bg-transparent hover:text-primary rounded-md text-lg font-semibold hover:scale-105 active:scale-95  ">
						{" "}
						{cta.buttonText}{" "}
					</button>
				</Link>
			)}
		</div>
	);
}

function WhyChooseUs({ section, cta }) {
	const showSection = section?.enabled;
	if (!showSection && !cta?.enabled) return null;

	if (showSection && section.layout === "content") {
		return (
			<section className="text-gray-600 body-font px-80 max-2xl:px-40 max-xl:px-10  max-lg:px-8">
				<div className="container px-5 py-12 mx-auto ">
					<Html className="location-content" html={section.content} />
					<Cta cta={cta} />
				</div>
			</section>
		);
	}

	return (
		<section className="text-gray-600 body-font px-80 max-2xl:px-40 max-xl:px-10  max-lg:px-8">
			<div className="container px-5 py-12 mx-auto">
				{showSection && (
					<>
						<div className="text-center mb-16">
							<Html
								as="h2"
								className="sm:text-3xl text-2xl font-medium title-font text-gray-900 mb-4"
								html={section.heading}
							/>
							{section.intro && <Html className="location-rich" html={section.intro} />}
							<Divider />
						</div>
						<div
							className={`flex ${section.cardsWrap ? "flex-wrap" : "max-md:flex-wrap"} sm:-m-4 -mx-4 -mb-10 -mt-4 md:space-y-0 space-y-6`}
						>
							{(section.items || []).map((item, i) => (
								<div key={item._id || i} className="p-4 md:w-1/3 flex flex-col text-center items-center">
									<div className="w-20 h-20 inline-flex items-center justify-center rounded-full  text-primary mb-5 flex-shrink-0">
										<DbImage image={item.icon} />
									</div>
									<div className="flex-grow">
										<Html
											as="h2"
											className="text-primary text-lg title-font font-medium mb-3"
											html={item.title}
										/>
										<Html className="leading-relaxed text-base" html={item.content} />
									</div>
								</div>
							))}
						</div>
					</>
				)}

				<Cta cta={cta} />
			</div>
		</section>
	);
}

function Locations({ section }) {
	if (!section?.enabled || !section.links?.length) return null;

	return (
		<section className=" bg-slate-50 text-gray-600 body-font w-full drop-shadow-md  py-8 ">
			<div className="container px-5 py-12 mx-auto">
				<div className="text-center mb-8">
					<Html
						as="h2"
						className="sm:text-3xl text-2xl font-medium title-font text-gray-900 mb-4"
						html={section.heading}
					/>
					<Divider />
				</div>

				<ul className="mx-auto items-center text-center">
					{section.links.map((el, i) => (
						<Link key={el._id || i} href={el.link || "/"}>
							<li className="p-4 bg-white rounded-lg inline-block m-4 text-2xl drop-shadow-md">
								<div className="flex items-center">
									<svg
										fill="none"
										stroke="currentColor"
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth="3"
										className="text-primary w-6 h-6 mr-4"
										viewBox="0 0 24 24"
									>
										<path d="M5 13l4 4L19 7"></path>
									</svg>
									<span className="title-font font-medium">{el.label}</span>
								</div>
							</li>
						</Link>
					))}
				</ul>
			</div>
		</section>
	);
}

export default function LocationTemplate({ page }) {
	return (
		<main className="w-full  flex flex-col items-center justify-between   max-lg:p-0">
			<Hero hero={page.hero} />
			<HowItWorks section={page.howItWorks} />
			<WhyChooseUs section={page.whyChooseUs} cta={page.cta} />

			{page.hiddenContent && (
				<section className="hidden">
					<p>{page.hiddenContent}</p>
				</section>
			)}

			<Locations section={page.locations} />

			{page.showTrustPilotReviews !== false && <TrustPilotReviews />}
			{page.showEmailPhone !== false && <EmailPhone />}
		</main>
	);
}
