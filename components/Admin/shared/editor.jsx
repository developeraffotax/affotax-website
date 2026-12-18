"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, Switch, Tag } from "antd";
import { EyeOutlined, SaveOutlined } from "@ant-design/icons";

/**
 * Holds one document being edited and tracks unsaved changes.
 *   const { doc, set, load, dirty } = useEditorDoc(emptyDoc);
 *   set(["HeroSection", "heading"], "New heading");
 */
export function useEditorDoc(initial) {
	const [doc, setDoc] = useState(initial);
	const [saved, setSaved] = useState(() => JSON.stringify(initial));

	const set = useCallback(
		(path, value) =>
			setDoc((prev) => {
				const next = structuredClone(prev);
				let obj = next;
				path.slice(0, -1).forEach((key) => {
					if (obj[key] === null || obj[key] === undefined) obj[key] = {};
					obj = obj[key];
				});
				obj[path[path.length - 1]] = value;
				return next;
			}),
		[],
	);

	// replace the whole document and treat it as saved (after loading or saving)
	const load = useCallback((value) => {
		setDoc(value);
		setSaved(JSON.stringify(value));
	}, []);

	const dirty = JSON.stringify(doc) !== saved;

	// warn before leaving the page with unsaved edits
	useEffect(() => {
		if (!dirty) return;
		const handler = (e) => {
			e.preventDefault();
			e.returnValue = "";
		};
		window.addEventListener("beforeunload", handler);
		return () => window.removeEventListener("beforeunload", handler);
	}, [dirty]);

	return { doc, set, load, dirty };
}

/** Sticky header with title, unsaved badge, section jump links, view and save buttons. Ctrl/Cmd+S saves. */
export function EditorShell({ title, subtitle, viewHref, saving, dirty, onSave, saveLabel = "Save changes", sections = [], children }) {
	const saveRef = useRef(onSave);
	saveRef.current = onSave;

	useEffect(() => {
		const handler = (e) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
				e.preventDefault();
				saveRef.current?.();
			}
		};
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, []);

	return (
		<div className="flex flex-col gap-5">
			<div className="sticky top-16 z-20 -mx-2 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="min-w-0">
						<h1 className="m-0 truncate font-poppins text-lg font-semibold text-slate-800">{title}</h1>
						{subtitle && <p className="m-0 truncate text-xs text-slate-400">{subtitle}</p>}
					</div>
					<div className="flex items-center gap-2">
						{dirty ? <Tag color="orange">Unsaved changes</Tag> : <Tag>All changes saved</Tag>}
						{viewHref && (
							<Link href={viewHref} target="_blank">
								<Button icon={<EyeOutlined />}>View live</Button>
							</Link>
						)}
						<Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={onSave}>
							{saveLabel}
						</Button>
					</div>
				</div>
				{sections.length > 0 && (
					<nav className="flex flex-wrap gap-1">
						{sections.map((s) => (
							<a key={s.id} href={`#${s.id}`} className="rounded-md px-2 py-0.5 text-xs font-medium text-slate-500 transition hover:bg-orange-50 hover:text-[#d9531a]">
								{s.label}
							</a>
						))}
					</nav>
				)}
			</div>

			{children}

			<div className="flex justify-end">
				<Button type="primary" size="large" icon={<SaveOutlined />} loading={saving} onClick={onSave}>
					{saveLabel}
				</Button>
			</div>
		</div>
	);
}

/**
 * One card per page section. Pass `enabled` + `onToggle` to show an on/off switch;
 * `extra` is shown at the right of the card header (e.g. move / remove buttons).
 */
export function EditorSection({ id, title, description, enabled, onToggle, extra, children }) {
	const hasToggle = typeof onToggle === "function";
	const off = hasToggle && !enabled;

	return (
		<section id={id} className="scroll-mt-40 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(27,39,66,0.04)]">
			<div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
				<div>
					<h2 className="m-0 font-poppins text-base font-semibold text-slate-800">{title}</h2>
					{description && <p className="m-0 mt-0.5 text-xs text-slate-400">{description}</p>}
				</div>
				{extra}
				{hasToggle && (
					<span className="flex items-center gap-2 text-xs text-slate-500">
						{enabled ? "Shown on page" : "Hidden"}
						<Switch checked={enabled} onChange={onToggle} />
					</span>
				)}
			</div>
			{off ? <p className="m-0 text-sm text-slate-400">This section is hidden. Turn it on to edit it.</p> : children}
		</section>
	);
}
