"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { Alert, Button, Checkbox, Empty, Input, Select, Spin, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import RichTextField from "@/components/Admin/shared/RichTextField";
import { Label, ListEditor, StringListEditor } from "@/components/Admin/shared/fields";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
import NewPageForm, { PageSettingsFields } from "@/components/Admin/shared/NewPageForm";
import DiscountBarEditor, { discountBarToEditor } from "@/components/Admin/shared/DiscountBarEditor";

const SERVICE_SECTIONS = [
	{ id: "settings", label: "Settings & SEO" },
	{ id: "discount", label: "Discount bar" },
	{ id: "content", label: "Top content" },
	{ id: "packages", label: "Packages" },
	{ id: "benefits", label: "Benefits" },
	{ id: "faqs", label: "FAQs" },
	{ id: "suggested", label: "Suggested in cart" },
];

// landing-<slug> pages only hold a landing page's checkout prices; they are never shown on their own
const PRICING_ONLY_SECTIONS = [
	{ id: "settings", label: "Settings" },
	{ id: "packages", label: "Packages" },
	{ id: "suggested", label: "Suggested in cart" },
];

const s = (v) => (v === undefined || v === null ? "" : String(v));
const keepId = (item, rest) => (item?._id ? { _id: item._id, ...rest } : rest);

function toEditor(page) {
	return {
		link: page.link,
		pageType: page.pageType || "service",
		title: s(page.title),
		disabled: !!page.disabled,
		metaTitle: s(page.metaTitle),
		metaDescription: s(page.metaDescription),
		keywords: (page.keywords || []).map((k) => k.trim()).filter(Boolean),
		canonical: s(page.canonical),
		content: s(page.content),
		prices: (page.prices || []).map((p) =>
			keepId(p, {
				priceTitle: s(p.priceTitle),
				priceContent: s(p.priceContent),
				price: s(p.price),
				packageIncludes: (p.packageIncludes || []).map(s),
				addOns: (p.addOns || []).map((a) => keepId(a, { priceTitle: s(a.priceTitle), price: s(a.price), isChecked: !!a.isChecked })),
			})
		),
		benefitsTitle: s(page.benefitsTitle),
		benefits: (page.benefits || []).map((b) => keepId(b, { heading: s(b.heading), paragraph: s(b.paragraph) })),
		faqs: (page.faqs || []).map((f) => keepId(f, { question: s(f.question), answer: s(f.answer) })),
		suggestedPackages: (page.suggestedPackages || []).map((sp) => ({ service: s(sp.service), priceId: s(sp.priceId) })),
		discountBar: discountBarToEditor(page.discountBar),
	};
}

// only the top-level fields that differ from the saved version, so saving one section never rewrites
// the others (and unchanged prices are not copied to a landing page)
function toPayload(doc, savedDoc) {
	const { link, pageType, ...rest } = doc;
	return Object.fromEntries(Object.entries(rest).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(savedDoc?.[key])));
}

/* ------------------------------ packages ------------------------------ */

function PackageFields({ item, setItem }) {
	const setAddOn = (i, value) => setItem({ ...item, addOns: item.addOns.map((a, j) => (j === i ? value : a)) });

	return (
		<>
			<div className="grid grid-cols-[1fr_140px] gap-3">
				<div>
					<Label>Package name</Label>
					<Input value={item.priceTitle} placeholder="Basic" onChange={(e) => setItem({ ...item, priceTitle: e.target.value })} />
				</div>
				<div>
					<Label hint="charged at checkout">Price</Label>
					<Input prefix="£" value={item.price} placeholder="99" inputMode="decimal" onChange={(e) => setItem({ ...item, price: e.target.value })} />
				</div>
			</div>

			<Label hint="short line under the name">Description</Label>
			<TextArea autoSize value={item.priceContent} onChange={(e) => setItem({ ...item, priceContent: e.target.value })} />

			<Label hint="one item per line, press Enter for the next">What&apos;s included</Label>
			<StringListEditor
				items={item.packageIncludes}
				placeholder="e.g. Filing with Companies House"
				addLabel="Add item"
				onChange={(v) => setItem({ ...item, packageIncludes: v })}
			/>

			<Label hint="optional extras the customer can tick">Add-ons</Label>
			<div className="flex flex-col gap-1.5">
				{item.addOns.map((a, i) => (
					<div key={a._id || i} className="flex items-center gap-2">
						<Input value={a.priceTitle} placeholder="Add-on name" onChange={(e) => setAddOn(i, { ...a, priceTitle: e.target.value })} />
						<Input className="!w-28 shrink-0" prefix="£" value={a.price} placeholder="0" onChange={(e) => setAddOn(i, { ...a, price: e.target.value })} />
						<Checkbox className="shrink-0 whitespace-nowrap text-xs" checked={a.isChecked} onChange={(e) => setAddOn(i, { ...a, isChecked: e.target.checked })}>
							Ticked
						</Checkbox>
						<Button
							size="small"
							type="text"
							danger
							icon={<DeleteOutlined />}
							onClick={() => setItem({ ...item, addOns: item.addOns.filter((_, j) => j !== i) })}
						/>
					</div>
				))}
				<div>
					<Button
						size="small"
						type="dashed"
						icon={<PlusOutlined />}
						onClick={() => setItem({ ...item, addOns: [...item.addOns, { priceTitle: "", price: "", isChecked: false }] })}
					>
						Add add-on
					</Button>
				</div>
			</div>
		</>
	);
}

/* -------------------------- suggested packages -------------------------- */

function SuggestedPackages({ value, onChange, currentId }) {
	const [services, setServices] = useState(null);
	const [serviceId, setServiceId] = useState();
	const [priceId, setPriceId] = useState();

	useEffect(() => {
		axios
			.get("/api/service-page/get-all")
			.then(({ data }) => setServices(data))
			.catch(() => setServices([]));
	}, []);

	const byId = useMemo(() => Object.fromEntries((services || []).map((sv) => [sv._id, sv])), [services]);
	const chosen = byId[serviceId];

	if (!services) return <Spin />;

	const add = () => {
		if (!serviceId || !priceId) return;
		if (value.some((v) => v.service === serviceId && v.priceId === priceId)) return message.warning("That package is already suggested");
		onChange([...value, { service: serviceId, priceId }]);
		setServiceId(undefined);
		setPriceId(undefined);
	};

	const serviceLabel = (sv) => `${sv.title || sv.link}${sv.pageType === "pricing_only" ? " (landing prices)" : ""}`;

	return (
		<div className="flex flex-col gap-4">
			{value.length === 0 ? (
				<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No suggestions yet" />
			) : (
				<div className="flex flex-col divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
					{value.map((v, i) => {
						const sv = byId[v.service];
						const price = sv?.prices?.find((p) => p._id === v.priceId);
						return (
							<div key={`${v.service}:${v.priceId}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
								<div className="min-w-0">
									<p className="m-0 truncate font-medium text-slate-800">{sv ? serviceLabel(sv) : "Deleted service"}</p>
									<p className="m-0 text-xs text-slate-500">
										{price ? `${price.priceTitle} · £${price.price}` : "This package no longer exists and will be removed on save"}
									</p>
								</div>
								<Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => onChange(value.filter((_, j) => j !== i))} />
							</div>
						);
					})}
				</div>
			)}

			<div className="flex flex-wrap items-end gap-2">
				<div className="min-w-[260px] flex-1">
					<Label>Service</Label>
					<Select
						showSearch
						className="w-full"
						placeholder="Choose a service"
						optionFilterProp="label"
						value={serviceId}
						onChange={(v) => {
							setServiceId(v);
							setPriceId(undefined);
						}}
						options={services.filter((sv) => sv._id !== currentId && sv.prices?.length).map((sv) => ({ value: sv._id, label: serviceLabel(sv) }))}
					/>
				</div>
				<div className="min-w-[220px] flex-1">
					<Label>Package</Label>
					<Select
						className="w-full"
						placeholder="Choose a package"
						disabled={!chosen}
						value={priceId}
						onChange={setPriceId}
						options={(chosen?.prices || []).map((p) => ({ value: p._id, label: `${p.priceTitle} · £${p.price}` }))}
					/>
				</div>
				<Button icon={<PlusOutlined />} disabled={!serviceId || !priceId} onClick={add}>
					Add suggestion
				</Button>
			</div>
		</div>
	);
}

/* -------------------------------- editor -------------------------------- */

export default function ServicePageEditor({ slug }) {
	const router = useRouter();
	const { doc, set, load, dirty } = useEditorDoc(null);
	const [pageId, setPageId] = useState(null);
	const [loading, setLoading] = useState(!!slug);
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
		if (!slug) return;
		setLoading(true);
		axios
			.get(`/api/admin/service-pages/${slug}`)
			.then(({ data }) => {
				setPageId(data._id);
				loadPage(data);
			})
			.catch((error) => setLoadError(error?.response?.data?.message || "Failed to load page"))
			.finally(() => setLoading(false));
	}, [slug, loadPage]);

	if (!slug) {
		return (
			<NewPageForm
				heading="Create a service page"
				urlPrefix="affotax.com/"
				titlePlaceholder="VAT Registration"
				onCreate={async (values) => {
					const { data } = await axios.post("/api/admin/service-pages", values);
					message.success("Page created. Now add its content and packages.");
					router.replace(`/admin/service-page/create?page=${data.slug}`);
				}}
			/>
		);
	}

	if (loadError) return <Alert type="error" showIcon message={loadError} />;
	if (loading || !doc) return <AdminSkeleton variant="editor" />;

	const pricingOnly = doc.pageType === "pricing_only";
	const landingSlug = pricingOnly ? slug.replace(/^landing-/, "") : null;

	const save = async () => {
		setSaving(true);
		try {
			const { data } = await axios.put(`/api/admin/service-pages/${slug}`, toPayload(doc, savedDoc.current));
			loadPage(data.page);
			message.success(data.landingSynced ? "Saved. The landing page's prices were updated too." : "Page saved and published.");
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save page", 6);
		} finally {
			setSaving(false);
		}
	};

	return (
		<EditorShell
			title={doc.title || slug}
			subtitle={pricingOnly ? `Checkout prices for /services/${landingSlug}` : `Service page · /${slug}`}
			viewHref={pricingOnly ? `/services/${landingSlug}` : `/${slug}`}
			saving={saving}
			dirty={dirty}
			onSave={save}
			sections={pricingOnly ? PRICING_ONLY_SECTIONS : SERVICE_SECTIONS}
		>
			{pricingOnly && (
				<Alert
					type="info"
					showIcon
					message="These prices belong to a landing page"
					description={
						<>
							The easiest place to change them is the{" "}
							<Link href={`/admin/landing-page/edit?slug=${landingSlug}`} className="font-medium">
								landing page editor
							</Link>
							. Packages 1-3 here match its three packages in order: a name, price or description you change here is copied to the landing page
							when you save. Keep the first three in the same order as the landing page.
						</>
					}
				/>
			)}

			<EditorSection id="settings" title={pricingOnly ? "Settings" : "Settings & SEO"}>
				{pricingOnly ? (
					<div className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
						<div>
							<Label hint="shown in the admin list and cart">Title</Label>
							<Input value={doc.title} onChange={(e) => set(["title"], e.target.value)} />
						</div>
						<div>
							<Label>Link</Label>
							<Input value={slug} readOnly disabled />
						</div>
					</div>
				) : (
					<>
						<PageSettingsFields doc={doc} set={set} url={`/${slug}`} titleHint="the main heading of the page" />
						<div className="mt-1 grid grid-cols-1 gap-x-8 lg:grid-cols-2">
							<div />
							<div>
								<Label hint="optional: only if another page should rank instead of this one">Canonical URL</Label>
								<Input addonBefore="affotax.com/" value={doc.canonical} placeholder={slug} onChange={(e) => set(["canonical"], e.target.value)} />
							</div>
						</div>
					</>
				)}
			</EditorSection>

			{/* a landing page's prices get their discount bar in the landing page editor */}
			{!pricingOnly && (
				<DiscountBarEditor value={doc.discountBar} onChange={(v) => set(["discountBar"], v)} appliesTo="the packages of this page" />
			)}

			{!pricingOnly && (
				<EditorSection id="content" title="Top content" description="The text under the page heading">
					<RichTextField value={doc.content} onChange={(v) => set(["content"], v)} />
				</EditorSection>
			)}

			<EditorSection
				id="packages"
				title="Packages"
				description="What customers can buy on this page. Removing a package also removes it from carts and suggestions that point at it."
			>
				<ListEditor
					items={doc.prices}
					onChange={(v) => set(["prices"], v)}
					itemTitle="Package"
					addLabel="Add package"
					gridClass="grid grid-cols-1 gap-4 xl:grid-cols-2"
					newItem={() => ({ priceTitle: "", priceContent: "", price: "", packageIncludes: [""], addOns: [] })}
					renderItem={(item, setItem) => <PackageFields item={item} setItem={setItem} />}
				/>
			</EditorSection>

			{!pricingOnly && (
				<EditorSection id="benefits" title="Benefits" description="The “why choose us” cards">
					<div className="max-w-2xl">
						<Label>Heading</Label>
						<Input value={doc.benefitsTitle} onChange={(e) => set(["benefitsTitle"], e.target.value)} />
					</div>
					<div className="mt-3">
						<ListEditor
							items={doc.benefits}
							onChange={(v) => set(["benefits"], v)}
							itemTitle="Benefit"
							addLabel="Add benefit"
							gridClass="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
							newItem={() => ({ heading: "", paragraph: "" })}
							renderItem={(item, setItem) => (
								<>
									<Label>Heading</Label>
									<Input value={item.heading} onChange={(e) => setItem({ ...item, heading: e.target.value })} />
									<Label>Text</Label>
									<TextArea autoSize={{ minRows: 3 }} value={item.paragraph} onChange={(e) => setItem({ ...item, paragraph: e.target.value })} />
								</>
							)}
						/>
					</div>
				</EditorSection>
			)}

			{!pricingOnly && (
				<EditorSection id="faqs" title="FAQs">
					<ListEditor
						items={doc.faqs}
						onChange={(v) => set(["faqs"], v)}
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
			)}

			<EditorSection
				id="suggested"
				title="Suggested in cart"
				description="When a package from this page is in the cart, these packages are offered alongside it."
			>
				<SuggestedPackages value={doc.suggestedPackages} onChange={(v) => set(["suggestedPackages"], v)} currentId={pageId} />
			</EditorSection>
		</EditorShell>
	);
}
