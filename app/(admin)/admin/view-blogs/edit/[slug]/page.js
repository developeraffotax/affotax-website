import dynamic from "next/dynamic";

const BlogEditor = dynamic(() => import("@/components/Admin/Blogs/BlogEditor"), { ssr: false });

// the [slug] segment holds the blog's _id, which stays the same when its URL changes
export default function EditBlogPage({ params }) {
	return <BlogEditor key={params.slug} id={params.slug} />;
}
