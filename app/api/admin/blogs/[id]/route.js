import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { connectDB } from "@/lib/connectDB";
import Blog from "@/lib/Model/Blog";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanBlog } from "@/lib/adminBlog";

export const dynamic = "force-dynamic";

const notFound = () => Response.json({ message: "Blog not found" }, { status: 404 });

const revalidateBlog = (...slugs) => {
	revalidatePath("/blog");
	revalidatePath("/sitemap.xml");
	for (const slug of new Set(slugs.filter(Boolean))) revalidatePath(`/blog/${slug}`);
};

// GET /api/admin/blogs/:id
export async function GET(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();
	if (!mongoose.isValidObjectId(params.id)) return notFound();

	await connectDB();
	const blog = await Blog.findById(params.id).lean();
	return blog ? Response.json(blog) : notFound();
}

// PUT /api/admin/blogs/:id -> only the fields that changed
export async function PUT(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();
	if (!mongoose.isValidObjectId(params.id)) return notFound();

	try {
		const { data, error } = cleanBlog(await request.json());
		if (error) return Response.json({ message: error }, { status: 400 });

		await connectDB();
		const current = await Blog.findById(params.id, { slug: 1 }).lean();
		if (!current) return notFound();

		if (data.slug && data.slug !== current.slug && (await Blog.exists({ slug: data.slug, _id: { $ne: current._id } }))) {
			return Response.json({ message: `A blog at /blog/${data.slug} already exists` }, { status: 409 });
		}

		if (Object.keys(data).length) await Blog.updateOne({ _id: current._id }, { $set: data }, { runValidators: true });

		const blog = await Blog.findById(current._id).lean();
		revalidateBlog(current.slug, blog.slug);
		return Response.json({ success: true, blog });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to save the blog" }, { status: 500 });
	}
}

// DELETE /api/admin/blogs/:id
export async function DELETE(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();
	if (!mongoose.isValidObjectId(params.id)) return notFound();

	try {
		await connectDB();
		const blog = await Blog.findByIdAndDelete(params.id, { projection: { slug: 1, imageUrl: 1 } }).lean();
		if (!blog) return notFound();

		// remove the cover image from Vercel Blob, unless another blog still uses it
		if (blog.imageUrl?.includes(".blob.vercel-storage.com") && !(await Blog.exists({ imageUrl: blog.imageUrl }))) {
			await del(blog.imageUrl).catch((e) => console.log("blob delete failed", e?.message));
		}

		revalidateBlog(blog.slug);
		return Response.json({ success: true });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to delete the blog" }, { status: 500 });
	}
}
