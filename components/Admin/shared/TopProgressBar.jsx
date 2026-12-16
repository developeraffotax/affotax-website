"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/*
 * Thin brand-coloured bar at the top of the window while the admin navigates.
 * It starts on any click on an internal link (or when `active` is true, e.g. a menu
 * transition) and finishes when the URL changes.
 */
export default function TopProgressBar({ active = false, color = "#ff7f45" }) {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const url = `${pathname}?${searchParams?.toString() || ""}`;

	const [progress, setProgress] = useState(0); // 0 = hidden
	const [visible, setVisible] = useState(false);
	const timer = useRef(null);
	const running = useRef(false);
	const safety = useRef(null);

	const done = useCallback(() => {
		if (!running.current) return;
		running.current = false;
		clearInterval(timer.current);
		clearTimeout(safety.current);
		setProgress(100);
		setTimeout(() => {
			setVisible(false);
			setProgress(0);
		}, 250);
	}, []);

	const start = useCallback(() => {
		if (running.current) return;
		running.current = true;
		setVisible(true);
		setProgress(8);
		clearInterval(timer.current);
		// creep towards 90% until the navigation finishes
		timer.current = setInterval(() => setProgress((p) => (p < 90 ? p + (90 - p) * 0.08 : p)), 200);
		// never get stuck if a click doesn't lead to a new URL
		clearTimeout(safety.current);
		safety.current = setTimeout(done, 10000);
	}, [done]);

	// internal link clicks
	useEffect(() => {
		const onClick = (e) => {
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target.closest?.("a[href]");
			if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
			const next = new URL(a.href, window.location.href);
			if (next.origin !== window.location.origin) return;
			if (next.pathname + next.search === window.location.pathname + window.location.search) return;
			start();
		};
		document.addEventListener("click", onClick, true);
		return () => document.removeEventListener("click", onClick, true);
	}, [start]);

	// menu / router.push transitions
	useEffect(() => {
		if (active) start();
	}, [active, start]);

	// the new screen has arrived
	useEffect(() => {
		done();
	}, [url, done]);

	useEffect(
		() => () => {
			clearInterval(timer.current);
			clearTimeout(safety.current);
		},
		[]
	);

	return (
		<div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[10000] h-[3px]" style={{ opacity: visible ? 1 : 0, transition: "opacity 250ms" }}>
			<div
				className="h-full"
				style={{
					width: `${progress}%`,
					background: color,
					boxShadow: `0 0 8px ${color}, 0 0 4px ${color}`,
					transition: progress === 0 ? "none" : "width 200ms ease-out",
				}}
			/>
		</div>
	);
}
