"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Input, Select, Upload, message } from "antd";
import TextArea from "antd/es/input/TextArea";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { UploadImage } from "@/actions/blog";

export const Label = ({ children, hint }) => (
	<label className="mt-2 block text-sm font-medium text-slate-700">
		{children}
		{hint && <span className="ml-2 text-xs font-normal text-slate-400">{hint}</span>}
	</label>
);

const HTML_HINT = "HTML allowed, e.g. <br />";

export const HtmlInput = ({ label, value, onChange, rows = 1, placeholder }) => (
	<div>
		<Label hint={HTML_HINT}>{label}</Label>
		{rows > 1 ? (
			<TextArea rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
		) : (
			<Input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
		)}
	</div>
);

// Reads the uploaded file's intrinsic size so next/image renders it like the original pages.
function readImageSize(file) {
	return new Promise((resolve) => {
		const url = URL.createObjectURL(file);
		const img = new window.Image();
		img.onload = () => {
			resolve({ width: img.naturalWidth, height: img.naturalHeight });
			URL.revokeObjectURL(url);
		};
		img.onerror = () => {
			resolve({ width: 0, height: 0 });
			URL.revokeObjectURL(url);
		};
		img.src = url;
	});
}

export function ImageField({ label, image = {}, onChange, previewClass = "h-20", showAlt = true }) {
	const [uploading, setUploading] = useState(false);

	const customRequest = async ({ file, onSuccess, onError }) => {
		setUploading(true);
		try {
			const size = await readImageSize(file);
			const form = new FormData();
			form.append("imgFile", file);
			const res = await UploadImage(form);
			if (res?.status === "error" || !res?.url) throw new Error("Upload failed");

			onChange({ ...image, url: res.url, ...size });
			onSuccess();
			message.success(`${file.name} uploaded`);
		} catch (error) {
			onError(error);
			message.error(`${file.name} upload failed`);
		} finally {
			setUploading(false);
		}
	};

	return (
		<div className="flex flex-col gap-1">
			<Label>{label}</Label>
			<div className="flex items-start gap-3">
				<div className={`flex ${previewClass} aspect-square min-w-20 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-white`}>
					{image.url ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img src={image.url} alt={image.alt || ""} className="h-full w-full object-contain" />
					) : (
						<span className="text-xs text-slate-400">No image</span>
					)}
				</div>
				<div className="flex flex-1 flex-col gap-2">
					<Upload accept="image/*" showUploadList={false} customRequest={customRequest}>
						<Button icon={<UploadOutlined />} loading={uploading}>
							{image.url ? "Replace image" : "Upload image"}
						</Button>
					</Upload>
					<Input
						size="small"
						placeholder="Image URL"
						value={image.url}
						onChange={(e) => onChange({ ...image, url: e.target.value, width: 0, height: 0 })}
					/>
					{showAlt && (
						<Input
							size="small"
							placeholder="Alt text"
							value={image.alt}
							onChange={(e) => onChange({ ...image, alt: e.target.value })}
						/>
					)}
				</div>
			</div>
		</div>
	);
}

// For models that store an image as a plain URL string (landing and who-we-help pages)
export const UrlImageField = ({ label, value, onChange, previewClass }) => (
	<ImageField label={label} image={{ url: value || "" }} onChange={(img) => onChange(img.url)} previewClass={previewClass} showAlt={false} />
);

/* ---------------------------- list helpers ---------------------------- */

const move = (arr, from, to) => {
	const copy = [...arr];
	const [el] = copy.splice(from, 1);
	copy.splice(to, 0, el);
	return copy;
};

function ListControls({ index, length, onMove, onRemove }) {
	return (
		<div className="flex gap-1">
			<Button size="small" icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => onMove(index, index - 1)} />
			<Button size="small" icon={<ArrowDownOutlined />} disabled={index === length - 1} onClick={() => onMove(index, index + 1)} />
			<Button size="small" danger icon={<DeleteOutlined />} onClick={() => onRemove(index)} />
		</div>
	);
}

// Generic editable list: renderItem(item, setItem) draws the fields for one entry.
export function ListEditor({ items = [], onChange, newItem, addLabel, renderItem, itemTitle, gridClass = "grid grid-cols-1 gap-4 lg:grid-cols-2" }) {
	const setItem = (i, value) => onChange(items.map((el, idx) => (idx === i ? value : el)));

	return (
		<div className="flex flex-col gap-3">
			<div className={gridClass}>
				{items.map((item, i) => (
					<div key={item._id || i} className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4">
						<div className="flex items-center justify-between">
							<span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
								{itemTitle} {i + 1}
							</span>
							<ListControls
								index={i}
								length={items.length}
								onMove={(from, to) => onChange(move(items, from, to))}
								onRemove={(idx) => onChange(items.filter((_, j) => j !== idx))}
							/>
						</div>
						{renderItem(item, (value) => setItem(i, value))}
					</div>
				))}
			</div>
			<div>
				<Button icon={<PlusOutlined />} onClick={() => onChange([...items, newItem()])}>
					{addLabel}
				</Button>
			</div>
		</div>
	);
}

// Editable list of single-line strings (e.g. "what's included"). Enter adds a new line below.
export function StringListEditor({ items = [], onChange, placeholder, addLabel = "Add line" }) {
	const refs = useRef([]);
	const [focusIndex, setFocusIndex] = useState(null);

	useEffect(() => {
		if (focusIndex === null) return;
		refs.current[focusIndex]?.focus();
		setFocusIndex(null);
	}, [focusIndex]);

	const update = (i, value) => onChange(items.map((el, idx) => (idx === i ? value : el)));
	const insertAfter = (i) => {
		onChange([...items.slice(0, i + 1), "", ...items.slice(i + 1)]);
		setFocusIndex(i + 1);
	};

	return (
		<div className="flex flex-col gap-1.5">
			{items.map((item, i) => (
				<div key={i} className="flex items-center gap-1">
					<Input
						ref={(el) => (refs.current[i] = el)}
						value={item}
						placeholder={placeholder}
						onChange={(e) => update(i, e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								insertAfter(i);
							}
						}}
					/>
					<Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))} />
					<Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))} />
					<Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => onChange(items.filter((_, j) => j !== i))} />
				</div>
			))}
			<div>
				<Button size="small" type="dashed" icon={<PlusOutlined />} onClick={() => insertAfter(items.length - 1)}>
					{addLabel}
				</Button>
			</div>
		</div>
	);
}

export const KeywordsInput = ({ value, onChange }) => (
	<Select mode="tags" style={{ width: "100%" }} placeholder="Keywords" value={value} onChange={onChange} />
);
