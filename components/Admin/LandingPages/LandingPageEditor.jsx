"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Alert, Button, Checkbox, Input, Spin, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import RichTextField from "@/components/Admin/shared/RichTextField";
import { Label, ListEditor, UrlImageField } from "@/components/Admin/shared/fields";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import NewPageForm, { PageSettingsFields } from "@/components/Admin/shared/NewPageForm";

const TIERS = [
	{ key: "first", label: "Package 1" },
	{ key: "second", label: "Package 2 (Popular)" },
	{ key: "third", label: "Package 3" },
];

const SECTIONS = [
	{ id: "settings", label: "Settings & SEO" },
	{ id: "hero", label: "Hero" },
	{ id: "pricing", label: "Pricing" },
	{ id: "how", label: "How it works" },
	{ id: "why", label: "Why choose us" },
	{ id: "faqs", label: "FAQs" },
];

// "Default" is the schema placeholder for packages that were never filled in
const clean = (v) => (v === undefined || v === null || v === "Default" ? "" : v);

// DB document -> editor state. Pricing features become rows with a checkbox per package.
function toEditor(page) {
	const ps = page.PricingSection || {};
	const tiers = {};
	TIERS.forEach(({ key }) => {
		const t = ps[key] || {};
		tiers[key] = {
			pkgName: clean(t.pkgName),
			pkgPrice: clean(t.pkgPrice),
			pkgTurnover: clean(t.pkgTurnover),
			footerText: clean(t.footerText),
		};
	});
	const features = (ps.finalArr || []).map((text) => ({
		text,
		first: !!ps.first?.packageIncludes?.includes(text),
		second: !!ps.second?.packageIncludes?.includes(text),
		third: !!ps.third?.packageIncludes?.includes(text),
	}));

	return {
		title: page.title || "",
		slug: page.slug,
		disabled: !!page.disabled,
		metaTitle: page.metaTitle || "",
		metaDescription: page.metaDescription || "",
		keywords: (page.keywords || []).map((k) => k.trim()).filter(Boolean),
		HeroSection: {
			heading: page.HeroSection?.heading || "",
			html: page.HeroSection?.html || "",
			imageUrl: page.HeroSection?.imageUrl || "",
			btnText: page.HeroSection?.btnText || "",
			btnLink: page.HeroSection?.btnLink || "",
		},
		pricing: { title: ps.title || "", ...tiers, features },
		HowItWorksSection: { heading: page.HowItWorksSection?.heading || "", arr: page.HowItWorksSection?.arr || [] },
		WhyChooseUsSection: {
			heading: page.WhyChooseUsSection?.heading || "",
			shortDescription: page.WhyChooseUsSection?.shortDescription || "",
			arr: page.WhyChooseUsSection?.arr || [],
		},
		FaqSection: page.FaqSection || [],
	};
}

// editor state -> request body
function toPayload(doc) {
	const { pricing, slug, ...rest } = doc;
	const features = pricing.features.map((f) => ({ ...f, text: f.text.trim() })).filter((f) => f.text);
	const PricingSection = { title: pricing.title, finalArr: features.map((f) => f.text) };
	TIERS.forEach(({ key }) => {
		PricingSection[key] = {
			...pricing[key],
			packageIncludes: features.filter((f) => f[key]).map((f) => f.text),
		};
	});
	return { ...rest, PricingSection };
}

/* ------------------------------------------------------------------ */

function PricingEditor({ pricing, set }) {
	const features = pricing.features;
	const setFeatures = (v) => set(["pricing", "features"], v);
	const setFeature = (i, value) => setFeatures(features.map((f, idx) => (idx === i ? value : f)));
	const move = (from, to) => {
		const copy = [...features];
		const [el] = copy.splice(from, 1);
		copy.splice(to, 0, el);
		setFeatures(copy);
	};

	return (
		<div className="flex flex-col gap-5">
			<Alert
				type="info"
				showIcon
				message="Prices here are what customers pay"
				description="When you save, each package's price, name and description are copied to this page's checkout service page automatically."
			/>

			<div>
				<Label>Section heading</Label>
				<Input value={pricing.title} placeholder="Choose a plan that suits your business" onChange={(e) => set(["pricing", "title"], e.target.value)} />
			</div>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
				{TIERS.map(({ key, label }) => (
					<div key={key} className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
						<span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
						<Label>Name</Label>
						<Input value={pricing[key].pkgName} placeholder="Basic" onChange={(e) => set(["pricing", key, "pkgName"], e.target.value)} />
						<Label>Price</Label>
						<Input prefix="£" value={pricing[key].pkgPrice} placeholder="99" onChange={(e) => set(["pricing", key, "pkgPrice"], e.target.value)} />
						<Label hint="under the price">Description</Label>
						<Input value={pricing[key].pkgTurnover} placeholder="Turnover < £25k" onChange={(e) => set(["pricing", key, "pkgTurnover"], e.target.value)} />
						<Label hint="under the Buy button">Footer text</Label>
						<Input value={pricing[key].footerText} placeholder="One-off fee" onChange={(e) => set(["pricing", key, "footerText"], e.target.value)} />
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

/* ------------------------------------------------------------------ */

export default function LandingPageEditor({ slug }) {
	const router = useRouter();
	const { doc, set, load, dirty } = useEditorDoc(null);
	const [loading, setLoading] = useState(!!slug);
	const [saving, setSaving] = useState(false);
	const [loadError, setLoadError] = useState("");

	useEffect(() => {
		if (!slug) return;
		setLoading(true);
		axios
			.get(`/api/admin/landing-pages/${slug}`)
			.then(({ data }) => load(toEditor(data)))
			.catch((error) => setLoadError(error?.response?.data?.message || "Failed to load page"))
			.finally(() => setLoading(false));
	}, [slug, load]);

	if (!slug) {
		return (
			<NewPageForm
				heading="Create a landing page"
				urlPrefix="/services/"
				titlePlaceholder="Online VAT Returns"
				onCreate={async (values) => {
					const { data } = await axios.post("/api/admin/landing-pages", values);
					message.success("Landing page created. Now fill in the sections.");
					router.replace(`/admin/landing-page/edit?slug=${data.slug}`);
				}}
			/>
		);
	}

	if (loadError) return <Alert type="error" showIcon message={loadError} />;
	if (loading || !doc) return <Spin size="large" className="!flex w-full justify-center py-20" />;

	const save = async () => {
		setSaving(true);
		try {
			const { data } = await axios.put(`/api/admin/landing-pages/${slug}`, toPayload(doc));
			load(toEditor(data.page));
			const changes = data.sync?.changes?.length ? ` Checkout prices updated: ${data.sync.changes.join(", ")}` : "";
			if (data.sync && !data.sync.synced) {
				message.warning(`Page saved, but checkout prices were not synced: ${data.sync.reason}`, 8);
			} else {
				message.success(`Landing page saved and published.${changes}`, changes ? 6 : 3);
			}
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save page", 6);
		} finally {
			setSaving(false);
		}
	};

	const { HeroSection: hero, pricing, HowItWorksSection: how, WhyChooseUsSection: why } = doc;

	return (
		<EditorShell
			title={doc.title || slug}
			subtitle={`Landing page · /services/${slug}`}
			viewHref={`/services/${slug}`}
			saving={saving}
			dirty={dirty}
			onSave={save}
			sections={SECTIONS}
		>
			<EditorSection id="settings" title="Settings & SEO">
				<PageSettingsFields doc={doc} set={set} url={`/services/${slug}`} />
			</EditorSection>

			<EditorSection id="hero" title="Hero" description="The top of the page">
				<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
					<div className="flex flex-col gap-1">
						<Label>Heading</Label>
						<TextArea autoSize value={hero.heading} onChange={(e) => set(["HeroSection", "heading"], e.target.value)} />
						<Label>Text</Label>
						<RichTextField value={hero.html} onChange={(v) => set(["HeroSection", "html"], v)} />
					</div>
					<div className="flex flex-col gap-3">
						<UrlImageField label="Image" value={hero.imageUrl} previewClass="h-32" onChange={(v) => set(["HeroSection", "imageUrl"], v)} />
						<div className="grid grid-cols-2 gap-3">
							<div>
								<Label hint="leave empty to hide">Button text</Label>
								<Input value={hero.btnText} onChange={(e) => set(["HeroSection", "btnText"], e.target.value)} />
							</div>
							<div>
								<Label>Button link</Label>
								<Input value={hero.btnLink} placeholder="/contact-us" onChange={(e) => set(["HeroSection", "btnLink"], e.target.value)} />
							</div>
						</div>
					</div>
				</div>
			</EditorSection>

			<EditorSection id="pricing" title="Pricing" description="Three packages with a Buy button each">
				<PricingEditor pricing={pricing} set={set} />
			</EditorSection>

			<EditorSection id="how" title="How it works" description="Steps on the dark band. The icons are added automatically in order (up to 4).">
				<Label>Heading</Label>
				<Input value={how.heading} onChange={(e) => set(["HowItWorksSection", "heading"], e.target.value)} />
				<div className="mt-3">
					<ListEditor
						items={how.arr}
						onChange={(v) => set(["HowItWorksSection", "arr"], v)}
						itemTitle="Step"
						addLabel="Add step"
						gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-4"
						newItem={() => ({ title: "", content: "" })}
						renderItem={(item, setItem) => (
							<>
								<Label>Title</Label>
								<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
								<Label>Text</Label>
								<TextArea rows={4} value={item.content} onChange={(e) => setItem({ ...item, content: e.target.value })} />
							</>
						)}
					/>
				</div>
			</EditorSection>

			<EditorSection id="why" title="Why choose us" description="Cards with an image, title and text">
				<Label>Heading</Label>
				<Input value={why.heading} onChange={(e) => set(["WhyChooseUsSection", "heading"], e.target.value)} />
				<div className="mt-3">
					<ListEditor
						items={why.arr}
						onChange={(v) => set(["WhyChooseUsSection", "arr"], v)}
						itemTitle="Card"
						addLabel="Add card"
						gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
						newItem={() => ({ title: "", content: "", imageUrl: "" })}
						renderItem={(item, setItem) => (
							<>
								<UrlImageField label="Image" value={item.imageUrl} onChange={(v) => setItem({ ...item, imageUrl: v })} />
								<Label>Title</Label>
								<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
								<Label>Text</Label>
								<TextArea rows={4} value={item.content} onChange={(e) => setItem({ ...item, content: e.target.value })} />
							</>
						)}
					/>
				</div>
			</EditorSection>

			<EditorSection id="faqs" title="FAQs">
				<ListEditor
					items={doc.FaqSection}
					onChange={(v) => set(["FaqSection"], v)}
					itemTitle="Question"
					addLabel="Add question"
					gridClass="grid grid-cols-1 gap-4"
					newItem={() => ({ question: "", answer: "" })}
					renderItem={(item, setItem) => (
						<>
							<Label>Question</Label>
							<Input value={item.question} onChange={(e) => setItem({ ...item, question: e.target.value })} />
							<Label>Answer</Label>
							<RichTextField value={item.answer} onChange={(v) => setItem({ ...item, answer: v })} />
						</>
					)}
				/>
			</EditorSection>
		</EditorShell>
	);
}
