"use client";

import { useState } from "react";
import { Button, Input, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import { PlusOutlined } from "@ant-design/icons";
import { KeywordsInput, Label } from "./fields";

export const slugify = (value) =>
	String(value || "")
		.toLowerCase()
		.trim()
		.replace(/&/g, "and")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");

/**
 * First step for a new page: only the fields needed to create it. `onCreate(values)` must
 * create the page and resolve with its slug (or throw).
 */
export default function NewPageForm({ heading, urlPrefix, titlePlaceholder, onCreate }) {
	const [values, setValues] = useState({ title: "", slug: "", metaTitle: "", metaDescription: "", keywords: [] });
	const [slugTouched, setSlugTouched] = useState(false);
	const [saving, setSaving] = useState(false);

	const update = (key, value) =>
		setValues((prev) => {
			const next = { ...prev, [key]: value };
			if (key === "title" && !slugTouched) next.slug = slugify(value);
			return next;
		});

	const submit = async () => {
		if (!values.title.trim()) return message.error("Enter a page title");
		if (!values.slug) return message.error("Enter a slug");
		setSaving(true);
		try {
			await onCreate(values);
		} catch (error) {
			message.error(error?.response?.data?.message || error?.message || "Failed to create page");
			setSaving(false);
		}
	};

	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
			<h1 className="m-0 font-poppins text-xl font-semibold text-slate-800">{heading}</h1>
			<p className="m-0 mb-3 text-sm text-slate-500">Start with the basics. You can fill in every section on the next screen.</p>

			<Label>Page title</Label>
			<Input size="large" placeholder={titlePlaceholder} value={values.title} onChange={(e) => update("title", e.target.value)} />

			<Label hint="created from the title, lowercase-and-hyphens">URL</Label>
			<Input
				addonBefore={urlPrefix}
				value={values.slug}
				onChange={(e) => {
					setSlugTouched(true);
					update("slug", slugify(e.target.value));
				}}
			/>

			<Label hint="defaults to the page title">Meta title</Label>
			<Input value={values.metaTitle} onChange={(e) => update("metaTitle", e.target.value)} />

			<Label>Meta description</Label>
			<TextArea rows={3} value={values.metaDescription} onChange={(e) => update("metaDescription", e.target.value)} />

			<Label>Keywords</Label>
			<KeywordsInput value={values.keywords} onChange={(v) => update("keywords", v)} />

			<div className="mt-4 flex justify-end">
				<Button type="primary" size="large" icon={<PlusOutlined />} loading={saving} onClick={submit}>
					Create page & continue
				</Button>
			</div>
		</div>
	);
}

/** Title / URL / published / SEO block used at the top of every page editor. */
export function PageSettingsFields({ doc, set, url, titleHint = "shown in the admin list" }) {
	const titleLen = (doc.metaTitle || "").length;
	const descLen = (doc.metaDescription || "").length;

	return (
		<div className="grid grid-cols-1 gap-x-8 gap-y-1 lg:grid-cols-2">
			<div className="flex flex-col gap-1">
				<Label hint={titleHint}>Page title</Label>
				<Input value={doc.title} onChange={(e) => set(["title"], e.target.value)} />

				<Label hint="can't be changed after creation">URL</Label>
				<Input value={url} readOnly disabled />

				<Label>Status</Label>
				<div className="flex items-center gap-3 text-sm">
					<Button size="small" type={doc.disabled ? "default" : "primary"} onClick={() => set(["disabled"], false)}>
						Published
					</Button>
					<Button size="small" type={doc.disabled ? "primary" : "default"} danger={!!doc.disabled} onClick={() => set(["disabled"], true)}>
						Hidden
					</Button>
					<span className="text-xs text-slate-400">{doc.disabled ? "Visitors get a 404" : "Live on the site"}</span>
				</div>
			</div>

			<div className="flex flex-col gap-1">
				<Label hint={`${titleLen} characters, aim for 50-60`}>Meta title</Label>
				<Input value={doc.metaTitle} onChange={(e) => set(["metaTitle"], e.target.value)} />

				<Label hint={`${descLen} characters, aim for 140-160`}>Meta description</Label>
				<TextArea rows={3} value={doc.metaDescription} onChange={(e) => set(["metaDescription"], e.target.value)} />

				<Label>Keywords</Label>
				<KeywordsInput value={doc.keywords || []} onChange={(v) => set(["keywords"], v)} />
			</div>
		</div>
	);
}
