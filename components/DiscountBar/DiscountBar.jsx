"use client";

import { useEffect, useRef, useState } from "react";
import { BsCheckCircleFill, BsTagFill } from "react-icons/bs";
import { discountLabel, isDiscountExpired } from "@/lib/discount";
import { storeDiscountCode, useStoredDiscountCode } from "@/lib/discountCode";

// copies of the message in each half of the sliding track, enough to fill a wide screen
const REPEAT = 4;

async function copyText(text) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false; // no clipboard access (old browser, http): the code is still applied
	}
}

/**
 * The strip above the site header that slides a page's offer across the screen.
 * `discount` comes from publicDiscountBar (lib/discount.js); with null nothing is drawn.
 * A click copies the code and saves it, which makes the page's price tags show the reduced
 * price and fills the code in on /cart. The styles are in app/globals.css (.discount-bar).
 * `preview` draws it in place and without the click, for the admin editors.
 */
export default function DiscountBar({ discount, preview = false }) {
	const storedCode = useStoredDiscountCode();
	const [expired, setExpired] = useState(false);
	const [flash, setFlash] = useState(""); // "copied" or "applied", for a few seconds after a click
	const flashTimer = useRef();

	// the page is static, so the end date is checked in the browser
	const endsOn = discount?.endsOn;
	useEffect(() => {
		setExpired(isDiscountExpired({ endsOn }));
	}, [endsOn]);

	useEffect(() => () => clearTimeout(flashTimer.current), []);

	const visible = !!discount && !expired;

	// browsers without :has() move the header down through this class (see globals.css)
	useEffect(() => {
		if (!visible || preview) return;
		document.documentElement.classList.add("has-discount-bar");
		return () => document.documentElement.classList.remove("has-discount-bar");
	}, [visible, preview]);

	if (!visible) return null;

	const { code, text } = discount;
	const label = discountLabel(discount);
	const applied = !preview && storedCode === code;

	const apply = async () => {
		storeDiscountCode(code);
		const copied = await copyText(code);
		setFlash(copied ? "copied" : "applied");
		clearTimeout(flashTimer.current);
		flashTimer.current = setTimeout(() => setFlash(""), 4500);
	};

	// a longer message gets more time, so every bar slides at about the same speed
	const seconds = Math.max(25, Math.round((REPEAT * (text.length * 8 + 260)) / 60));

	const items = Array.from({ length: REPEAT }, (_, i) => (
		<span key={i} className="discount-bar__item">
			{applied ? <BsCheckCircleFill /> : <BsTagFill />}
			<span>{text}</span>
			<span className="discount-bar__code">{code}</span>
			{applied ? <span>Applied: {label} in your cart</span> : <span className="discount-bar__cta">Click to apply</span>}
		</span>
	));

	const content = flash ? (
		<span className="discount-bar__flash">
			<BsCheckCircleFill />
			<span>
				Code <strong>{code}</strong> {flash === "copied" ? "copied and applied" : "applied"}
			</span>
			<span className="max-md:hidden">· {label} is taken off in your cart</span>
		</span>
	) : (
		<span className="discount-bar__track" aria-hidden="true">
			<span className="discount-bar__group">{items}</span>
			<span className="discount-bar__group">{items}</span>
		</span>
	);

	if (preview) {
		return (
			<div className="discount-bar discount-bar--preview" style={{ "--discount-bar-duration": `${seconds}s` }}>
				{content}
			</div>
		);
	}

	return (
		<button type="button" className="discount-bar discount-bar--fixed" style={{ "--discount-bar-duration": `${seconds}s` }} onClick={apply}>
			<span className="sr-only">
				{text}. {applied ? `Code ${code} is applied: ${label} in your cart.` : `Click to copy the code ${code} and apply ${label}.`}
			</span>
			<span className="sr-only" aria-live="polite">
				{flash ? `Code ${code} ${flash === "copied" ? "copied and applied" : "applied"}.` : ""}
			</span>
			{content}
		</button>
	);
}
