import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const BlogEditor = dynamic(() => import("@/components/Admin/Blogs/BlogEditor"), { ssr: false, loading: () => <AdminSkeleton variant="editor" /> });

export default function CreateBlogPage() {
	return <BlogEditor />;
}
