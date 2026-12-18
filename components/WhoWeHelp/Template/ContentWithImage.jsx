import CmsImage from "./CmsImage";

// One "text next to an image" block. Blocks that follow each other sit in one background band
// (see index.jsx), which supplies the spacing between them.

const GRADIENT_HEADING =
	"leading-relaxed bg-gradient-to-br from-orange-700 via-orange-500 via-50% to-orange-800 bg-clip-text text-2xl font-bold text-transparent sm:max-w-2xl sm:text-4xl";
const BODY = "who-we-help-rich mt-4 text-start text-xl leading-relaxed text-gray-800";

// image column / text column, by the image's share of the row
const IMAGE_WIDTH = { 30: "w-[30%]", 40: "w-[40%]", 50: "w-[50%]" };
const TEXT_WIDTH = { 30: "w-[70%]", 40: "w-[60%]", 50: "w-[50%]" };

const IMAGE_SIZES = "(max-width: 1023px) 70vw, 30vw";

export default function ContentWithImage({ layout = "plain", heading, html = "", image, imagePosition = "Left", imageWidth = 30 }) {
	const imageRight = imagePosition === "Right";
	// the image comes first in the markup, so it sits above the text on small screens
	const row = imageRight ? "flex-row-reverse" : "flex-row";
	const imageCol = IMAGE_WIDTH[imageWidth] || IMAGE_WIDTH[30];
	const textCol = TEXT_WIDTH[imageWidth] || TEXT_WIDTH[30];
	const body = <div className={BODY} dangerouslySetInnerHTML={{ __html: html }} />;

	// Image inside an orange blob shape
	if (layout === "blob") {
		return (
			<div className={`flex w-full ${row} max-lg:flex-col gap-10 last:pb-16 items-center justify-center`}>
				<div className="flex flex-row justify-start text-start items-start blob shrink-0 overflow-hidden bg-gradient-to-br from-orange-900 via-orange-500 via-50% to-orange-800">
					<CmsImage image={image} alt={heading} className="h-full w-full object-cover scale-110" sizes="300px" />
				</div>
				<div className="relative flex flex-col items-start justify-center">
					<h2 className={`max-w-sm text-center ${GRADIENT_HEADING}`}>{heading}</h2>
					<div className={`max-w-2xl ${BODY}`} dangerouslySetInnerHTML={{ __html: html }} />
				</div>
			</div>
		);
	}

	// Grey rounded box
	if (layout === "card") {
		return (
			<div className={`flex ${row} max-lg:flex-col max-lg:items-center gap-10 w-full p-12 justify-center items-center bg-slate-200/30 rounded-2xl shadow-lg`}>
				<div className={`flex flex-row justify-start text-start items-start rounded-2xl ${imageCol} max-lg:w-[70%] overflow-hidden`}>
					<CmsImage image={image} alt={heading} sizes={IMAGE_SIZES} />
				</div>
				{imageRight ? (
					<div className={`${textCol} max-w-2xl max-lg:w-full`}>
						<h2 className={`text-start ${GRADIENT_HEADING}`}>{heading}</h2>
						{body}
					</div>
				) : (
					<div className="relative flex flex-col items-start justify-center">
						<h2 className={`max-w-sm text-start ${GRADIENT_HEADING}`}>{heading}</h2>
						<div className={`max-w-2xl ${BODY}`} dangerouslySetInnerHTML={{ __html: html }} />
					</div>
				)}
			</div>
		);
	}

	// No box, a thin line underneath
	if (layout === "bordered") {
		return (
			<div className={`flex ${row} max-lg:flex-col max-lg:items-center gap-10 w-full justify-center items-center lg:min-h-[40vh] border-b border-black/10 pb-8 max-lg:p-12`}>
				<div className={`flex flex-row justify-start text-start items-start overflow-hidden ${imageCol} max-lg:w-[50%]`}>
					<CmsImage image={image} alt={heading} className="drop-shadow-lg" sizes={IMAGE_SIZES} />
				</div>
				<div className="flex flex-col items-start justify-center">
					<h2 className={`max-w-sm text-center ${GRADIENT_HEADING}`}>{heading}</h2>
					<div className={`max-w-2xl ${BODY}`} dangerouslySetInnerHTML={{ __html: html }} />
				</div>
			</div>
		);
	}

	// "plain": no box, enlarged image
	return (
		<div className={`flex ${row} max-lg:flex-col max-lg:items-center gap-16 w-full p-8 justify-center lg:min-h-[50vh]`}>
			<div className={`flex flex-row justify-start text-start items-start rounded-[300px] ${imageCol} max-lg:w-[50%]`}>
				<CmsImage image={image} alt={heading} className="scale-125" sizes={IMAGE_SIZES} />
			</div>
			<div className={`mt-4 max-w-2xl flex flex-col items-start justify-start ${textCol} max-lg:w-full`}>
				<h2 className={`text-start ${GRADIENT_HEADING}`}>{heading}</h2>
				{body}
			</div>
		</div>
	);
}
