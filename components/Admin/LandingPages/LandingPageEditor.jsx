"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Alert, Input, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import RichTextField from "@/components/Admin/shared/RichTextField";
import { Label, ListEditor, UrlImageField } from "@/components/Admin/shared/fields";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
import NewPageForm, { PageSettingsFields } from "@/components/Admin/shared/NewPageForm";
import PricingTiersEditor, { pricingToEditor, pricingToPayload } from "@/components/Admin/shared/PricingTiersEditor";
import DiscountBarEditor, { discountBarToEditor } from "@/components/Admin/shared/DiscountBarEditor";

const SECTIONS = [
	{ id: "settings", label: "Settings & SEO" },
	{ id: "discount", label: "Discount bar" },
	{ id: "hero", label: "Hero" },
	{ id: "pricing", label: "Pricing" },
	{ id: "how", label: "How it works" },
	{ id: "why", label: "Why choose us" },
	{ id: "faqs", label: "FAQs" },
];

// DB document -> editor state
function toEditor(page) {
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
		pricing: pricingToEditor(page.PricingSection),
		HowItWorksSection: { heading: page.HowItWorksSection?.heading || "", arr: page.HowItWorksSection?.arr || [] },
		WhyChooseUsSection: {
			heading: page.WhyChooseUsSection?.heading || "",
			shortDescription: page.WhyChooseUsSection?.shortDescription || "",
			arr: page.WhyChooseUsSection?.arr || [],
		},
		FaqSection: page.FaqSection || [],
		discountBar: discountBarToEditor(page.discountBar),
	};
}

// editor state -> request body
function toPayload(doc) {
	const { pricing, slug, ...rest } = doc;
	return { ...rest, PricingSection: pricingToPayload(pricing) };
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
	if (loading || !doc) return <AdminSkeleton variant="editor" />;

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

			<DiscountBarEditor value={doc.discountBar} onChange={(v) => set(["discountBar"], v)} appliesTo="the three packages of this page" />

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
				<PricingTiersEditor
					pricing={pricing}
					set={set}
					notice={{
						message: "Prices here are what customers pay",
						description: "When you save, each package's price, name and description are copied to this page's checkout service page automatically.",
					}}
				/>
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
