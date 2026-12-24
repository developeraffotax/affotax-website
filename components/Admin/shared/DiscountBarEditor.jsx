"use client";

import dayjs from "dayjs";
import Link from "next/link";
import { DatePicker, Input, InputNumber, Segmented } from "antd";
import DiscountBar from "@/components/DiscountBar/DiscountBar";
import { isDiscountExpired, publicDiscountBar } from "@/lib/discount";
import { EditorSection } from "./editor";
import { Label } from "./fields";

// DB value -> editor state (pages saved before discount bars existed have none)
export function discountBarToEditor(bar) {
	return {
		enabled: !!bar?.enabled,
		text: bar?.text || "",
		code: bar?.code || "",
		type: bar?.type === "fixed" ? "fixed" : "percent",
		value: bar?.value ?? null,
		endsOn: bar?.endsOn || "",
	};
}

/**
 * The "Discount bar" card of a page editor (service, landing and home pages).
 *   <DiscountBarEditor value={doc.discountBar} onChange={(v) => set(["discountBar"], v)} appliesTo="this page's packages" />
 * `appliesTo` says which packages the code takes money off. The APIs check the value with
 * cleanDiscountBar (lib/discount.js) when the page is saved.
 */
export default function DiscountBarEditor({ id = "discount", value, onChange, appliesTo }) {
	const update = (key, v) => onChange({ ...value, [key]: v });
	const percent = value.type !== "fixed";
	const preview = publicDiscountBar({ ...value, enabled: true });

	return (
		<EditorSection
			id={id}
			title="Discount bar"
			description="A strip above the header of this page that slides your offer across the screen"
			enabled={value.enabled}
			onToggle={(on) => update("enabled", on)}
		>
			<div className="grid grid-cols-1 gap-x-8 gap-y-1 lg:grid-cols-2">
				<div className="flex flex-col gap-1">
					<Label hint="what slides across the bar">Message</Label>
					<Input
						value={value.text}
						maxLength={200}
						placeholder="Christmas offer: 10% off every package on this page"
						onChange={(e) => update("text", e.target.value)}
					/>

					<Label hint="letters and numbers, no spaces">Discount code</Label>
					<Input
						className="!w-56 font-semibold tracking-wider"
						value={value.code}
						maxLength={30}
						placeholder="SAVE10"
						onChange={(e) => update("code", e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
					/>
				</div>

				<div className="flex flex-col gap-1">
					<Label hint={percent ? "taken off each package" : "pounds taken off each package"}>Discount</Label>
					<div className="flex items-center gap-2">
						<Segmented
							value={value.type}
							onChange={(v) => update("type", v)}
							options={[
								{ value: "percent", label: "% off" },
								{ value: "fixed", label: "£ off" },
							]}
						/>
						<InputNumber
							className="!w-32"
							min={0}
							max={percent ? 100 : undefined}
							precision={percent ? 0 : 2}
							prefix={percent ? undefined : "£"}
							suffix={percent ? "%" : undefined}
							value={value.value}
							placeholder={percent ? "10" : "20"}
							onChange={(v) => update("value", v ?? null)}
						/>
					</div>

					<Label hint="optional: the last day the code works (UK time)">Ends on</Label>
					<DatePicker
						className="!w-56"
						format="D MMM YYYY"
						placeholder="No end date"
						value={value.endsOn ? dayjs(value.endsOn, "YYYY-MM-DD") : null}
						onChange={(date) => update("endsOn", date ? date.format("YYYY-MM-DD") : "")}
					/>
				</div>
			</div>

			<Label hint="how visitors see it">Preview</Label>
			{preview ? (
				<DiscountBar discount={preview} preview />
			) : isDiscountExpired(value) ? (
				<p className="m-0 text-sm text-red-500">This offer has ended: the bar is no longer shown and the code no longer works. Change the end date to run it again.</p>
			) : (
				<p className="m-0 text-sm text-slate-400">Enter a code and a discount to see the bar.</p>
			)}

			<p className="m-0 mt-3 text-xs text-slate-500">
				A visitor clicks the bar to copy the code. The prices on this page then show the discount, and the code is filled in for them
				in the cart. It takes money off {appliesTo} only. To let one code work on several pages, give those pages the same code.
				For a code that works in the cart without a bar, use{" "}
				<Link href="/admin/discount-codes" target="_blank" className="font-medium text-[#d9531a] underline">
					Discount Codes
				</Link>
				.
			</p>
		</EditorSection>
	);
}
