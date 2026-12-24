"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import dayjs from "dayjs";
import { Button, DatePicker, Input, InputNumber, Modal, Segmented, Select, Space, Switch, Table, Tag, Tooltip, message } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { discountCodeStatus, discountLabel } from "@/lib/discount";
import { Label } from "@/components/Admin/shared/fields";

const API = "/api/admin/discount-codes";

const EMPTY = { code: "", type: "percent", value: null, endsOn: "", appliesTo: "all", pages: [], enabled: true, note: "" };

const STATUS_TAG = {
	active: <Tag color="green">Active</Tag>,
	ended: <Tag color="red">Ended</Tag>,
	off: <Tag>Off</Tag>,
};

// DB value -> form state
const toForm = (code) => ({
	_id: code._id,
	code: code.code || "",
	type: code.type === "fixed" ? "fixed" : "percent",
	value: code.value ?? null,
	endsOn: code.endsOn || "",
	appliesTo: code.appliesTo === "pages" ? "pages" : "all",
	pages: (code.pages || []).map(String),
	enabled: code.enabled !== false,
	note: code.note || "",
});

/**
 * Admin screen for the discount codes customers type into the cart (lib/Model/DiscountCode.js).
 * These need no discount bar. The API checks what is saved with cleanDiscountCode (lib/discount.js).
 */
export default function DiscountCodes() {
	const [codes, setCodes] = useState([]);
	const [pageOptions, setPageOptions] = useState([]);
	const [loading, setLoading] = useState(true);
	const [form, setForm] = useState(null); // the code being created or edited
	const [saving, setSaving] = useState(false);
	const [toDelete, setToDelete] = useState(null);

	const router = useRouter();
	const searchParams = useSearchParams();

	const load = useCallback(async () => {
		setLoading(true);
		try {
			const { data } = await axios.get(API);
			setCodes(data.codes || []);
			setPageOptions(data.pages || []);
		} catch (error) {
			message.error(error?.response?.data?.message || "Error occured while fetching discount codes!");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	// "New > Discount code" in the header opens this screen with ?new=1
	useEffect(() => {
		if (!searchParams.get("new")) return;
		setForm({ ...EMPTY });
		router.replace("/admin/discount-codes");
	}, [searchParams, router]);

	const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

	const save = async () => {
		const { _id, ...body } = form;
		setSaving(true);
		try {
			if (_id) await axios.put(`${API}/${_id}`, body);
			else await axios.post(API, body);
			message.success(_id ? `Discount code ${body.code} saved` : `Discount code ${body.code} created`);
			setForm(null);
			load();
		} catch (error) {
			message.error(error?.response?.data?.message || "Error occured while saving the discount code!", 6);
		} finally {
			setSaving(false);
		}
	};

	const confirmDelete = async () => {
		const code = toDelete;
		setToDelete(null);
		setLoading(true);
		try {
			await axios.delete(`${API}/${code._id}`);
			setCodes((prev) => prev.filter((el) => el._id !== code._id));
			message.success(`Discount code ${code.code} deleted`);
		} catch (error) {
			message.error(error?.response?.data?.message || "Error occured while deleting the discount code!", 6);
		} finally {
			setLoading(false);
		}
	};

	const pageNames = new Map(pageOptions.map((page) => [page.value, page.label]));

	const columns = [
		{
			title: "Code",
			key: "code",
			render: (_, code) => (
				<div>
					<span className="rounded-md bg-[#1b2742] px-2 py-1 font-poppins text-sm font-semibold tracking-wider text-white">{code.code}</span>
					{code.note && <p className="m-0 mt-1.5 text-xs text-slate-400">{code.note}</p>}
				</div>
			),
			sorter: (a, b) => a.code.localeCompare(b.code),
		},
		{
			title: "Discount",
			key: "discount",
			width: 170,
			render: (_, code) => (code.type === "fixed" ? `${discountLabel(code)} the order` : discountLabel(code)),
		},
		{
			title: "Works on",
			key: "appliesTo",
			render: (_, code) => {
				if (code.appliesTo !== "pages") return "Every package";
				const names = (code.pages || []).map((id) => pageNames.get(String(id))).filter(Boolean);
				if (names.length === 0) return <Tag color="red">No pages left</Tag>;
				return (
					<Tooltip title={names.length > 1 ? names.join(", ") : null}>
						<span>
							{names[0]}
							{names.length > 1 && <span className="text-slate-400"> +{names.length - 1} more</span>}
						</span>
					</Tooltip>
				);
			},
		},
		{
			title: "Ends on",
			key: "endsOn",
			width: 130,
			render: (_, code) => (code.endsOn ? dayjs(code.endsOn, "YYYY-MM-DD").format("D MMM YYYY") : <span className="text-slate-400">No end date</span>),
		},
		{
			title: "Status",
			key: "status",
			width: 100,
			render: (_, code) => STATUS_TAG[discountCodeStatus(code)],
		},
		{
			title: "Used",
			key: "orders",
			width: 110,
			render: (_, code) => (code.orders ? `${code.orders} ${code.orders === 1 ? "order" : "orders"}` : <span className="text-slate-400">Not yet</span>),
			sorter: (a, b) => (a.orders || 0) - (b.orders || 0),
		},
		{
			title: "",
			key: "actions",
			width: 140,
			render: (_, code) => (
				<Space>
					<Button type="primary" ghost size="small" icon={<EditOutlined />} onClick={() => setForm(toForm(code))}>
						Edit
					</Button>
					<Tooltip title="Delete">
						<Button size="small" danger icon={<DeleteOutlined />} onClick={() => setToDelete(code)} />
					</Tooltip>
				</Space>
			),
		},
	];

	const percent = form?.type !== "fixed";

	return (
		<>
			<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
				<p className="m-0 max-w-2xl text-sm text-slate-500">
					Codes that customers type into the discount box in the cart. They work on their own: no discount bar is needed.
				</p>
				<Button type="primary" icon={<PlusOutlined />} onClick={() => setForm({ ...EMPTY })}>
					New discount code
				</Button>
			</div>

			<Table
				rowKey="_id"
				columns={columns}
				dataSource={codes}
				loading={loading}
				pagination={{ pageSize: 20, hideOnSinglePage: true }}
				locale={{ emptyText: "No discount codes yet. Create one and customers can use it in the cart straight away." }}
			/>

			<p className="m-0 mt-3 text-xs text-slate-500">
				A page&apos;s discount bar has its own code, set in that page&apos;s editor. If a bar and a code here share a name, the bar&apos;s discount is
				used for that page&apos;s packages and this code for the others it works on.
			</p>

			<Modal
				open={!!form}
				title={form?._id ? "Edit discount code" : "New discount code"}
				okText={form?._id ? "Save changes" : "Create code"}
				onOk={save}
				confirmLoading={saving}
				onCancel={() => setForm(null)}
				maskClosable={false}
				destroyOnClose
				width={560}
			>
				{form && (
					<div className="flex flex-col gap-1">
						<Label hint="letters and numbers, no spaces">Discount code</Label>
						<Input
							className="!w-56 font-semibold tracking-wider"
							value={form.code}
							maxLength={30}
							placeholder="WELCOME10"
							autoFocus
							onChange={(e) => update("code", e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
						/>

						<Label hint={percent ? "taken off every package the code works on" : "pounds taken off the order, once"}>Discount</Label>
						<div className="flex items-center gap-2">
							<Segmented
								value={form.type}
								onChange={(v) => update("type", v)}
								options={[
									{ value: "percent", label: "% off" },
									{ value: "fixed", label: "£ off" },
								]}
							/>
							<InputNumber
								className="!w-32"
								min={0}
								max={percent ? 100 : undefined}
								precision={percent ? 0 : 2}
								prefix={percent ? undefined : "£"}
								suffix={percent ? "%" : undefined}
								value={form.value}
								placeholder={percent ? "10" : "20"}
								onChange={(v) => update("value", v ?? null)}
							/>
						</div>

						<Label hint="which packages the code takes money off">Works on</Label>
						<div>
							<Segmented
								value={form.appliesTo}
								onChange={(v) => update("appliesTo", v)}
								options={[
									{ value: "all", label: "Every package" },
									{ value: "pages", label: "Chosen pages" },
								]}
							/>
						</div>
						{form.appliesTo === "pages" && (
							<Select
								mode="multiple"
								className="mt-1 w-full"
								placeholder="Choose the pages"
								options={pageOptions}
								optionFilterProp="label"
								value={form.pages}
								onChange={(v) => update("pages", v)}
							/>
						)}

						<Label hint="optional: the last day the code works (UK time)">Ends on</Label>
						<DatePicker
							className="!w-56"
							format="D MMM YYYY"
							placeholder="No end date"
							value={form.endsOn ? dayjs(form.endsOn, "YYYY-MM-DD") : null}
							onChange={(date) => update("endsOn", date ? date.format("YYYY-MM-DD") : "")}
						/>

						<Label hint="optional: a reminder for you, customers never see it">Note</Label>
						<Input value={form.note} maxLength={200} placeholder="Spring newsletter" onChange={(e) => update("note", e.target.value)} />

						<label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
							<Switch checked={form.enabled} onChange={(v) => update("enabled", v)} />
							{form.enabled ? "Active: customers can use this code" : "Off: the cart refuses this code"}
						</label>
					</div>
				)}
			</Modal>

			<Modal open={!!toDelete} title="Delete this discount code?" onOk={confirmDelete} okType="danger" okText="Delete" onCancel={() => setToDelete(null)}>
				<p>
					<strong>{toDelete?.code}</strong> will stop working in the cart. This can&apos;t be undone. To pause a code instead, edit it and switch it
					off.
				</p>
			</Modal>
		</>
	);
}
