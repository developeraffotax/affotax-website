"use client";

import Link from "next/link";
import { Splide, SplideSlide } from "@splidejs/react-splide";
import "@splidejs/react-splide/css";
import CmsImage from "./CmsImage";
import TickItem from "./TickItem";

// The services list as a slider: three tick items per view ("slider"), or image cards that
// link to a page ("cards").

function ServiceCard({ title, content, image, link }) {
	const picture = <CmsImage image={image} alt={title} className="rounded-t-lg scale-90" sizes="(max-width: 1023px) 90vw, 400px" />;
	const heading = <h5 className="mb-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{title}</h5>;

	return (
		<div className="max-w-sm bg-white/50 border w-full border-gray-200 rounded-2xl shadow-md dark:bg-gray-800 dark:border-gray-700 h-full p-2">
			{link ? <Link href={link}>{picture}</Link> : picture}
			<div className="p-5">
				{link ? <Link href={link}>{heading}</Link> : heading}
				<p className="mb-3 font-normal text-gray-700 text-sm dark:text-gray-400">{content}</p>
			</div>
		</div>
	);
}

export default function ServicesSlider({ items = [], cards = false }) {
	if (cards) {
		return (
			<div className="mt-12 gap-8 w-full flex justify-center items-center p-8">
				<Splide
					options={{
						rewind: true,
						pagination: true,
						arrows: true,
						perPage: 3,
						breakpoints: {
							1600: { perPage: 2, arrows: false },
							1024: { perPage: 1, arrows: false },
						},
					}}
					className="w-full"
				>
					{items.map((el, index) => (
						<SplideSlide key={el._id || index} className="py-12 px-8 max-lg:px-0 w-full">
							<ServiceCard {...el} />
						</SplideSlide>
					))}
				</Splide>
			</div>
		);
	}

	return (
		<div className="mt-12 gap-8 w-full flex justify-center items-center">
			<Splide
				options={{
					rewind: true,
					pagination: false,
					arrows: true,
					perPage: 3,
					breakpoints: {
						1000: { perPage: 1, pagination: true, arrows: false },
					},
				}}
				className="w-full p-12"
			>
				{items.map((el, index) => (
					<SplideSlide key={el._id || index} className="py-8">
						<TickItem as="div" title={el.title} content={el.content} textClass="text-sm text-center max-w-72" />
					</SplideSlide>
				))}
			</Splide>
		</div>
	);
}
