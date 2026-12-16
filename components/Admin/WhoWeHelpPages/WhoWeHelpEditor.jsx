"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Alert, Input, Radio, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import RichTextField from "@/components/Admin/shared/RichTextField";
import { Label, ListEditor, UrlImageField } from "@/components/Admin/shared/fields";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
import NewPageForm, { PageSettingsFields } from "@/components/Admin/shared/NewPageForm";

const SECTIONS = [
	{ id: "settings", label: "Settings & SEO" },
	{ id: "hero", label: "Hero" },
	{ id: "content", label: "Content blocks" },
	{ id: "services", label: "Our services" },
	{ id: "why", label: "Why choose us" },
];

// Sections that can be switched off (stored as null, which hides them on the page)
const EMPTY = {
	HeroSection: { heading: "", html: "", imageUrl: "", btnText: "Get Started", btnLink: "/contact-us" },
	OurServicesSection: { heading: "", shortDescription: "", arr: [] },
	WhyChooseUsSection: { heading: "", shortDescription: "", arr: [] },
};

const pickFields = (obj, template) =>
	obj ? Object.fromEntries(Object.keys(template).map((k) => [k, obj[k] ?? template[k]])) : null;

function toEditor(page) {
	return {
		title: page.title || "",
		slug: page.slug,
		disabled: !!page.disabled,
		metaTitle: page.metaTitle || "",
		metaDescription: page.metaDescription || "",
		keywords: (page.keywords || []).map((k) => k.trim()).filter(Boolean),
		HeroSection: pickFields(page.HeroSection, EMPTY.HeroSection),
		ContentWithImageSection: (page.ContentWithImageSection || []).map((s) => ({
			_id: s._id,
			heading: s.heading || "",
			html: s.html || "",
			imageUrl: s.imageUrl || "",
			imagePosition: s.imagePosition === "Right" ? "Right" : "Left", // the template treats anything but "Right" as left
		})),
		OurServicesSection: pickFields(page.OurServicesSection, EMPTY.OurServicesSection),
		WhyChooseUsSection: pickFields(page.WhyChooseUsSection, EMPTY.WhyChooseUsSection),
	};
}

const toPayload = ({ slug, ...rest }) => rest;

export default function WhoWeHelpEditor({ slug }) {
	const router = useRouter();
	const { doc, set, load, dirty } = useEditorDoc(null);
	const [loading, setLoading] = useState(!!slug);
	const [saving, setSaving] = useState(false);
	const [loadError, setLoadError] = useState("");
	const stash = useRef({}); // keeps a section's content while it is switched off

	useEffect(() => {
		if (!slug) return;
		setLoading(true);
		axios
			.get(`/api/admin/who-we-help-pages/${slug}`)
			.then(({ data }) => load(toEditor(data)))
			.catch((error) => setLoadError(error?.response?.data?.message || "Failed to load page"))
			.finally(() => setLoading(false));
	}, [slug, load]);

	if (!slug) {
		return (
			<NewPageForm
				heading="Create a who-we-help page"
				urlPrefix="affotax.com/"
				titlePlaceholder="Accountants for Dentists"
				onCreate={async (values) => {
					const { data } = await axios.post("/api/admin/who-we-help-pages", values);
					message.success("Page created. Now fill in the sections.");
					router.replace(`/admin/who-we-help/edit?slug=${data.slug}`);
				}}
			/>
		);
	}

	if (loadError) return <Alert type="error" showIcon message={loadError} />;
	if (loading || !doc) return <AdminSkeleton variant="editor" />;

	const toggle = (key) => (on) => {
		if (on) {
			set([key], stash.current[key] || structuredClone(EMPTY[key]));
		} else {
			stash.current[key] = doc[key];
			set([key], null);
		}
	};

	const save = async () => {
		setSaving(true);
		try {
			const { data } = await axios.put(`/api/admin/who-we-help-pages/${slug}`, toPayload(doc));
			load(toEditor(data.page));
			message.success("Page saved and published.");
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save page", 6);
		} finally {
			setSaving(false);
		}
	};

	const { HeroSection: hero, OurServicesSection: services, WhyChooseUsSection: why } = doc;

	return (
		<EditorShell
			title={doc.title || slug}
			subtitle={`Who we help · /${slug}`}
			viewHref={`/${slug}`}
			saving={saving}
			dirty={dirty}
			onSave={save}
			sections={SECTIONS}
		>
			<EditorSection id="settings" title="Settings & SEO">
				<PageSettingsFields doc={doc} set={set} url={`/${slug}`} />
			</EditorSection>

			<EditorSection id="hero" title="Hero" description="The top of the page" enabled={!!hero} onToggle={toggle("HeroSection")}>
				{hero && (
					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<div className="flex flex-col gap-1">
							<Label hint="required to show the hero">Heading</Label>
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
				)}
			</EditorSection>

			<EditorSection id="content" title="Content blocks" description="Text next to an image. Add as many as you need; they appear in this order.">
				<ListEditor
					items={doc.ContentWithImageSection}
					onChange={(v) => set(["ContentWithImageSection"], v)}
					itemTitle="Block"
					addLabel="Add content block"
					gridClass="grid grid-cols-1 gap-4"
					newItem={() => ({ heading: "", html: "", imageUrl: "", imagePosition: "Right" })}
					renderItem={(item, setItem) => (
						<div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
							<div className="flex flex-col gap-1">
								<Label>Heading</Label>
								<Input value={item.heading} onChange={(e) => setItem({ ...item, heading: e.target.value })} />
								<Label>Text</Label>
								<RichTextField value={item.html} onChange={(v) => setItem({ ...item, html: v })} />
							</div>
							<div className="flex flex-col gap-3">
								<UrlImageField label="Image" value={item.imageUrl} previewClass="h-28" onChange={(v) => setItem({ ...item, imageUrl: v })} />
								<div>
									<Label>Image position</Label>
									<Radio.Group
										optionType="button"
										value={item.imagePosition}
										onChange={(e) => setItem({ ...item, imagePosition: e.target.value })}
										options={[
											{ value: "Left", label: "Left" },
											{ value: "Right", label: "Right" },
										]}
									/>
								</div>
							</div>
						</div>
					)}
				/>
			</EditorSection>

			<EditorSection id="services" title="Our services" description="A list of services with a short description each" enabled={!!services} onToggle={toggle("OurServicesSection")}>
				{services && (
					<>
						<div className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
							<div>
								<Label>Heading</Label>
								<Input value={services.heading} onChange={(e) => set(["OurServicesSection", "heading"], e.target.value)} />
							</div>
							<div>
								<Label>Short description</Label>
								<Input value={services.shortDescription} onChange={(e) => set(["OurServicesSection", "shortDescription"], e.target.value)} />
							</div>
						</div>
						<div className="mt-3">
							<ListEditor
								items={services.arr}
								onChange={(v) => set(["OurServicesSection", "arr"], v)}
								itemTitle="Service"
								addLabel="Add service"
								gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
								newItem={() => ({ title: "", content: "" })}
								renderItem={(item, setItem) => (
									<>
										<Label>Title</Label>
										<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
										<Label>Text</Label>
										<TextArea rows={3} value={item.content} onChange={(e) => setItem({ ...item, content: e.target.value })} />
									</>
								)}
							/>
						</div>
					</>
				)}
			</EditorSection>

			<EditorSection id="why" title="Why choose us" description="Cards with an image, title and text" enabled={!!why} onToggle={toggle("WhyChooseUsSection")}>
				{why && (
					<>
						<div className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
							<div>
								<Label>Heading</Label>
								<Input value={why.heading} onChange={(e) => set(["WhyChooseUsSection", "heading"], e.target.value)} />
							</div>
							<div>
								<Label>Short description</Label>
								<Input value={why.shortDescription} onChange={(e) => set(["WhyChooseUsSection", "shortDescription"], e.target.value)} />
							</div>
						</div>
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
										<TextArea rows={3} value={item.content} onChange={(e) => setItem({ ...item, content: e.target.value })} />
									</>
								)}
							/>
						</div>
					</>
				)}
			</EditorSection>
		</EditorShell>
	);
}
