"use client";

import axios from "axios";
import PagesTable from "@/components/Admin/shared/PagesTable";

export default function ViewBlogs() {
	return (
		<PagesTable
			listUrl="/api/admin/blogs"
			rowKey="_id"
			publicHref={(slug) => `/blog/${slug}`}
			editHref={(id) => `/admin/view-blogs/edit/${id}`}
			createHref="/admin/create-blog"
			createLabel="Write a blog post"
			emptyText="No blog posts yet"
			dateField="date"
			dateLabel="Date"
			showStatus={false}
			onDelete={async (id) => {
				const { data } = await axios.delete(`/api/admin/blogs/${id}`);
				return data?.success;
			}}
		/>
	);
}
