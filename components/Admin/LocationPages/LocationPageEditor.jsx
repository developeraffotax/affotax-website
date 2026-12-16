"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { Alert, Button, Divider, Input, Radio, Select, Spin, Switch, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import { EyeOutlined, SaveOutlined } from "@ant-design/icons";
import { CustomEditor } from "@/lib/Editor";
import { HtmlInput, ImageField, KeywordsInput, Label, ListEditor } from "@/components/Admin/shared/fields";

const emptyImage = () => ({ url: "", alt: "", width: 0, height: 0 });
const emptyItem = () => ({ title: "", content: "", icon: emptyImage() });

const emptyPage = () => ({
	slug: "",
	name: "",
	disabled: false,
	metaTitle: "",
	metaDescription: "",
	keywords: [],
	canonical: "",
	hero: {
		heading: "",
		content: "",
		image: emptyImage(),
		buttons: [
			{ text: "Services", link: "/services", variant: "solid" },
			{ text: "Get a Quote", link: "/contact-us", variant: "outline" },
		],
	},
	howItWorks: { enabled: true, heading: "", intro: "", items: [] },
	whyChooseUs: { enabled: true, layout: "cards", cardsWrap: false, heading: "", intro: "", items: [], content: "" },
	cta: { enabled: true, heading: "", content: "", buttonText: "Get a Quote", buttonLink: "/contact-us" },
	hiddenContent: "",
	locations: { enabled: false, heading: "", links: [] },
	showTrustPilotReviews: true,
	showEmailPhone: true,
});

const SectionTitle = ({ children, enabled, onToggle }) => (
	<Divider style={{ borderColor: "#eb8110" }}>
		<span className="flex items-center gap-3">
			{children}
			{onToggle && <Switch size="small" checked={enabled} onChange={onToggle} checkedChildren="On" unCheckedChildren="Off" />}
		</span>
	</Divider>
);

export default function LocationPageEditor({ slug }) {
	const router = useRouter();
	const isNew = !slug;

	const [page, setPage] = useState(emptyPage);
	const [isFetching, setIsFetching] = useState(!isNew);
	const [isSaving, setIsSaving] = useState(false);
	const [loadError, setLoadError] = useState("");

	useEffect(() => {
		if (isNew) return;
		setIsFetching(true);
		axios
			.get(`/api/location-pages/${slug}`)
			.then(({ data }) => setPage({ ...emptyPage(), ...data }))
			.catch((error) => setLoadError(error?.response?.data?.message || "Failed to load page"))
			.finally(() => setIsFetching(false));
	}, [slug, isNew]);

	// set(["hero", "heading"], value)
	const set = (path, value) =>
		setPage((prev) => {
			const next = structuredClone(prev);
			let obj = next;
			path.slice(0, -1).forEach((key) => {
				obj[key] ??= {};
				obj = obj[key];
			});
			obj[path[path.length - 1]] = value;
			return next;
		});

	const save = async () => {
		if (!page.slug) return message.error("Slug is required");

		setIsSaving(true);
		try {
			const { data } = isNew
				? await axios.post("/api/location-pages", page)
				: await axios.put(`/api/location-pages/${slug}`, page);

			message.success(isNew ? "Location page created!" : "Location page updated and revalidated!");

			if (isNew || data.slug !== slug) {
				router.replace(`/admin/location-pages/edit?slug=${data.slug}`);
			} else {
				setPage({ ...emptyPage(), ...data });
			}
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save page");
		} finally {
			setIsSaving(false);
		}
	};

	if (loadError) return <Alert type="error" showIcon message={loadError} />;

	const { hero, howItWorks, whyChooseUs, cta, locations } = page;

	return (
		<>
			<Spin spinning={isFetching} fullscreen />

			<div className="sticky top-16 z-10 -mx-2 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f8f9fc]/95 px-2 py-2 backdrop-blur">
				<h1 className="m-0 font-poppins text-xl font-semibold text-slate-800">
					{isNew ? "Create Location Page" : `Edit: ${page.name || page.slug}`}
				</h1>
				<div className="flex gap-2">
					{!isNew && (
						<Link href={`/location/${slug}`} target="_blank">
							<Button icon={<EyeOutlined />}>View live page</Button>
						</Link>
					)}
					<Button type="primary" icon={<SaveOutlined />} loading={isSaving} onClick={save}>
						{isNew ? "Create Page" : "Update Page"}
					</Button>
				</div>
			</div>

			{/* ------------------------- General + SEO ------------------------- */}
			<div className="flex w-full items-start gap-8 max-lg:flex-col">
				<div className="flex w-1/2 flex-col gap-1 max-lg:w-full">
					<SectionTitle>General</SectionTitle>

					<Label hint="shown in the admin list">Name</Label>
					<Input value={page.name} placeholder="Accountants in York" onChange={(e) => set(["name"], e.target.value)} />

					<Label hint="lowercase-and-hyphens">Slug</Label>
					<Input addonBefore="/location/" value={page.slug} placeholder="accountants-in-york" onChange={(e) => set(["slug"], e.target.value)} />

					<div className="mt-3 flex flex-wrap gap-6">
						<span className="flex items-center gap-2 text-sm">
							<Switch checked={!page.disabled} onChange={(v) => set(["disabled"], !v)} /> Published
						</span>
						<span className="flex items-center gap-2 text-sm">
							<Switch checked={page.showTrustPilotReviews} onChange={(v) => set(["showTrustPilotReviews"], v)} /> Trustpilot reviews
						</span>
						<span className="flex items-center gap-2 text-sm">
							<Switch checked={page.showEmailPhone} onChange={(v) => set(["showEmailPhone"], v)} /> Email / phone block
						</span>
					</div>
				</div>

				<div className="flex w-1/2 flex-col gap-1 max-lg:w-full">
					<SectionTitle>SEO</SectionTitle>

					<Label>Meta Title</Label>
					<Input value={page.metaTitle} onChange={(e) => set(["metaTitle"], e.target.value)} />

					<Label>Meta Description</Label>
					<TextArea rows={3} maxLength={800} value={page.metaDescription} onChange={(e) => set(["metaDescription"], e.target.value)} />

					<Label>Keywords</Label>
					<KeywordsInput value={page.keywords} onChange={(v) => set(["keywords"], v)} />

					<Label hint={`empty = /location/${page.slug || "<slug>"}`}>Canonical path</Label>
					<Input value={page.canonical} onChange={(e) => set(["canonical"], e.target.value)} />
				</div>
			</div>

			{/* ------------------------------ Hero ----------------------------- */}
			<SectionTitle>Hero Section</SectionTitle>
			<div className="flex w-full items-start gap-8 max-lg:flex-col">
				<div className="flex w-1/2 flex-col gap-1 max-lg:w-full">
					<HtmlInput label="Heading (H1)" rows={2} value={hero.heading} onChange={(v) => set(["hero", "heading"], v)} />
					<Label>Content</Label>
					<CustomEditor value={hero.content} setValue={(v) => set(["hero", "content"], v)} />
				</div>
				<div className="flex w-1/2 flex-col gap-3 max-lg:w-full">
					<ImageField label="Hero image" image={hero.image} previewClass="h-32" onChange={(v) => set(["hero", "image"], v)} />
					<Label>Buttons</Label>
					<ListEditor
						items={hero.buttons}
						onChange={(v) => set(["hero", "buttons"], v)}
						itemTitle="Button"
						addLabel="Add button"
						gridClass="grid grid-cols-1 gap-3"
						newItem={() => ({ text: "", link: "", variant: "solid" })}
						renderItem={(btn, setBtn) => (
							<div className="grid grid-cols-3 gap-2">
								<Input placeholder="Text" value={btn.text} onChange={(e) => setBtn({ ...btn, text: e.target.value })} />
								<Input placeholder="/contact-us" value={btn.link} onChange={(e) => setBtn({ ...btn, link: e.target.value })} />
								<Select
									value={btn.variant}
									onChange={(v) => setBtn({ ...btn, variant: v })}
									options={[
										{ value: "solid", label: "Solid (orange)" },
										{ value: "outline", label: "Outline" },
									]}
								/>
							</div>
						)}
					/>
				</div>
			</div>

			{/* --------------------------- How it works ------------------------- */}
			<SectionTitle enabled={howItWorks.enabled} onToggle={(v) => set(["howItWorks", "enabled"], v)}>
				How It Works Section (timeline)
			</SectionTitle>
			<div className={howItWorks.enabled ? "" : "pointer-events-none opacity-50"}>
				<HtmlInput label="Heading" value={howItWorks.heading} onChange={(v) => set(["howItWorks", "heading"], v)} />
				<HtmlInput label="Intro text (optional)" rows={2} value={howItWorks.intro} onChange={(v) => set(["howItWorks", "intro"], v)} />
				<div className="mt-3">
					<ListEditor
						items={howItWorks.items}
						onChange={(v) => set(["howItWorks", "items"], v)}
						itemTitle="Step"
						addLabel="Add step"
						gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-4"
						newItem={emptyItem}
						renderItem={(item, setItem) => (
							<>
								<ImageField label="Icon" image={item.icon} onChange={(v) => setItem({ ...item, icon: v })} />
								<HtmlInput label="Title" value={item.title} onChange={(v) => setItem({ ...item, title: v })} />
								<HtmlInput label="Text" rows={4} value={item.content} onChange={(v) => setItem({ ...item, content: v })} />
							</>
						)}
					/>
				</div>
			</div>

			{/* ---------------------------- Services ---------------------------- */}
			<SectionTitle enabled={whyChooseUs.enabled} onToggle={(v) => set(["whyChooseUs", "enabled"], v)}>
				Why Choose Us Section (cards)
			</SectionTitle>
			<div className={whyChooseUs.enabled ? "" : "pointer-events-none opacity-50"}>
				<Label>Layout</Label>
				<Radio.Group
					value={whyChooseUs.layout}
					onChange={(e) => set(["whyChooseUs", "layout"], e.target.value)}
					options={[
						{ value: "cards", label: "Icon cards" },
						{ value: "content", label: "Free content (rich text)" },
					]}
				/>

				{whyChooseUs.layout === "cards" ? (
					<div className="mt-2 flex flex-col gap-1">
						<HtmlInput label="Heading" value={whyChooseUs.heading} onChange={(v) => set(["whyChooseUs", "heading"], v)} />
						<Label>Intro text (optional)</Label>
						<CustomEditor value={whyChooseUs.intro} setValue={(v) => set(["whyChooseUs", "intro"], v)} />
						<span className="mt-2 flex items-center gap-2 text-sm">
							<Switch checked={whyChooseUs.cardsWrap} onChange={(v) => set(["whyChooseUs", "cardsWrap"], v)} />
							Wrap cards, 3 per row (off: all cards in a single row on desktop)
						</span>
						<div className="mt-3">
							<ListEditor
								items={whyChooseUs.items}
								onChange={(v) => set(["whyChooseUs", "items"], v)}
								itemTitle="Card"
								addLabel="Add card"
								gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
								newItem={emptyItem}
								renderItem={(item, setItem) => (
									<>
										<ImageField label="Icon" image={item.icon} onChange={(v) => setItem({ ...item, icon: v })} />
										<HtmlInput label="Title" value={item.title} onChange={(v) => setItem({ ...item, title: v })} />
										<HtmlInput label="Text" rows={5} value={item.content} onChange={(v) => setItem({ ...item, content: v })} />
									</>
								)}
							/>
						</div>
					</div>
				) : (
					<div className="mt-2">
						<Label>Content</Label>
						<CustomEditor value={whyChooseUs.content} setValue={(v) => set(["whyChooseUs", "content"], v)} />
					</div>
				)}
			</div>

			{/* ------------------------------- CTA ------------------------------ */}
			<SectionTitle enabled={cta.enabled} onToggle={(v) => set(["cta", "enabled"], v)}>
				CTA Box
			</SectionTitle>
			<div className={`flex flex-col gap-1 ${cta.enabled ? "" : "pointer-events-none opacity-50"}`}>
				<HtmlInput label="Heading" value={cta.heading} onChange={(v) => set(["cta", "heading"], v)} />
				<Label>Text</Label>
				<CustomEditor value={cta.content} setValue={(v) => set(["cta", "content"], v)} />
				<div className="grid grid-cols-2 gap-4">
					<div>
						<Label>Button text</Label>
						<Input value={cta.buttonText} onChange={(e) => set(["cta", "buttonText"], e.target.value)} />
					</div>
					<div>
						<Label>Button link</Label>
						<Input value={cta.buttonLink} onChange={(e) => set(["cta", "buttonLink"], e.target.value)} />
					</div>
				</div>
			</div>

			{/* ---------------------------- Locations --------------------------- */}
			<SectionTitle enabled={locations.enabled} onToggle={(v) => set(["locations", "enabled"], v)}>
				Locations Served
			</SectionTitle>
			<div className={locations.enabled ? "" : "pointer-events-none opacity-50"}>
				<HtmlInput label="Heading" value={locations.heading} onChange={(v) => set(["locations", "heading"], v)} />
				<div className="mt-3">
					<ListEditor
						items={locations.links}
						onChange={(v) => set(["locations", "links"], v)}
						itemTitle="Link"
						addLabel="Add location link"
						gridClass="grid grid-cols-1 gap-3 lg:grid-cols-2"
						newItem={() => ({ label: "", link: "/location/" })}
						renderItem={(el, setEl) => (
							<div className="grid grid-cols-2 gap-2">
								<Input placeholder="Accountants in Leeds" value={el.label} onChange={(e) => setEl({ ...el, label: e.target.value })} />
								<Input placeholder="/location/accountants-in-leeds" value={el.link} onChange={(e) => setEl({ ...el, link: e.target.value })} />
							</div>
						)}
					/>
				</div>
			</div>

			{/* --------------------------- Hidden SEO --------------------------- */}
			<SectionTitle>Hidden SEO Text</SectionTitle>
			<Label hint="in the page HTML but not shown to visitors">Text</Label>
			<TextArea rows={6} value={page.hiddenContent} onChange={(e) => set(["hiddenContent"], e.target.value)} />

			<div className="mt-6 flex justify-end">
				<Button type="primary" size="large" icon={<SaveOutlined />} loading={isSaving} onClick={save}>
					{isNew ? "Create Page" : "Update Page"}
				</Button>
			</div>
		</>
	);
}
