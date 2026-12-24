"use client";

// The discount code the visitor has applied. It is kept in localStorage next to the cart
// (price_id, addon_id), so the cart can fill it in, and /order-success clears it with the cart.

import { useSyncExternalStore } from "react";
import { isDiscountExpired } from "@/lib/discount";

const KEY = "discount_code";
const CHANGE_EVENT = "discount-code-change";

export function getStoredDiscountCode() {
	try {
		return localStorage.getItem(KEY) || "";
	} catch {
		return "";
	}
}

export function storeDiscountCode(code) {
	try {
		if (localStorage.getItem(KEY) === code) return;
		localStorage.setItem(KEY, code);
	} catch {
		return;
	}
	window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearStoredDiscountCode() {
	try {
		localStorage.removeItem(KEY);
	} catch {
		return;
	}
	window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(callback) {
	window.addEventListener(CHANGE_EVENT, callback);
	window.addEventListener("storage", callback); // another tab
	return () => {
		window.removeEventListener(CHANGE_EVENT, callback);
		window.removeEventListener("storage", callback);
	};
}

// "" on the server and until the page has hydrated
export const useStoredDiscountCode = () => useSyncExternalStore(subscribe, getStoredDiscountCode, () => "");

// A page's discount, but only once the visitor has applied its code and while the offer is running.
// Price tags use it to show the reduced price.
export function useAppliedDiscount(discount) {
	const stored = useStoredDiscountCode();
	return discount && stored === discount.code && !isDiscountExpired(discount) ? discount : null;
}
