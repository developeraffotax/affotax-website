import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const ViewBlogs = dynamic(() => import("@/components/Admin/Blogs/ViewBlogs"), { ssr: false, loading: () => <AdminSkeleton variant="list" /> });

export default function ViewBlogsPage() {
	return <ViewBlogs />;
}
