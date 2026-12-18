import Link from "next/link";
import { FaRegArrowAltCircleRight } from "react-icons/fa";
import CmsImage from "./CmsImage";
import ScrollLink from "./ScrollLink";

export default function Hero({ heading = "", html = "", image, btnText = "", btnLink = "", btnAnimate = false }) {
	const buttonClass = `flex flex-row items-center text-center justify-center gap-x-2 font-semibold rounded-lg text-white px-8 py-3 bg-orange-500 hover:bg-orange-600 transition-all ${btnAnimate ? "animate-bounce" : ""}`;
	const button = (
		<>
			{btnText}
			<FaRegArrowAltCircleRight className="scale-110 " />
		</>
	);

	return (
		<div className="flex w-full flex-row gap-10 items-start justify-center px-80 max-2xl:px-40 max-xl:px-10 pt-20 bg-gradient-to-br from-orange-300/5 to-orange-900/20">
			<div className="w-full max-lg:flex-col items-start justify-center flex border-b border-gray-300 pb-10">
				<div className="relative flex flex-1 flex-col items-start justify-center">
					{/* whitespace-pre-line: a line break typed in the heading is kept */}
					<h1 className="mt-8 max-lg:mt-0 leading-relaxed text-start whitespace-pre-line bg-gradient-to-br from-orange-700 via-orange-500 via-50% to-orange-800 bg-clip-text max-lg:text-5xl font-bold text-transparent sm:max-w-3xl sm:text-6xl">
						{heading}
					</h1>

					{html && (
						<div
							className="who-we-help-rich mt-8 max-w-2xl text-start text-xl leading-relaxed text-gray-800"
							dangerouslySetInnerHTML={{ __html: html }}
						/>
					)}

					{btnText && btnLink && (
						<div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-0 sm:gap-x-4">
							{btnLink.startsWith("#") ? (
								<ScrollLink href={btnLink} className={buttonClass}>
									{button}
								</ScrollLink>
							) : (
								<Link href={btnLink} className={buttonClass}>
									{button}
								</Link>
							)}
						</div>
					)}
				</div>

				{image?.url && (
					<div className="flex-1 flex flex-row justify-start items-start -mt-10 max-lg:m-0">
						<CmsImage
							image={image}
							alt={heading.replace(/\s+/g, " ")}
							className="scale-90 rounded"
							sizes="(max-width: 1023px) 100vw, 50vw"
							priority
						/>
					</div>
				)}
			</div>
		</div>
	);
}
