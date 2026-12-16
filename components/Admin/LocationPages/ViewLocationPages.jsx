"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { Button, Input, Modal, Space, Table, Tag, message } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { AiOutlineEye } from "react-icons/ai";
import { BiEdit } from "react-icons/bi";
import { RiDeleteBin6Line } from "react-icons/ri";
import { CgDanger } from "react-icons/cg";

export default function ViewLocationPages() {
	const [data, setData] = useState([]);
	const [isLoading, setIsLoading] = useState(false);
	const [search, setSearch] = useState("");
	const [toDelete, setToDelete] = useState(null);

	const getPages = async () => {
		setIsLoading(true);
		try {
			const res = await axios.get("/api/location-pages");
			setData(res.data);
		} catch (error) {
			message.error(error?.response?.data?.message || "Error occured while fetching data!");
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		getPages();
	}, []);

	const deletePage = async () => {
		const slug = toDelete;
		setToDelete(null);
		setIsLoading(true);
		try {
			await axios.delete(`/api/location-pages/${slug}`);
			setData((prev) => prev.filter((el) => el.slug !== slug));
			message.success("The page has been deleted successfully!");
		} catch (error) {
			message.error(error?.response?.data?.message || "Error occured while deleting the page!");
		} finally {
			setIsLoading(false);
		}
	};

	const columns = [
		{
			title: "Sr.",
			width: "6%",
			key: "serial-number",
			render: (text, record, index) => (
				<strong className="flex h-full w-full items-center justify-center rounded-xl bg-orange-100 p-2 font-poppins font-semibold text-orange-800">
					{index + 1}
				</strong>
			),
		},
		{
			title: "Name",
			dataIndex: "name",
			key: "name",
			render: (text, record) => (
				<div>
					<p className="font-poppins font-medium">{text || record.slug}</p>
					<p className="text-xs text-slate-400">{record.metaTitle}</p>
				</div>
			),
		},
		{
			title: "Slug",
			dataIndex: "slug",
			key: "slug",
			render: (text) => <p className="rounded-md bg-orange-100 px-2 py-1 font-poppins text-orange-800">/location/{text}</p>,
		},
		{
			title: "Status",
			key: "status",
			render: (_, record) => (record.disabled ? <Tag>Disabled</Tag> : <Tag color="green">Published</Tag>),
		},
		{
			title: "Updated",
			dataIndex: "updatedAt",
			key: "updatedAt",
			render: (v) => (v ? new Date(v).toLocaleDateString("en-GB") : "-"),
		},
		{
			title: "Action",
			key: "action",
			render: (_, record) => (
				<Space size="middle">
					<Link href={`/location/${record.slug}`} target="_blank">
						<AiOutlineEye className="scale-150 text-sky-500 transition-all hover:scale-[1.7] active:scale-125" />
					</Link>
					<Link href={`/admin/location-pages/edit?slug=${record.slug}`}>
						<BiEdit className="scale-150 text-green-500 transition-all hover:scale-[1.7] active:scale-125" />
					</Link>
					<button onClick={() => setToDelete(record.slug)}>
						<RiDeleteBin6Line className="scale-150 text-red-500 transition-all hover:scale-[1.7] active:scale-125" />
					</button>
				</Space>
			),
		},
	];

	const q = search.trim().toLowerCase();
	const filtered = q
		? data.filter((el) => [el.name, el.slug, el.metaTitle].some((v) => v?.toLowerCase().includes(q)))
		: data;

	return (
		<>
			<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
				<Input.Search allowClear placeholder="Search location pages" className="max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} />
				<Link href="/admin/location-pages/create">
					<Button type="primary" icon={<PlusOutlined />}>
						Create Location Page
					</Button>
				</Link>
			</div>

			<Table rowKey="slug" columns={columns} dataSource={filtered} size="large" loading={isLoading} pagination={{ pageSize: 20 }} />

			<Modal open={!!toDelete} title="Are you sure?" onOk={deletePage} okType="danger" okText="Delete" onCancel={() => setToDelete(null)}>
				<p className="text-md">
					Are you sure you want to delete <strong>/location/{toDelete}</strong>? <br />
					<span className="flex items-center justify-start gap-1 text-sm text-red-500">
						<CgDanger className="scale-125" /> Caution! This action is not reversible! To hide a page instead, turn off &quot;Published&quot; in the editor.
					</span>
				</p>
			</Modal>
		</>
	);
}
