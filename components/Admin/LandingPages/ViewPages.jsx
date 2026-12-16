"use client";

import PagesTable from "@/components/Admin/shared/PagesTable";
import axios from "axios";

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
				const { data } = await axios.delete(`/api/admin/landing-pages/${slug}`);
				return data?.success;
			}}
		/>
	);
}
