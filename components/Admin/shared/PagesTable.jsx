"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { Button, Input, Modal, Space, Table, Tag, Tooltip, message } from "antd";
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined } from "@ant-design/icons";

/**
 * List of CMS pages with search, status and view / edit / delete actions.
 *   listUrl: GET endpoint returning [{ slug, title, metaTitle, disabled, updatedAt }]
 *   publicHref(slug), editHref(slug): links
 *   onDelete(slug): resolves truthy when deleted, or throws (an error's response message is shown)
 *   extraColumns: antd columns shown after the page column
 *   dateField / dateLabel: which date to show (default updatedAt / "Updated")
 *   rowKey: the field passed to editHref / onDelete (default slug); publicHref always gets the slug
 *   showStatus: show the Published / Hidden column (default true)
 */
export default function PagesTable({
	listUrl,
	publicHref,
	editHref,
	createHref,
	createLabel,
	onDelete,
	emptyText,
	extraColumns = [],
	dateField = "updatedAt",
	dateLabel = "Updated",
	rowKey = "slug",
	showStatus = true,
}) {
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(false);
	const [search, setSearch] = useState("");
	const [toDelete, setToDelete] = useState(null);

	useEffect(() => {
		setLoading(true);
		axios
			.get(listUrl)
			.then((res) => setData(res.data || []))
			.catch(() => message.error("Error occured while fetching pages!"))
			.finally(() => setLoading(false));
	}, [listUrl]);

	const confirmDelete = async () => {
		const key = toDelete[rowKey];
		setToDelete(null);
		setLoading(true);
		try {
			const ok = await onDelete(key);
			if (!ok) throw new Error();
			setData((prev) => prev.filter((p) => p[rowKey] !== key));
			message.success("Page deleted");
		} catch (error) {
			message.error(error?.response?.data?.message || "Error occured while deleting the page!", 6);
		} finally {
			setLoading(false);
		}
	};

	const q = search.trim().toLowerCase();
	const rows = q ? data.filter((p) => [p.title, p.slug, p.metaTitle].some((v) => v?.toLowerCase().includes(q))) : data;

	const columns = [
		{
			title: "Page",
			key: "title",
			render: (_, p) => (
				<Link href={editHref(p[rowKey])} className="group block">
					<p className="m-0 font-poppins font-medium text-slate-800 group-hover:text-[#d9531a]">{p.title || p.slug}</p>
					<p className="m-0 text-xs text-slate-400">{publicHref(p.slug)}</p>
				</Link>
			),
			sorter: (a, b) => (a.title || "").localeCompare(b.title || ""),
		},
		...extraColumns,
		showStatus && {
			title: "Status",
			key: "status",
			width: 120,
			render: (_, p) => (p.disabled ? <Tag>Hidden</Tag> : <Tag color="green">Published</Tag>),
		},
		{
			title: dateLabel,
			dataIndex: dateField,
			key: dateField,
			width: 130,
			render: (v) => (v ? new Date(v).toLocaleDateString("en-GB") : "-"),
			sorter: (a, b) => new Date(a[dateField] || 0) - new Date(b[dateField] || 0),
		},
		{
			title: "",
			key: "actions",
			width: 220,
			render: (_, p) => (
				<Space>
					<Link href={editHref(p[rowKey])}>
						<Button type="primary" ghost size="small" icon={<EditOutlined />}>
							Edit
						</Button>
					</Link>
					<Tooltip title="View live page">
						<Link href={publicHref(p.slug)} target="_blank">
							<Button size="small" icon={<EyeOutlined />} />
						</Link>
					</Tooltip>
					<Tooltip title="Delete">
						<Button size="small" danger icon={<DeleteOutlined />} onClick={() => setToDelete(p)} />
					</Tooltip>
				</Space>
			),
		},
	];

	return (
		<>
			<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
				<Input.Search allowClear placeholder="Search pages" className="max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} />
				<Link href={createHref}>
					<Button type="primary" icon={<PlusOutlined />}>
						{createLabel}
					</Button>
				</Link>
			</div>

			<Table rowKey={rowKey} columns={columns.filter(Boolean)} dataSource={rows} loading={loading} pagination={{ pageSize: 20, hideOnSinglePage: true }} locale={{ emptyText }} />

			<Modal open={!!toDelete} title="Delete this page?" onOk={confirmDelete} okType="danger" okText="Delete" onCancel={() => setToDelete(null)}>
				<p>
					<strong>{toDelete && publicHref(toDelete.slug)}</strong> will be removed from the site. This can&apos;t be undone.
					{showStatus && " To take a page offline temporarily, open it and set its status to Hidden instead."}
				</p>
			</Modal>
		</>
	);
}
