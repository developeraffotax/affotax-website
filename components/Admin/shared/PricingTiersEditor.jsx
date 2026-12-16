"use client";

import { Alert, Button, Checkbox, Input } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Label } from "./fields";

/*
 * Three-package pricing table, as stored on LandingPage.PricingSection and PricingPage:
 *   { title, first|second|third: { pkgName, pkgPrice, pkgTurnover, footerText, packageIncludes[] }, finalArr[] }
 * The site ticks a feature row (finalArr) for a package when its packageIncludes has the same text,
 * so the editor shows one row per feature with a checkbox per package.
 */

export const TIERS = [
	{ key: "first", label: "Package 1" },
	{ key: "second", label: "Package 2 (Popular)" },
	{ key: "third", label: "Package 3" },
];

// "Default" is the schema placeholder for packages that were never filled in
const clean = (v) => (v === undefined || v === null || v === "Default" ? "" : v);

// stored pricing -> editor state
export function pricingToEditor(ps = {}) {
	const tiers = {};
	TIERS.forEach(({ key }) => {
		const t = ps?.[key] || {};
		tiers[key] = {
			pkgName: clean(t.pkgName),
			pkgPrice: clean(t.pkgPrice),
			pkgTurnover: clean(t.pkgTurnover),
			footerText: clean(t.footerText),
		};
	});
	const features = (ps?.finalArr || []).map((text) => ({
		text,
		first: !!ps.first?.packageIncludes?.includes(text),
		second: !!ps.second?.packageIncludes?.includes(text),
		third: !!ps.third?.packageIncludes?.includes(text),
	}));
	return { title: ps?.title || "", ...tiers, features };
}

// editor state -> stored pricing
export function pricingToPayload(pricing) {
	const features = pricing.features.map((f) => ({ ...f, text: f.text.trim() })).filter((f) => f.text);
	const out = { title: pricing.title, finalArr: features.map((f) => f.text) };
	TIERS.forEach(({ key }) => {
		out[key] = {
			...pricing[key],
			packageIncludes: features.filter((f) => f[key]).map((f) => f.text),
		};
	});
	return out;
}

/** `set(path, value)` from useEditorDoc; `path` is where the pricing state lives in the document. */
export default function PricingTiersEditor({ pricing, set, path = ["pricing"], notice }) {
	const at = (...keys) => [...path, ...keys];
	const features = pricing.features;
	const setFeatures = (v) => set(at("features"), v);
	const setFeature = (i, value) => setFeatures(features.map((f, idx) => (idx === i ? value : f)));
	const move = (from, to) => {
		const copy = [...features];
		const [el] = copy.splice(from, 1);
		copy.splice(to, 0, el);
		setFeatures(copy);
	};

	return (
		<div className="flex flex-col gap-5">
			{notice && <Alert type="info" showIcon message={notice.message} description={notice.description} />}

			<div>
				<Label>Section heading</Label>
				<Input value={pricing.title} placeholder="Choose a plan that suits your business" onChange={(e) => set(at("title"), e.target.value)} />
			</div>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
				{TIERS.map(({ key, label }) => (
					<div key={key} className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
						<span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
						<Label>Name</Label>
						<Input value={pricing[key].pkgName} placeholder="Basic" onChange={(e) => set(at(key, "pkgName"), e.target.value)} />
						<Label>Price</Label>
						<Input prefix="£" value={pricing[key].pkgPrice} placeholder="99" onChange={(e) => set(at(key, "pkgPrice"), e.target.value)} />
						<Label hint="under the price">Description</Label>
						<Input value={pricing[key].pkgTurnover} placeholder="Turnover < £25k" onChange={(e) => set(at(key, "pkgTurnover"), e.target.value)} />
						<Label hint="under the Buy button">Footer text</Label>
						<Input value={pricing[key].footerText} placeholder="One-off fee" onChange={(e) => set(at(key, "footerText"), e.target.value)} />
					</div>
				))}
			</div>

			<div>
				<Label hint="tick what each package includes">Features</Label>
				<div className="mt-1 overflow-x-auto rounded-xl border border-slate-200">
					<table className="w-full text-sm">
						<thead className="bg-slate-50 text-xs text-slate-500">
							<tr>
								<th className="px-3 py-2 text-left font-medium">Feature</th>
								{TIERS.map(({ key }) => (
									<th key={key} className="w-28 px-2 py-2 text-center font-medium">
										{pricing[key].pkgName || key}
									</th>
								))}
								<th className="w-28" />
							</tr>
						</thead>
						<tbody>
							{features.map((f, i) => (
								<tr key={i} className="border-t border-slate-100">
									<td className="px-3 py-1.5">
										<Input variant="borderless" value={f.text} placeholder="Feature name" onChange={(e) => setFeature(i, { ...f, text: e.target.value })} />
									</td>
									{TIERS.map(({ key }) => (
										<td key={key} className="text-center">
											<Checkbox checked={f[key]} onChange={(e) => setFeature(i, { ...f, [key]: e.target.checked })} />
										</td>
									))}
									<td className="pr-2">
										<div className="flex justify-end gap-1">
											<Button size="small" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => move(i, i - 1)} />
											<Button size="small" icon={<ArrowDownOutlined />} disabled={i === features.length - 1} onClick={() => move(i, i + 1)} />
											<Button size="small" danger icon={<DeleteOutlined />} onClick={() => setFeatures(features.filter((_, j) => j !== i))} />
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<Button className="mt-2" icon={<PlusOutlined />} onClick={() => setFeatures([...features, { text: "", first: false, second: false, third: false }])}>
					Add feature
				</Button>
			</div>
		</div>
	);
}
