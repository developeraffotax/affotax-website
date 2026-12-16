"use client";

import { CustomEditor } from "@/lib/Editor";

// Quill rewrites the HTML it is given when it loads; only pass on edits made by the user,
// so opening a page doesn't count as an unsaved change.
// The admin-rich wrapper keeps the toolbar and text area inside the parent (see globals.css).
export default function RichTextField({ value, onChange }) {
	return (
		<div className="admin-rich min-w-0 max-w-full">
			<CustomEditor
				value={value || ""}
				setValue={(html, _delta, source) => {
					if (source === "user") onChange(html);
				}}
			/>
		</div>
	);
}
