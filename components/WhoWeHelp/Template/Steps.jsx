import Reveal from "./Reveal";

// Numbered steps in a row. The numbers come from the order of the items.
export default function Steps({ heading, description, items = [], gradient }) {
	return (
		<div className={`flex w-full flex-row gap-10 items-center justify-center px-80 max-2xl:px-40 max-xl:px-10 ${gradient} from-orange-300/5 to-orange-900/20`}>
			<div className="relative py-16 max-lg:pt-12 max-lg:pb-16 border-b border-gray-300 flex flex-1 flex-col items-center justify-center">
				<h2 className="max-w-sm leading-relaxed text-center bg-gradient-to-br from-orange-700 via-orange-500 via-50% to-orange-800 bg-clip-text text-2xl font-bold text-transparent sm:max-w-2xl sm:text-4xl">
					{heading}
				</h2>
				{description && <span className="mt-4 max-w-2xl text-start text-xl leading-relaxed text-gray-800">{description}</span>}

				<Reveal>
					<div className="mt-12 gap-8 flex justify-center items-center">
						<ul className="flex justify-center items-start max-lg:items-center gap-8 text-center max-lg:flex-col">
							{items.map((el, index) => (
								<li key={el._id || index} className="flex flex-col justify-center items-center gap-4">
									<div className="bg-[#23314E] drop-shadow-md rounded-full aspect-square flex justify-center items-center text-4xl font-oswald font-semibold text-white w-24">
										{index + 1}
									</div>
									<h3 className="font-semibold text-xl font-poppins">{el.title}</h3>
									<p className="text-sm max-w-52">{el.content}</p>
								</li>
							))}
						</ul>
					</div>
				</Reveal>
			</div>
		</div>
	);
}
