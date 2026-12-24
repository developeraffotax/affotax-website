"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { Alert, Input, InputNumber, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import RichTextField from "@/components/Admin/shared/RichTextField";
import { KeywordsInput, Label, ListEditor, UrlImageField } from "@/components/Admin/shared/fields";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
import DiscountBarEditor, { discountBarToEditor } from "@/components/Admin/shared/DiscountBarEditor";

const SECTIONS = [
	{ id: "seo", label: "SEO & reviews" },
	{ id: "discount", label: "Discount bar" },
	{ id: "hero", label: "Hero" },
	{ id: "how", label: "How it works" },
	{ id: "why", label: "Why choose us" },
	{ id: "cta", label: "Call to action" },
	{ id: "links", label: "Who we help links" },
];

const s = (v) => (v === undefined || v === null ? "" : String(v));
const keepId = (item, rest) => (item?._id ? { _id: item._id, ...rest } : rest);

// Only fields the homepage actually shows. The hero heading and image are fixed in
// components/Home/Subpages/HomeTop.jsx, so they are not edited here (the API keeps them).
function toEditor(page) {
	return {
		metaTitle: s(page.metaTitle),
		metaDescription: s(page.metaDescription),
		keywords: (page.keywords || []).map((k) => k.trim()).filter(Boolean),
		googleReviewsCount: page.googleReviewsCount ?? 0,
		discountBar: discountBarToEditor(page.discountBar),
		HeroSection: { html: s(page.HeroSection?.html) },
		HowItWorksSection: {
			heading: s(page.HowItWorksSection?.heading),
			arr: (page.HowItWorksSection?.arr || []).map((el) => keepId(el, { iconUrl: s(el.iconUrl), title: s(el.title), content: s(el.content) })),
		},
		WhyChooseUsSection: {
			heading: s(page.WhyChooseUsSection?.heading),
			arr: (page.WhyChooseUsSection?.arr || []).map((el) => keepId(el, { iconUrl: s(el.iconUrl), title: s(el.title), content: s(el.content) })),
		},
		CTASection: { heading: s(page.CTASection?.heading), html: s(page.CTASection?.html) },
		LinksSection: {
			heading: s(page.LinksSection?.heading),
			arr: (page.LinksSection?.arr || []).map((el) => keepId(el, { title: s(el.title), path: s(el.path) })),
		},
	};
}

// only what changed since the last save
const toPayload = (doc, savedDoc) =>
	Object.fromEntries(Object.entries(doc).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(savedDoc?.[key])));

export default function HomepageEditor() {
	const { doc, set, load, dirty } = useEditorDoc(null);
	const [saving, setSaving] = useState(false);
	const [loadError, setLoadError] = useState("");
	const savedDoc = useRef(null);

	const loadPage = useCallback(
		(page) => {
			const value = toEditor(page);
			savedDoc.current = value;
			load(value);
		},
		[load]
	);

	useEffect(() => {
		axios
			.get("/api/admin/homepage")
			.then(({ data }) => loadPage(data))
			.catch((error) => setLoadError(error?.response?.data?.message || "Failed to load the homepage"));
	}, [loadPage]);

	if (loadError) return <Alert type="error" showIcon message={loadError} />;
	if (!doc) return <AdminSkeleton variant="editor" />;

	const save = async () => {
		setSaving(true);
		try {
			const { data } = await axios.put("/api/admin/homepage", toPayload(doc, savedDoc.current));
			loadPage(data.page);
			message.success("Homepage saved and published.");
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save the homepage", 6);
		} finally {
			setSaving(false);
		}
	};

	const { HowItWorksSection: how, WhyChooseUsSection: why, CTASection: cta, LinksSection: links } = doc;
	const metaTitleLen = doc.metaTitle.length;
	const metaDescLen = doc.metaDescription.length;

	return (
		<EditorShell title="Homepage" subtitle="affotax.com/" viewHref="/" saving={saving} dirty={dirty} onSave={save} sections={SECTIONS}>
			<EditorSection id="seo" title="SEO & reviews">
				<div className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
					<div className="flex flex-col gap-1">
						<Label hint={`${metaTitleLen} characters, aim for 50-60`}>Meta title</Label>
						<Input value={doc.metaTitle} onChange={(e) => set(["metaTitle"], e.target.value)} />
						<Label hint={`${metaDescLen} characters, aim for 140-160`}>Meta description</Label>
						<TextArea rows={3} value={doc.metaDescription} onChange={(e) => set(["metaDescription"], e.target.value)} />
					</div>
					<div className="flex flex-col gap-1">
						<Label>Keywords</Label>
						<KeywordsInput value={doc.keywords} onChange={(v) => set(["keywords"], v)} />
						<Label hint="shown next to the Google rating in the hero">Google reviews</Label>
						<InputNumber min={0} precision={0} className="!w-40" value={doc.googleReviewsCount} onChange={(v) => set(["googleReviewsCount"], v ?? 0)} />
					</div>
				</div>
			</EditorSection>

			<DiscountBarEditor
				value={doc.discountBar}
				onChange={(v) => set(["discountBar"], v)}
				appliesTo="the three packages shown on the homepage (the same ones as on the pricing page)"
			/>

			<EditorSection id="hero" title="Hero" description="The text under the main heading. The heading and image are part of the page design.">
				<RichTextField value={doc.HeroSection.html} onChange={(v) => set(["HeroSection", "html"], v)} />
			</EditorSection>

			<EditorSection id="how" title="How it works" description="Steps shown in a row of four, each with its own icon">
				<div className="max-w-2xl">
					<Label>Heading</Label>
					<Input value={how.heading} onChange={(e) => set(["HowItWorksSection", "heading"], e.target.value)} />
				</div>
				{how.arr.length > 4 && <Alert className="!mt-3" type="warning" showIcon message="Only the first four steps get an icon. Keep this to four steps." />}
				<div className="mt-3">
					<ListEditor
						items={how.arr}
						onChange={(v) => set(["HowItWorksSection", "arr"], v)}
						itemTitle="Step"
						addLabel="Add step"
						gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-4"
						newItem={() => ({ iconUrl: "", title: "", content: "" })}
						renderItem={(item, setItem) => (
							<>
								<Label>Title</Label>
								<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
								<Label>Text</Label>
								<TextArea autoSize={{ minRows: 4 }} value={item.content} onChange={(e) => setItem({ ...item, content: e.target.value })} />
							</>
						)}
					/>
				</div>
			</EditorSection>

			<EditorSection id="why" title="Why choose us" description="Cards with an icon, title and text">
				<div className="max-w-2xl">
					<Label>Heading</Label>
					<Input value={why.heading} onChange={(e) => set(["WhyChooseUsSection", "heading"], e.target.value)} />
				</div>
				<div className="mt-3">
					<ListEditor
						items={why.arr}
						onChange={(v) => set(["WhyChooseUsSection", "arr"], v)}
						itemTitle="Card"
						addLabel="Add card"
						gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
						newItem={() => ({ iconUrl: "", title: "", content: "" })}
						renderItem={(item, setItem) => (
							<>
								<UrlImageField label="Icon" value={item.iconUrl} previewClass="h-16" onChange={(v) => setItem({ ...item, iconUrl: v })} />
								<Label>Title</Label>
								<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
								<Label>Text</Label>
								<TextArea autoSize={{ minRows: 3 }} value={item.content} onChange={(e) => setItem({ ...item, content: e.target.value })} />
							</>
						)}
					/>
				</div>
			</EditorSection>

			<EditorSection id="cta" title="Call to action" description="Shown at the end of the “Why choose us” section">
				<div className="max-w-2xl">
					<Label>Heading</Label>
					<Input value={cta.heading} onChange={(e) => set(["CTASection", "heading"], e.target.value)} />
				</div>
				<Label>Text</Label>
				<RichTextField value={cta.html} onChange={(v) => set(["CTASection", "html"], v)} />
			</EditorSection>

			<EditorSection id="links" title="Who we help links" description="Links to the who-we-help pages, shown after “Why choose us”">
				<div className="max-w-2xl">
					<Label>Heading</Label>
					<Input value={links.heading} onChange={(e) => set(["LinksSection", "heading"], e.target.value)} />
				</div>
				<div className="mt-3">
					<ListEditor
						items={links.arr}
						onChange={(v) => set(["LinksSection", "arr"], v)}
						itemTitle="Link"
						addLabel="Add link"
						gridClass="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3"
						newItem={() => ({ title: "", path: "/" })}
						renderItem={(item, setItem) => (
							<div className="grid grid-cols-2 gap-2">
								<div>
									<Label>Text</Label>
									<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
								</div>
								<div>
									<Label>Link</Label>
									<Input value={item.path} placeholder="/freelance-accountants" onChange={(e) => setItem({ ...item, path: e.target.value })} />
								</div>
							</div>
						)}
					/>
				</div>
			</EditorSection>
		</EditorShell>
	);
}
