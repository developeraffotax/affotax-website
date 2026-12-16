import dynamic from "next/dynamic";
import AdminSkeleton from "@/components/Admin/shared/AdminSkeleton";

const BlogEditor = dynamic(() => import("@/components/Admin/Blogs/BlogEditor"), { ssr: false, loading: () => <AdminSkeleton variant="editor" /> });

// the [slug] segment holds the blog's _id, which stays the same when its URL changes
export default function EditBlogPage({ params }) {
	return <BlogEditor key={params.slug} id={params.slug} />;
}
