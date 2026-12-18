"use client";

import PagesTable from "@/components/Admin/shared/PagesTable";
import axios from "axios";

export default function ViewPages() {
	return (
		<PagesTable
			listUrl="/api/admin/who-we-help-pages"
			publicHref={(slug) => `/${slug}`}
			editHref={(slug) => `/admin/who-we-help/edit?slug=${slug}`}
			createHref="/admin/who-we-help/edit"
			createLabel="Create who-we-help page"
			emptyText="No who-we-help pages yet"
			onDelete={async (slug) => {
				const { data } = await axios.delete(`/api/admin/who-we-help-pages/${slug}`);
				return data?.success;
			}}
		/>
	);
}
