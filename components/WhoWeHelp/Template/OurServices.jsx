import Reveal from "./Reveal";
import ServicesSlider from "./ServicesSlider";
import TickItem from "./TickItem";

// layout: "grid" (ticks, three per row), "slider" (ticks in a slider) or "cards" (image cards in a slider)
export default function OurServices({ heading, description, layout = "grid", items = [], note, gradient }) {
	return (
		<div className={`flex w-full flex-row gap-10 items-center justify-center px-80 max-2xl:px-40 max-xl:px-10 ${gradient} from-orange-300/5 to-orange-900/20`}>
			<div className="relative w-full py-16 border-b border-gray-300 flex flex-1 flex-col items-center justify-center">
				<h2 className="max-w-sm leading-relaxed text-center bg-gradient-to-br from-orange-700 via-orange-500 via-50% to-orange-800 bg-clip-text font-bold text-transparent sm:max-w-2xl text-4xl">
					{heading}
				</h2>
				{description && <span className="mt-4 max-w-2xl text-center text-lg leading-relaxed text-gray-800">{description}</span>}

				{layout === "grid" ? (
					<Reveal>
						<div className="mt-12 gap-8 flex justify-center items-center">
							<ul className="grid grid-cols-3 gap-20 text-center max-lg:grid-cols-2">
								{items.map((el, index) => (
									<TickItem key={el._id || index} title={el.title} content={el.content} />
								))}
							</ul>
						</div>
					</Reveal>
				) : (
					<ServicesSlider items={items} cards={layout === "cards"} />
				)}

				{note && <p className="text-sm mt-16 w-[50%] max-lg:w-full text-center font-semibold">{note}</p>}
			</div>
		</div>
	);
}
