"use client";

import { animated, useInView } from "@react-spring/web";

// Slides its children up and fades them in when they scroll into view.
export default function Reveal({ children }) {
	const [ref, springs] = useInView(() => ({
		from: { opacity: 0, y: 300 },
		to: { opacity: 1, y: 0 },
	}));

	return (
		<animated.div ref={ref} style={springs}>
			{children}
		</animated.div>
	);
}
