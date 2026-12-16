import dynamic from "next/dynamic";

const BlogEditor = dynamic(() => import("@/components/Admin/Blogs/BlogEditor"), { ssr: false });

export default function CreateBlogPage() {
	return <BlogEditor />;
}
