import dynamic from "next/dynamic";

const ViewBlogs = dynamic(() => import("@/components/Admin/Blogs/ViewBlogs"), { ssr: false });

export default function ViewBlogsPage() {
	return <ViewBlogs />;
}
