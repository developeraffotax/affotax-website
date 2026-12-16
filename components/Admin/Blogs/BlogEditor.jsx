"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import axios from "axios";
import { Editor } from "@tinymce/tinymce-react";
import { Alert, DatePicker, Input, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import { KeywordsInput, Label, UrlImageField } from "@/components/Admin/shared/fields";
import { EditorSection, EditorShell, useEditorDoc } from "@/components/Admin/shared/editor";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";
import { slugify } from "@/components/Admin/shared/NewPageForm";

const SECTIONS = [
	{ id: "post", label: "Post" },
	{ id: "content", label: "Content" },
	{ id: "seo", label: "SEO" },
];

const EMPTY = {
	title: "",
	slug: "",
	description: "",
	imageUrl: "",
	content: "",
	author: "Rashid Hassan",
	date: "",
	metaTitle: "",
	metaDescription: "",
	keywords: [],
	ldSchema: "",
};

const s = (v) => (v === undefined || v === null ? "" : String(v));

function toEditor(blog) {
	return {
		title: s(blog.title),
		slug: s(blog.slug),
		description: s(blog.description),
		imageUrl: s(blog.imageUrl),
		content: s(blog.content),
		author: s(blog.author),
		date: blog.date ? dayjs(blog.date).format("YYYY-MM-DD") : "",
		metaTitle: s(blog.metaTitle),
		metaDescription: s(blog.metaDescription),
		keywords: (blog.keywords || []).map((k) => k.trim()).filter(Boolean),
		ldSchema: s(blog.ldSchema),
	};
}

// only the fields that changed since the last save
const changedFields = (doc, savedDoc) =>
	Object.fromEntries(Object.entries(doc).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(savedDoc?.[key])));

// TinyMCE tidies the HTML when it loads; only pass on changes the user made, so opening a post doesn't mark it unsaved
function BlogContentField({ value, onChange }) {
	return (
		<Editor
			apiKey="vl6cvkywcal47cs5tvdbmc99wsm8wi07hm29ud61930howap"
			value={value}
			init={{
				height: 600,
				plugins:
					"preview importcss searchreplace autolink autosave save directionality code visualblocks visualchars fullscreen image link media codesample table charmap pagebreak nonbreaking anchor insertdatetime advlist lists wordcount help charmap quickbars emoticons accordion",
				menubar: "file edit view insert format tools table help",
				toolbar:
					"undo redo | blocks fontsize | bold italic underline strikethrough | align numlist bullist | link image | table media | outdent indent | forecolor backcolor removeformat | accordion | code fullscreen preview",
			}}
			onEditorChange={(content, editor) => {
				if (editor?.isDirty?.()) onChange(content);
			}}
		/>
	);
}

export default function BlogEditor({ id }) {
	const router = useRouter();
	const { doc, set, load, dirty } = useEditorDoc(id ? null : EMPTY);
	const [loading, setLoading] = useState(!!id);
	const [saving, setSaving] = useState(false);
	const [loadError, setLoadError] = useState("");
	const [slugTouched, setSlugTouched] = useState(!!id);
	const savedDoc = useRef(id ? null : EMPTY);

	const loadBlog = useCallback(
		(blog) => {
			const value = toEditor(blog);
			savedDoc.current = value;
			load(value);
		},
		[load]
	);

	useEffect(() => {
		if (!id) return;
		setLoading(true);
		axios
			.get(`/api/admin/blogs/${id}`)
			.then(({ data }) => loadBlog(data))
			.catch((error) => setLoadError(error?.response?.data?.message || "Failed to load the blog"))
			.finally(() => setLoading(false));
	}, [id, loadBlog]);

	if (loadError) return <Alert type="error" showIcon message={loadError} />;
	if (loading || !doc) return <AdminSkeleton variant="editor" />;

	const savedSlug = savedDoc.current?.slug;
	const slugChanged = !!id && doc.slug !== savedSlug;

	const save = async () => {
		setSaving(true);
		try {
			if (id) {
				const { data } = await axios.put(`/api/admin/blogs/${id}`, changedFields(doc, savedDoc.current));
				loadBlog(data.blog);
				message.success("Blog saved and published.");
			} else {
				const { data } = await axios.post("/api/admin/blogs", doc);
				load(doc); // clears the unsaved flag before leaving
				message.success("Blog published.");
				router.replace(`/admin/view-blogs/edit/${data.blog._id}`);
			}
		} catch (error) {
			message.error(error?.response?.data?.message || "Failed to save the blog", 6);
		} finally {
			setSaving(false);
		}
	};

	const setTitle = (value) => {
		set(["title"], value);
		if (!slugTouched) set(["slug"], slugify(value));
	};

	return (
		<EditorShell
			title={doc.title || (id ? "Untitled blog" : "New blog post")}
			subtitle={id ? `/blog/${savedSlug}` : "Not published yet"}
			viewHref={id ? `/blog/${savedSlug}` : undefined}
			saving={saving}
			dirty={dirty}
			onSave={save}
			saveLabel={id ? "Save changes" : "Publish"}
			sections={SECTIONS}
		>
			<EditorSection id="post" title="Post">
				<div className="grid grid-cols-1 gap-x-8 lg:grid-cols-[1fr_360px]">
					<div className="flex flex-col gap-1">
						<Label>Title</Label>
						<Input size="large" value={doc.title} placeholder="How to file a self assessment tax return" onChange={(e) => setTitle(e.target.value)} />

						<Label hint={id ? "" : "created from the title"}>URL</Label>
						<Input
							addonBefore="affotax.com/blog/"
							value={doc.slug}
							onChange={(e) => {
								setSlugTouched(true);
								set(["slug"], slugify(e.target.value));
							}}
						/>
						{slugChanged && (
							<Alert
								className="!mt-1"
								type="warning"
								showIcon
								message={`The old address /blog/${savedSlug} will stop working. Links to it from other sites and Google will break.`}
							/>
						)}

						<Label hint="shown under the title and on the blog list">Summary</Label>
						<TextArea autoSize={{ minRows: 2 }} value={doc.description} onChange={(e) => set(["description"], e.target.value)} />

						<div className="grid grid-cols-2 gap-3">
							<div>
								<Label>Author</Label>
								<Input value={doc.author} onChange={(e) => set(["author"], e.target.value)} />
							</div>
							<div>
								<Label hint="today if empty">Date</Label>
								<DatePicker
									className="w-full"
									format="D MMM YYYY"
									value={doc.date ? dayjs(doc.date) : null}
									disabledDate={(d) => d && d.isAfter(dayjs(), "day")}
									onChange={(d) => set(["date"], d ? d.format("YYYY-MM-DD") : "")}
								/>
							</div>
						</div>
					</div>

					<UrlImageField label="Cover image" value={doc.imageUrl} previewClass="h-40" onChange={(v) => set(["imageUrl"], v)} />
				</div>
			</EditorSection>

			<EditorSection id="content" title="Content">
				<BlogContentField value={doc.content} onChange={(v) => set(["content"], v)} />
			</EditorSection>

			<EditorSection id="seo" title="SEO">
				<div className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
					<div className="flex flex-col gap-1">
						<Label hint={`${doc.metaTitle.length} characters, aim for 50-60${id ? "" : "; defaults to the title"}`}>Meta title</Label>
						<Input value={doc.metaTitle} onChange={(e) => set(["metaTitle"], e.target.value)} />
						<Label hint={`${doc.metaDescription.length} characters, aim for 140-160`}>Meta description</Label>
						<TextArea rows={3} value={doc.metaDescription} onChange={(e) => set(["metaDescription"], e.target.value)} />
						<Label>Keywords</Label>
						<KeywordsInput value={doc.keywords} onChange={(v) => set(["keywords"], v)} />
					</div>
					<div className="flex flex-col gap-1">
						<Label hint="optional JSON-LD, e.g. an FAQPage; JSON only, no <script> tags">Structured data</Label>
						<TextArea
							rows={9}
							className="font-mono !text-xs"
							value={doc.ldSchema}
							placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "FAQPage",\n  ...\n}'}
							onChange={(e) => set(["ldSchema"], e.target.value)}
						/>
					</div>
				</div>
			</EditorSection>
		</EditorShell>
	);
}
