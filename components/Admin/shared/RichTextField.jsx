"use client";

import { CustomEditor } from "@/lib/Editor";

// Quill rewrites the HTML it is given when it loads; only pass on edits made by the user,
// so opening a page doesn't count as an unsaved change.
export default function RichTextField({ value, onChange }) {
	return (
		<CustomEditor
			value={value || ""}
			setValue={(html, _delta, source) => {
				if (source === "user") onChange(html);
			}}
		/>
	);
}
