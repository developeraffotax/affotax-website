"use client";

import { useEffect, useState } from "react";
import { normaliseDiscountCode } from "@/lib/discount";

/**
 * The discount code box in the cart. `code` is the code being applied (a code saved by a
 * discount bar arrives here already filled in) and `quote` is the server's answer for it.
 */
export default function DiscountCode({ code, quote, loading, onApply, onRemove }) {
	const [value, setValue] = useState(code);

	// a code that was applied for the visitor is shown in the box
	useEffect(() => {
		setValue(code);
	}, [code]);

	const submit = (e) => {
		e.preventDefault();
		const entered = normaliseDiscountCode(value);
		if (entered) onApply(entered);
	};

	const saved = quote?.valid && quote.discountPence > 0;
	const tone = !quote ? "" : saved ? "text-green-700" : quote.valid ? "text-amber-700" : "text-red-600";

	return (
		<div className="rounded-xl p-6 w-full mb-8 max-lg:max-w-xl max-lg:mx-auto bg-gray-50">
			<form onSubmit={submit} className="flex flex-wrap items-end gap-3">
				<label className="flex flex-col gap-1 flex-1 min-w-[200px]">
					<span className="font-medium text-gray-900">Discount code</span>
					<input
						type="text"
						name="discount-code"
						value={value}
						onChange={(e) => setValue(e.target.value.toUpperCase())}
						placeholder="Enter your code"
						autoComplete="off"
						autoCapitalize="characters"
						spellCheck={false}
						maxLength={30}
						className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 tracking-wider uppercase placeholder:normal-case placeholder:tracking-normal focus:border-orange-500 focus:outline-none"
					/>
				</label>
				<button
					type="submit"
					disabled={loading || !value.trim()}
					className="rounded-lg bg-orange-600 px-6 py-2.5 font-semibold text-white transition-all duration-300 hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{loading ? "Checking..." : "Apply"}
				</button>
			</form>

			{quote && !loading && (
				<p className={`mt-3 text-sm font-medium ${tone}`} role="status">
					{saved ? "✓ " : ""}
					{quote.message}
					{code && (
						<button type="button" onClick={onRemove} className="ml-2 text-gray-500 underline hover:text-gray-800">
							Remove
						</button>
					)}
				</p>
			)}
		</div>
	);
}
