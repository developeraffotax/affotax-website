"use client";

import { usePathname } from "next/navigation";

// Placeholder shaped like the admin screen that is loading.
// variant: "list" | "editor" | "dashboard"; without one it is picked from the URL.

const Bar = ({ className = "" }) => <div className={`animate-pulse rounded-md bg-slate-200/80 ${className}`} />;

const Card = ({ children, className = "" }) => (
	<div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(27,39,66,0.04)] ${className}`}>{children}</div>
);

function ListSkeleton() {
	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between gap-3">
				<Bar className="h-8 w-72" />
				<Bar className="h-8 w-40 !bg-orange-100" />
			</div>
			<Card className="!p-0">
				<div className="flex gap-6 border-b border-slate-100 px-5 py-3">
					<Bar className="h-3 w-24" />
					<Bar className="ml-auto h-3 w-16" />
					<Bar className="h-3 w-16" />
					<Bar className="h-3 w-28" />
				</div>
				{Array.from({ length: 7 }, (_, i) => (
					<div key={i} className="flex items-center gap-6 border-b border-slate-50 px-5 py-4 last:border-0">
						<div className="flex flex-1 flex-col gap-2">
							<Bar className="h-3.5 w-3/5" />
							<Bar className="h-2.5 w-40" />
						</div>
						<Bar className="h-5 w-20 rounded-full" />
						<Bar className="h-3 w-16" />
						<div className="flex gap-2">
							<Bar className="h-6 w-14" />
							<Bar className="h-6 w-6" />
							<Bar className="h-6 w-6" />
						</div>
					</div>
				))}
			</Card>
		</div>
	);
}

function EditorSkeleton() {
	return (
		<div className="flex flex-col gap-5">
			<div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4">
				<div className="flex flex-col gap-2">
					<Bar className="h-5 w-64" />
					<Bar className="h-3 w-40" />
				</div>
				<div className="flex gap-2">
					<Bar className="h-8 w-24" />
					<Bar className="h-8 w-32 !bg-orange-100" />
				</div>
			</div>
			{[0, 1, 2].map((i) => (
				<Card key={i}>
					<Bar className="mb-5 h-4 w-44" />
					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<div className="flex flex-col gap-3">
							<Bar className="h-3 w-24" />
							<Bar className="h-9" />
							<Bar className="h-3 w-28" />
							<Bar className="h-24" />
						</div>
						<div className="flex flex-col gap-3">
							<Bar className="h-3 w-20" />
							<Bar className="h-9" />
							<Bar className="h-3 w-32" />
							<Bar className="h-9" />
						</div>
					</div>
				</Card>
			))}
		</div>
	);
}

function DashboardSkeleton() {
	return (
		<div className="flex flex-col gap-5">
			<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				{[0, 1, 2, 3].map((i) => (
					<Card key={i}>
						<Bar className="h-3 w-20" />
						<Bar className="mt-3 h-7 w-28" />
					</Card>
				))}
			</div>
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
				<Card className="lg:col-span-2">
					<Bar className="mb-4 h-4 w-36" />
					<Bar className="h-64" />
				</Card>
				<Card>
					<Bar className="mb-4 h-4 w-28" />
					<Bar className="h-64" />
				</Card>
			</div>
		</div>
	);
}

function variantFor(pathname = "") {
	if (/\/dashboard/.test(pathname)) return "dashboard";
	if (/\/(view|view-pages|view-blogs|orders|logs)\/?$/.test(pathname)) return "list";
	return "editor";
}

export default function AdminSkeleton({ variant }) {
	const pathname = usePathname();
	const v = variant || variantFor(pathname);
	return (
		<div role="status" aria-label="Loading" className="w-full">
			{v === "list" ? <ListSkeleton /> : v === "dashboard" ? <DashboardSkeleton /> : <EditorSkeleton />}
		</div>
	);
}
