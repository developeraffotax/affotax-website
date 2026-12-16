"use client";

import PagesTable from "@/components/Admin/shared/PagesTable";
import { deleteNewPage } from "@/actions/landingpage";

export default function ViewPages() {
	return (
		<PagesTable
			listUrl="/api/landing-pages/get-all-pages"
			publicHref={(slug) => `/services/${slug}`}
			editHref={(slug) => `/admin/landing-page/edit?slug=${slug}`}
			createHref="/admin/landing-page/edit"
			createLabel="Create landing page"
			emptyText="No landing pages yet"
			onDelete={async (slug) => {
				const formData = new FormData();
				formData.append("slug", slug);
				const res = await deleteNewPage(formData);
				return res?.success;
			}}
		/>
	);
}
