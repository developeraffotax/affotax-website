"use client";

import axios from "axios";
import { Tag } from "antd";
import PagesTable from "@/components/Admin/shared/PagesTable";

const isLandingPrices = (slug) => slug?.startsWith("landing-");

export default function ViewServicePages() {
	return (
		<PagesTable
			listUrl="/api/admin/service-pages"
			publicHref={(slug) => (isLandingPrices(slug) ? `/services/${slug.replace(/^landing-/, "")}` : `/${slug}`)}
			editHref={(slug) => `/admin/service-page/create?page=${slug}`}
			createHref="/admin/service-page/create"
			createLabel="Create service page"
			emptyText="No service pages yet"
			dateField="createdAt"
			dateLabel="Created"
			extraColumns={[
				{
					title: "Type",
					key: "type",
					width: 150,
					filters: [
						{ text: "Service page", value: "service" },
						{ text: "Landing prices", value: "pricing_only" },
					],
					onFilter: (value, p) => p.pageType === value,
					render: (_, p) =>
						p.pageType === "pricing_only" ? <Tag color="purple">Landing prices</Tag> : <Tag color="blue">Service page</Tag>,
				},
				{
					title: "Packages",
					dataIndex: "packages",
					key: "packages",
					width: 100,
					align: "center",
				},
			]}
			onDelete={async (slug) => {
				const { data } = await axios.delete(`/api/admin/service-pages/${slug}`);
				return data?.success;
			}}
		/>
	);
}
