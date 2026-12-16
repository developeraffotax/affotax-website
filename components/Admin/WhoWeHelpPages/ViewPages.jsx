"use client";

import PagesTable from "@/components/Admin/shared/PagesTable";
import { deleteNewPage } from "@/actions/whoWeHelpPage";

export default function ViewPages() {
	return (
		<PagesTable
			listUrl="/api/get-all-pages"
			publicHref={(slug) => `/${slug}`}
			editHref={(slug) => `/admin/who-we-help/edit?slug=${slug}`}
			createHref="/admin/who-we-help/edit"
			createLabel="Create who-we-help page"
			emptyText="No who-we-help pages yet"
			onDelete={async (slug) => {
				const formData = new FormData();
				formData.append("slug", slug);
				const res = await deleteNewPage(formData);
				return res?.success;
			}}
		/>
	);
}
