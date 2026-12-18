"use client";

// A link to a place on the same page (href="#instant-quote") that scrolls there smoothly.
export default function ScrollLink({ href, className, children }) {
	const scroll = (e) => {
		const target = document.getElementById(href.slice(1));
		if (!target) return;
		e.preventDefault();
		target.scrollIntoView({ behavior: "smooth", block: "center" });
	};

	return (
		<a href={href} onClick={scroll} className={className}>
			{children}
		</a>
	);
}
