"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Alert, Button, Input, Popconfirm, Radio, Switch, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import RichTextField from "@/components/Admin/shared/RichTextField";
import { HtmlInput, ImageField, Label, ListEditor } from "@/components/Admin/shared/fields";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
import NewPageForm, { PageSettingsFields } from "@/components/Admin/shared/NewPageForm";
import { IMAGE_WIDTHS, QUOTE_FORM_ID } from "@/lib/whoWeHelpPage";

// A who-we-help page is a hero followed by any number of sections, in any order
// (see lib/whoWeHelpPage.js). The page always ends with the quote form, reviews and contact strip.

const emptyImage = () => ({ url: "", alt: "", width: 0, height: 0 });
const emptyHero = (heading = "") => ({ heading, html: "", image: emptyImage(), btnText: "Get a Quote", btnLink: "/contact-us", btnAnimate: false });

// The kinds of section: what the editor calls them and what a new one starts with
const KINDS = {
	content: {
		label: "Text & image",
		description: "A heading and text next to an image",
		create: () => ({ kind: "content", heading: "", layout: "plain", html: "", image: emptyImage(), imagePosition: "Right", imageWidth: 30 }),
	},
	steps: {
		label: "Steps",
		description: "Numbered steps in a row, e.g. how to get started",
		create: () => ({ kind: "steps", heading: "", description: "", items: [] }),
	},
	services: {
		label: "Services",
		description: "A list of services, as a grid or a slider",
		create: () => ({ kind: "services", heading: "", layout: "grid", description: "", items: [], note: "" }),
	},
	whyChooseUs: {
		label: "Why choose us",
		description: "Cards with an image, a title and text, three per row",
		create: () => ({ kind: "whyChooseUs", heading: "", description: "", items: [] }),
	},
};

const CONTENT_LAYOUTS = [
	{ value: "plain", label: "Plain", hint: "No background, with a large image." },
	{ value: "card", label: "Box", hint: "Inside a grey rounded box." },
	{ value: "bordered", label: "Underlined", hint: "No background, with a thin line underneath." },
	{ value: "blob", label: "Blob", hint: "The image sits inside an orange blob shape of a fixed size." },
];

const SERVICES_LAYOUTS = [
	{ value: "grid", label: "Grid", hint: "A tick, a title and text for each service, three per row." },
	{ value: "slider", label: "Slider", hint: "The same ticks in a slider, three at a time." },
	{ value: "cards", label: "Image cards", hint: "A slider of cards with an image. A card can link to a page." },
];

const ITEMS_GRID = "grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3";

const uid = () => Math.random().toString(36).slice(2);

// `_key` identifies a section while it is being edited (a new one has no _id yet); it is not saved
const toEditor = (page) => ({ ...page, sections: page.sections.map((s) => ({ ...s, _key: s._id || uid() })) });
const toPayload = ({ slug, sections, ...rest }) => ({ ...rest, sections: sections.map(({ _key, ...s }) => s) });

function LayoutPicker({ label, options, value, onChange }) {
	return (
		<div>
			<Label>{label}</Label>
			<Radio.Group optionType="button" value={value} onChange={(e) => onChange(e.target.value)} options={options.map(({ value: v, label: l }) => ({ value: v, label: l }))} />
			<p className="m-0 mt-1 text-xs text-slate-400">{options.find((o) => o.value === value)?.hint}</p>
		</div>
	);
}

// Heading + short description, shared by the steps, services and why-choose-us sections
function HeadingFields({ section, update }) {
	return (
		<div className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
			<div>
				<Label>Heading</Label>
				<Input value={section.heading} onChange={(e) => update({ heading: e.target.value })} />
			</div>
			<div>
				<Label hint="optional, shown under the heading">Short description</Label>
				<Input value={section.description} onChange={(e) => update({ description: e.target.value })} />
			</div>
		</div>
	);
}

function ContentFields({ section, update }) {
	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
			<div className="flex min-w-0 flex-col gap-1">
				<Label>Heading</Label>
				<Input value={section.heading} onChange={(e) => update({ heading: e.target.value })} />
				<Label>Text</Label>
				<RichTextField value={section.html} onChange={(v) => update({ html: v })} />
			</div>
			<div className="flex flex-col gap-2">
				<ImageField label="Image" image={section.image} previewClass="h-28" onChange={(image) => update({ image })} />
				<LayoutPicker label="Style" options={CONTENT_LAYOUTS} value={section.layout} onChange={(layout) => update({ layout })} />
				<div className="flex flex-wrap gap-x-6">
					<div>
						<Label>Image side</Label>
						<Radio.Group
							optionType="button"
							value={section.imagePosition}
							onChange={(e) => update({ imagePosition: e.target.value })}
							options={[
								{ value: "Left", label: "Left" },
								{ value: "Right", label: "Right" },
							]}
						/>
					</div>
					{section.layout !== "blob" && (
						<div>
							<Label>Image width</Label>
							<Radio.Group
								optionType="button"
								value={section.imageWidth}
								onChange={(e) => update({ imageWidth: e.target.value })}
								options={IMAGE_WIDTHS.map((w) => ({ value: w, label: `${w}%` }))}
							/>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

function StepsFields({ section, update }) {
	return (
		<>
			<HeadingFields section={section} update={update} />
			<div className="mt-3">
				<ListEditor
					items={section.items}
					onChange={(items) => update({ items })}
					itemTitle="Step"
					addLabel="Add step"
					gridClass={ITEMS_GRID}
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
	);
}

function ServicesFields({ section, update }) {
	const cards = section.layout === "cards";

	return (
		<>
			<HeadingFields section={section} update={update} />
			<div className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
				<LayoutPicker label="Style" options={SERVICES_LAYOUTS} value={section.layout} onChange={(layout) => update({ layout })} />
				<div>
					<Label hint="optional, a line of text under the list">Footnote</Label>
					<TextArea autoSize={{ minRows: 2 }} value={section.note} onChange={(e) => update({ note: e.target.value })} />
				</div>
			</div>
			<div className="mt-3">
				<ListEditor
					items={section.items}
					onChange={(items) => update({ items })}
					itemTitle="Service"
					addLabel="Add service"
					gridClass={ITEMS_GRID}
					newItem={() => ({ title: "", content: "", image: emptyImage(), link: "" })}
					renderItem={(item, setItem) => (
						<>
							{cards && <ImageField label="Image" image={item.image} onChange={(image) => setItem({ ...item, image })} />}
							<Label>Title</Label>
							<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
							<Label>Text</Label>
							<TextArea rows={3} value={item.content} onChange={(e) => setItem({ ...item, content: e.target.value })} />
							{cards && (
								<>
									<Label hint="optional, the page the card opens">Link</Label>
									<Input value={item.link} placeholder="/bookkeeping-services" onChange={(e) => setItem({ ...item, link: e.target.value })} />
								</>
							)}
						</>
					)}
				/>
			</div>
		</>
	);
}

function WhyChooseUsFields({ section, update }) {
	return (
		<>
			<HeadingFields section={section} update={update} />
			<div className="mt-3">
				<ListEditor
					items={section.items}
					onChange={(items) => update({ items })}
					itemTitle="Card"
					addLabel="Add card"
					gridClass={ITEMS_GRID}
					newItem={() => ({ title: "", content: "", image: emptyImage() })}
					renderItem={(item, setItem) => (
						<>
							<ImageField label="Image" image={item.image} onChange={(image) => setItem({ ...item, image })} />
							<Label>Title</Label>
							<Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} />
							<HtmlInput label="Text" rows={3} value={item.content} onChange={(v) => setItem({ ...item, content: v })} />
						</>
					)}
				/>
			</div>
		</>
	);
}

const FIELDS = { content: ContentFields, steps: StepsFields, services: ServicesFields, whyChooseUs: WhyChooseUsFields };

export default function WhoWeHelpEditor({ slug }) {
	const router = useRouter();
	const { doc, set, load, dirty } = useEditorDoc(null);
	const [loading, setLoading] = useState(!!slug);
	const [saving, setSaving] = useState(false);
	const [loadError, setLoadError] = useState("");
	const heroStash = useRef(null); // keeps the hero's content while it is switched off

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

	const { HeroSection: hero, sections } = doc;

	const toggleHero = (on) => {
		if (on) {
			set(["HeroSection"], heroStash.current || emptyHero(doc.title));
		} else {
			heroStash.current = hero;
			set(["HeroSection"], null);
		}
	};

	const setSections = (value) => set(["sections"], value);
	const moveSection = (from, to) => {
		const next = [...sections];
		const [section] = next.splice(from, 1);
		next.splice(to, 0, section);
		setSections(next);
	};

	const save = async () => {
		setSaving(true);
		try {
			const { data } = await axios.put(`/api/admin/who-we-help-pages/${slug}`, toPayload(doc));
			// keep each section's key, so the cards on screen are not rebuilt after a save
			const page = toEditor(data.page);
			page.sections.forEach((s, i) => {
				if (sections[i]) s._key = sections[i]._key;
			});
			load(page);
			message.success("Page saved and published.");
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save page", 6);
		} finally {
			setSaving(false);
		}
	};

	const sectionId = (section) => `section-${section._key}`;

	return (
		<EditorShell
			title={doc.title || slug}
			subtitle={`Who we help · /${slug}`}
			viewHref={`/${slug}`}
			saving={saving}
			dirty={dirty}
			onSave={save}
			sections={[
				{ id: "settings", label: "Settings & SEO" },
				{ id: "hero", label: "Hero" },
				...sections.map((s, i) => ({ id: sectionId(s), label: `${i + 1}. ${KINDS[s.kind].label}` })),
				{ id: "add-section", label: "+ Add section" },
			]}
		>
			<EditorSection id="settings" title="Settings & SEO">
				<PageSettingsFields doc={doc} set={set} url={`/${slug}`} />
				<Label hint="used for all the text on the page">Font</Label>
				<Radio.Group
					optionType="button"
					value={doc.font}
					onChange={(e) => set(["font"], e.target.value)}
					options={[
						{ value: "default", label: "Site default" },
						{ value: "poppins", label: "Poppins" },
					]}
				/>
			</EditorSection>

			<EditorSection id="hero" title="Hero" description="The top of the page" enabled={!!hero} onToggle={toggleHero}>
				{hero && (
					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<div className="flex min-w-0 flex-col gap-1">
							<Label hint="required to show the hero; press Enter for a line break">Heading</Label>
							<TextArea autoSize value={hero.heading} onChange={(e) => set(["HeroSection", "heading"], e.target.value)} />
							<Label>Text</Label>
							<RichTextField value={hero.html} onChange={(v) => set(["HeroSection", "html"], v)} />
						</div>
						<div className="flex flex-col gap-3">
							<ImageField label="Image" image={hero.image} previewClass="h-32" onChange={(image) => set(["HeroSection", "image"], image)} />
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
							<p className="m-0 text-xs text-slate-400">
								Link to a page (e.g. /contact-us), or use <code>#{QUOTE_FORM_ID}</code> to scroll down to the quote form on this page.
							</p>
							<span className="flex items-center gap-2 text-sm">
								<Switch checked={hero.btnAnimate} onChange={(v) => set(["HeroSection", "btnAnimate"], v)} /> Bouncing button
							</span>
						</div>
					</div>
				)}
			</EditorSection>

			{sections.map((section, i) => {
				const Fields = FIELDS[section.kind];
				const update = (patch) => set(["sections", i], { ...section, ...patch });

				return (
					<EditorSection
						key={section._key}
						id={sectionId(section)}
						title={`${i + 1}. ${KINDS[section.kind].label}`}
						description={section.heading || KINDS[section.kind].description}
						extra={
							<div className="flex shrink-0 gap-1">
								<Button size="small" icon={<ArrowUpOutlined />} title="Move up" disabled={i === 0} onClick={() => moveSection(i, i - 1)} />
								<Button size="small" icon={<ArrowDownOutlined />} title="Move down" disabled={i === sections.length - 1} onClick={() => moveSection(i, i + 1)} />
								<Popconfirm
									title="Remove this section?"
									description="It is removed from the page when you save."
									okText="Remove"
									okButtonProps={{ danger: true }}
									onConfirm={() => setSections(sections.filter((_, j) => j !== i))}
								>
									<Button size="small" danger icon={<DeleteOutlined />} title="Remove section" />
								</Popconfirm>
							</div>
						}
					>
						<Fields section={section} update={update} />
					</EditorSection>
				);
			})}

			<EditorSection
				id="add-section"
				title="Add a section"
				description="A new section goes to the end of the page; use its arrows to move it up. The quote form, Trustpilot reviews and contact details always follow the last section."
			>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
					{Object.entries(KINDS).map(([kind, { label, description, create }]) => (
						<button
							key={kind}
							type="button"
							className="flex flex-col gap-1 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-left transition hover:border-[#ff7f45] hover:bg-orange-50"
							onClick={() => setSections([...sections, { ...create(), _key: uid() }])}
						>
							<span className="flex items-center gap-2 font-poppins text-sm font-semibold text-slate-800">
								<PlusOutlined /> {label}
							</span>
							<span className="text-xs text-slate-500">{description}</span>
						</button>
					))}
				</div>
			</EditorSection>
		</EditorShell>
	);
}
