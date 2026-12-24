"use client";

import "../../globals.css";

import React, {
	createContext,
	Suspense,
	useEffect,
	useState,
	useTransition,
} from "react";

import {
	AppstoreOutlined,
	BarChartOutlined,
	DollarOutlined,
	EditOutlined,
	EnvironmentOutlined,
	ExportOutlined,
	HistoryOutlined,
	HomeOutlined,
	LayoutOutlined,
	LogoutOutlined,
	PlusOutlined,
	ReadOutlined,
	SnippetsOutlined,
	TagOutlined,
	TeamOutlined,
} from "@ant-design/icons";
import { Badge, Breadcrumb, ConfigProvider, Dropdown, Layout, Menu } from "antd";
import Link from "next/link";
const { Header, Content, Footer, Sider } = Layout;
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { LogoutForm } from "@/actions/auth";
import { RiMenuUnfold2Line, RiMenuUnfoldLine } from "react-icons/ri";
import axios from "axios";
import TopProgressBar from "@/components/Admin/shared/TopProgressBar";

export const OrdersContext = createContext(0);

/* ------------------------------------------------------------------ */
/* Design tokens                                                       */
/* ------------------------------------------------------------------ */
const BRAND = "#ff7f45";
const INK = "#1b2742"; // header
const PAPER = "#f3f4f8"; // page background

const antdTheme = {
	token: {
		colorPrimary: BRAND,
		borderRadius: 10,
		fontFamily: "inherit",
	},
	components: {
		Layout: {
			bodyBg: PAPER,
			headerBg: INK,
			siderBg: "#ffffff",
			footerBg: "transparent",
		},
		Menu: {
			itemBg: "transparent",
			subMenuItemBg: "transparent",
			itemColor: "#4a5468",
			itemHoverBg: "#f3f4f8",
			itemHoverColor: INK,
			itemSelectedBg: "#fff0e8",
			itemSelectedColor: "#d9531a",
			itemActiveBg: "#ffe6d8",
			itemBorderRadius: 10,
			itemMarginInline: 0,
			itemMarginBlock: 2,
			itemHeight: 42,
			iconSize: 16,
			collapsedIconSize: 18,
			colorSplit: "#eceef3",
		},
		Breadcrumb: {
			itemColor: "#7a8296",
			lastItemColor: INK,
			separatorColor: "#b6bccb",
		},
		Badge: {
			textFontSize: 11,
		},
	},
};

/* ------------------------------------------------------------------ */
/* Logo (unchanged artwork)                                            */
/* ------------------------------------------------------------------ */
const AffotaxLogo = () => (
	<svg
		width="140"
		viewBox="0 0 280.00000000000006 72.06504786422265"
		className="css-1j8o68f"
		aria-label="Affotax"
	>
		<defs id="SvgjsDefs1925"></defs>
		<g
			id="SvgjsG1926"
			featurekey="nameFeature-0"
			transform="matrix(1.6205390551742131,0,0,1.6205390551742131,-0.25928677428647584,-24.8266624671191)"
			fill="#ff7f45"
		>
			<path d="M17.44 35.04 l-9 0 l-1.76 4.96 l-6.52 0 l9.8 -24.48 l6 0 l9.8 24.48 l-6.56 0 z M10.4 29.48 l5.08 0 l-2.52 -7.12 z M28.997000000000003 15.52 l18.2 0 l0 5.56 l-12.2 0 l0 3.92 l9.8 0 l0 5.56 l-9.8 0 l0 9.44 l-6 0 l0 -24.48 z M51.394000000000005 15.52 l18.2 0 l0 5.56 l-12.2 0 l0 3.92 l9.8 0 l0 5.56 l-9.8 0 l0 9.44 l-6 0 l0 -24.48 z M84.71100000000001 34.64 c4.36 0 6.6 -2.8 6.6 -6.88 c0 -4.32 -2.4 -6.88 -6.6 -6.88 c-4.4 0 -6.6 2.8 -6.6 6.88 c0 4.24 2.44 6.88 6.6 6.88 z M84.71100000000001 40.2 c-7.52 0 -12.6 -5.12 -12.6 -12.44 c0 -7.56 5.32 -12.44 12.6 -12.44 c7.56 0 12.6 5.08 12.6 12.44 c0 7.6 -5.28 12.44 -12.6 12.44 z M100.388 15.52 l20.4 0 l0 5.56 l-7.2 0 l0 18.92 l-6 0 l0 -18.92 l-7.2 0 l0 -5.56 z M139.865 35.04 l-9 0 l-1.76 4.96 l-6.52 0 l9.8 -24.48 l6 0 l9.8 24.48 l-6.56 0 z M132.82500000000002 29.48 l5.08 0 l-2.52 -7.12 z M160.94200000000004 32.64 l-5 7.36 l-7 0 l8.52 -12.52 l-8.12 -11.96 l7 0 l4.6 6.8 l4.6 -6.8 l7 0 l-8.08 11.96 l8.48 12.52 l-7 0 z"></path>
		</g>
		<g
			id="SvgjsG1927"
			featurekey="sloganFeature-0"
			transform="matrix(0.9667506656062486,0,0,0.9667506656062486,-1.102095629715984,52.594690509953224)"
			fill="#fcfeff"
		>
			<path d="M4.14 13.26 l0 6.74 l-3 0 l0 -12.24 l3 0 l3.82 6.76 l3.82 -6.76 l3 0 l0 12.24 l-3 0 l0 -6.74 l-2.32 3.98 l-3 0 z M27.4495 17.52 l-4.5 0 l-0.88 2.48 l-3.26 0 l4.9 -12.24 l3 0 l4.9 12.24 l-3.28 0 z M23.929499999999997 14.74 l2.54 0 l-1.26 -3.56 z M35.619 7.76 l3 0 l0 5.74 l3.94 -5.74 l3.72 0 l-4.28 6.12 l4.44 6.12 l-3.68 0 l-4.14 -5.76 l0 5.76 l-3 0 l0 -12.24 z M50.0485 7.76 l3 0 l0 12.24 l-3 0 l0 -12.24 z M65.898 7.76 l3 0 l0 12.24 l-3 0 l-4.8 -7.16 l0 7.16 l-3 0 l0 -12.24 l3 0 l4.8 7.16 l0 -7.16 z M84.8075 12.5 l0 6.8 c-1.42 0.54 -3.2 0.84 -4.72 0.84 c-3.9 0 -6.52 -2.34 -6.52 -6.2 c0 -4.22 3.14 -6.28 6.98 -6.28 c0.26 0 0.54 0 0.86 0.02 c0.3 0.02 0.62 0.06 0.96 0.08 c0.62 0.08 1.24 0.16 1.84 0.34 l0 3.06 c-0.22 -0.1 -0.46 -0.18 -0.74 -0.26 c-0.3 -0.06 -0.6 -0.12 -0.92 -0.18 c-0.64 -0.12 -1.32 -0.16 -1.98 -0.16 c-2.54 0 -4 0.78 -4 3.38 c0 2.54 1.34 3.3 3.62 3.3 c0.24 0 0.5 -0.02 0.78 -0.04 c0.26 -0.02 0.54 -0.04 0.84 -0.06 l0 -1.86 l-2.6 0 l0 -2.78 l5.6 0 z M95.9665 7.76 l10.2 0 l0 2.78 l-3.6 0 l0 9.46 l-3 0 l0 -9.46 l-3.6 0 l0 -2.78 z M118.09599999999999 17.52 l-4.5 0 l-0.88 2.48 l-3.26 0 l4.9 -12.24 l3 0 l4.9 12.24 l-3.28 0 z M114.576 14.74 l2.54 0 l-1.26 -3.56 z M131.0255 16.32 l-2.5 3.68 l-3.5 0 l4.26 -6.26 l-4.06 -5.98 l3.5 0 l2.3 3.4 l2.3 -3.4 l3.5 0 l-4.04 5.98 l4.24 6.26 l-3.5 0 z M155.62449999999998 17.52 l-4.5 0 l-0.88 2.48 l-3.26 0 l4.9 -12.24 l3 0 l4.9 12.24 l-3.28 0 z M152.10449999999997 14.74 l2.54 0 l-1.26 -3.56 z M163.79399999999998 7.76 l9.1 0 l0 2.78 l-6.1 0 l0 1.96 l4.9 0 l0 2.78 l-4.9 0 l0 4.72 l-3 0 l0 -12.24 z M177.38349999999997 7.76 l9.1 0 l0 2.78 l-6.1 0 l0 1.96 l4.9 0 l0 2.78 l-4.9 0 l0 4.72 l-3 0 l0 -12.24 z M196.433 17.32 c2.18 0 3.3 -1.4 3.3 -3.44 c0 -2.16 -1.2 -3.44 -3.3 -3.44 c-2.2 0 -3.3 1.4 -3.3 3.44 c0 2.12 1.22 3.44 3.3 3.44 z M196.433 20.1 c-3.76 0 -6.3 -2.56 -6.3 -6.22 c0 -3.78 2.66 -6.22 6.3 -6.22 c3.78 0 6.3 2.54 6.3 6.22 c0 3.8 -2.64 6.22 -6.3 6.22 z M210.38249999999996 10.58 l0 2.92 l2.8 0 c0.92 0 1.46 -0.54 1.46 -1.46 s-0.54 -1.46 -1.46 -1.46 l-2.8 0 z M214.92249999999999 15.48 c0.56 0.76 1.12 1.52 1.7 2.26 c0.56 0.74 1.12 1.5 1.68 2.26 l-3.66 0 c-0.72 -0.96 -1.42 -1.92 -2.12 -2.88 c-0.7 -0.94 -1.42 -1.9 -2.14 -2.86 l0 5.74 l-3 0 l0 -12.24 l5.8 0 c2.28 0 4.22 1.74 4.22 4.04 c0 1.62 -1 3.04 -2.48 3.68 z M226.652 20 l-4.3 0 l0 -12.24 l4.3 0 c3.74 0 6.3 2.44 6.3 6.12 c0 3.78 -2.7 6.12 -6.3 6.12 z M225.35199999999998 10.54 l0 6.68 l1.3 0 c2.12 0 3.3 -1.34 3.3 -3.34 c0 -0.46 -0.06 -0.88 -0.18 -1.3 c-0.52 -1.46 -1.66 -2.04 -3.12 -2.04 l-1.3 0 z M245.1815 17.52 l-4.5 0 l-0.88 2.48 l-3.26 0 l4.9 -12.24 l3 0 l4.9 12.24 l-3.28 0 z M241.6615 14.74 l2.54 0 l-1.26 -3.56 z M262.37100000000004 13.719999999999999 c0.88 0.62 1.4 1.54 1.4 2.62 c0 2.08 -1.92 3.66 -3.92 3.66 l-6.5 0 l0 -12.24 l6.1 0 c1.6 0 2.92 0.86 3.62 2.28 c0.2 0.46 0.3 0.92 0.3 1.4 c0 0.9 -0.36 1.64 -1 2.28 z M256.351 10.54 l0 1.96 l3.1 0 c0.52 0 0.92 -0.5 0.92 -1 c0 -0.52 -0.38 -0.96 -0.92 -0.96 l-3.1 0 z M256.351 15.280000000000001 l0 1.94 l3.5 0 c0.54 0 0.92 -0.44 0.92 -0.96 c0 -0.26 -0.1 -0.5 -0.28 -0.7 c-0.18 -0.18 -0.4 -0.28 -0.64 -0.28 l-3.5 0 z M277.3605 17.22 l0 2.78 l-9.1 0 l0 -12.24 l3 0 l0 9.46 l6.1 0 z M281.66999999999996 7.76 l9.1 0 l0 2.78 l-6.1 0 l0 1.96 l4.9 0 l0 2.78 l-4.9 0 l0 1.94 l6.1 0 l0 2.78 l-9.1 0 l0 -12.24 z"></path>
		</g>
	</svg>
);

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */
// Each item links to one screen. `match` lists the URL prefixes that belong to it (its list,
// editors, old routes), which drives the highlighted item and the breadcrumb.
const NAV = [
	{
		group: "Overview",
		items: [
			{ key: "/admin/dashboard", label: "Dashboard", icon: <BarChartOutlined /> },
			{ key: "/admin/orders", label: "Orders", icon: <HistoryOutlined />, badge: "orders" },
			{ key: "/admin/discount-codes", label: "Discount Codes", icon: <TagOutlined /> },
		],
	},
	{
		group: "Website",
		items: [
			{ key: "/admin/homepage/update", label: "Homepage", icon: <HomeOutlined />, match: ["/admin/homepage"] },
			{ key: "/admin/pricing-page/edit", label: "Pricing Page", icon: <DollarOutlined />, match: ["/admin/pricing-page"] },
			{ key: "/admin/service-page/view", label: "Service Pages", icon: <AppstoreOutlined />, match: ["/admin/service-page"], exclude: ["page=customised-package"] },
			{ key: "/admin/landing-page/view", label: "Landing Pages", icon: <LayoutOutlined />, match: ["/admin/landing-page"] },
			{ key: "/admin/view-pages", label: "Who We Help", icon: <TeamOutlined />, match: ["/admin/view-pages", "/admin/who-we-help"] },
			{ key: "/admin/location-pages/view", label: "Location Pages", icon: <EnvironmentOutlined />, match: ["/admin/location-pages"] },
			{ key: "/admin/service-page/create?page=customised-package", label: "Custom Package", icon: <EditOutlined />, matchQuery: "page=customised-package" },
		],
	},
	{
		group: "Content",
		items: [{ key: "/admin/view-blogs", label: "Blog", icon: <ReadOutlined />, match: ["/admin/view-blogs", "/admin/create-blog"] }],
	},
	{
		group: "System",
		items: [{ key: "/admin/logs", label: "Payment Logs", icon: <SnippetsOutlined /> }],
	},
];

const NEW_ITEMS = [
	{ key: "/admin/service-page/create", label: "Service page" },
	{ key: "/admin/landing-page/edit", label: "Landing page" },
	{ key: "/admin/who-we-help/edit", label: "Who-we-help page" },
	{ key: "/admin/location-pages/create", label: "Location page" },
	{ key: "/admin/create-blog", label: "Blog post" },
	{ key: "/admin/discount-codes?new=1", label: "Discount code" },
];

const ALL_ITEMS = NAV.flatMap((g) => g.items);

// the nav item for the current URL (longest matching prefix wins)
function findActive(pathname, query) {
	let best = null;
	let bestLen = -1;
	for (const item of ALL_ITEMS) {
		if (item.matchQuery) {
			if (query.includes(item.matchQuery)) return item;
			continue;
		}
		if (item.exclude?.some((q) => query.includes(q))) continue;
		for (const prefix of item.match || [item.key.split("?")[0]]) {
			if ((pathname === prefix || pathname.startsWith(prefix + "/")) && prefix.length > bestLen) {
				best = item;
				bestLen = prefix.length;
			}
		}
	}
	return best;
}

// breadcrumb label for the screen within a section
function screenLabel(pathname, query, active) {
	// singleton screens (homepage, pricing page) are the nav item itself
	if (!active || active.key.split("?")[0] === pathname) return null;
	const slug = new URLSearchParams(query).get("slug") || new URLSearchParams(query).get("page");
	if (/\/(edit|create)(\/|$)|\/create-blog|\/orders\/[^/]+$/.test(pathname)) {
		if (pathname.startsWith("/admin/orders/")) return "Order details";
		if (slug && slug !== "customised-package") return `Edit: ${slug}`;
		if (/\/edit\/[^/]+$/.test(pathname)) return "Edit";
		if (/create|\/edit$/.test(pathname) && !slug) return "New";
	}
	return null;
}

// useSearchParams needs a Suspense boundary, or `next build` refuses the static admin routes
export default function RootLayout({ children }) {
	return (
		<Suspense fallback={null}>
			<AdminShell>{children}</AdminShell>
		</Suspense>
	);
}

function AdminShell({ children }) {
	const [isSider, setIsSider] = useState(true);

	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const query = searchParams?.toString() || "";

	const [unread_count, set_unread_count] = useState(0);

	const getUnreadOrdersCount = async () => {
		try {
			const { data, status } = await axios.get("/api/orders/get-unread-count");
			if (status === 200) {
				set_unread_count(data.unread_orders_count);
			}
		} catch (error) {
			console.log(error);
		}
	};

	const [isPending, startTransition] = useTransition();

	useEffect(() => {
		getUnreadOrdersCount();
	}, []);

	const go = (href) => startTransition(() => router.push(href));

	const active = findActive(pathname, query);
	const activeGroup = NAV.find((g) => g.items.includes(active));
	const screen = screenLabel(pathname, query, active);

	const menuItems = NAV.map((g) => ({
		type: "group",
		key: g.group,
		label: isSider ? <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{g.group}</span> : null,
		children: g.items.map((item) => ({
			key: item.key,
			icon: item.icon,
			label:
				item.badge === "orders" ? (
					<Badge count={unread_count} color={BRAND} offset={[12, 0]} size="small">
						<span className="pr-1">{item.label}</span>
					</Badge>
				) : (
					item.label
				),
			onClick: () => go(item.key),
		})),
	}));

	return (
		<ConfigProvider theme={antdTheme}>
			<TopProgressBar active={isPending} />
			<Layout className="min-h-screen w-full font-outfit">
				{/* ---------------------------- Header ---------------------------- */}
				<Header
					style={{
						position: "sticky",
						top: 0,
						zIndex: 50,
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						height: 64,
						padding: "0 24px",
						boxShadow: "0 1px 0 rgba(255,255,255,0.06), 0 6px 20px -12px rgba(27,39,66,0.6)",
					}}
				>
					<div className="flex items-center gap-4">
						<button
							type="button"
							aria-label={isSider ? "Collapse menu" : "Expand menu"}
							onClick={() => setIsSider(!isSider)}
							className="flex h-9 w-9 items-center justify-center rounded-lg text-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff7f45]"
						>
							{!isSider && <RiMenuUnfoldLine />}
							{isSider && <RiMenuUnfold2Line />}
						</button>

						<Link href="/admin/dashboard" className="flex items-center">
							<AffotaxLogo />
						</Link>

						<span className="hidden h-6 w-px bg-white/15 md:block" />

						<h2 className="m-0 hidden font-poppins text-sm font-medium tracking-wide text-slate-300 md:block">
							Admin Panel
						</h2>
					</div>

					<div className="flex items-center gap-2">
						<Dropdown
							trigger={["click"]}
							menu={{ items: NEW_ITEMS.map((i) => ({ key: i.key, label: i.label })), onClick: ({ key }) => go(key) }}
						>
							<button
								type="button"
								className="m-0 flex h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 font-poppins text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
							>
								<PlusOutlined />
								New
							</button>
						</Dropdown>

						<Link
							href="/"
							target="_blank"
							className="hidden h-10 items-center gap-2 rounded-lg px-3 font-poppins text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white md:flex"
						>
							<ExportOutlined />
							View site
						</Link>

						<form action={LogoutForm}>
							<button
								type="submit"
								className="m-0 flex h-10 items-center justify-center gap-2 rounded-lg bg-[#ff7f45] px-4 font-poppins text-sm font-medium text-white transition hover:bg-[#f26a2b] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
							>
								<LogoutOutlined />
								Logout
							</button>
						</form>
					</div>
				</Header>

				{/* ----------------------------- Body ----------------------------- */}
				<Content className="px-4 md:px-10">
					<Breadcrumb
						className="!my-5 text-sm"
						items={[
							{ title: <Link href="/admin/dashboard">Admin</Link> },
							...(activeGroup ? [{ title: activeGroup.group }] : []),
							...(active
								? [{ title: screen ? <Link href={active.key}>{active.label}</Link> : active.label }]
								: []),
							...(screen ? [{ title: screen }] : []),
						]}
					/>

					<Layout className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(27,39,66,0.04),0_12px_32px_-16px_rgba(27,39,66,0.16)]">
						<Sider
							collapsed={!isSider}
							theme="light"
							width={232}
							collapsedWidth={72}
							style={{
								background: "#ffffff",
								borderRight: "1px solid #eceef3",
							}}
						>
							<Menu
								mode="inline"
								theme="light"
								selectedKeys={active ? [active.key] : []}
								style={{
									height: "100%",
									borderInlineEnd: 0,
									padding: "12px 8px",
									background: "transparent",
								}}
								items={menuItems}
							/>
						</Sider>
						<Content
							className="bg-[#f8f9fc] p-5 md:p-8"
							style={{
								minHeight: 480,
							}}
						>
							<OrdersContext.Provider value={{ unread_count, set_unread_count }}>{children}</OrdersContext.Provider>
						</Content>
					</Layout>
				</Content>

				{/* ---------------------------- Footer ---------------------------- */}
				<Footer
					style={{
						textAlign: "center",
						width: "100%",
						padding: "20px 24px 28px",
					}}
				>
					<Link
						href={"https://affotax.com"}
						target="_blank"
						rel="noreferrer"
						className="font-poppins text-sm font-medium text-slate-500 transition-colors hover:text-[#ff7f45]"
					>
						Affotax ©{new Date().getFullYear()}
					</Link>
				</Footer>
			</Layout>
		</ConfigProvider>
	);
}
