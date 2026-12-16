import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/connectDB";
import Blog from "@/lib/Model/Blog";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanBlog } from "@/lib/adminBlog";

export const dynamic = "force-dynamic";

// GET /api/admin/blogs -> list for the admin table
export async function GET() {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	await connectDB();
	const blogs = await Blog.find({}, { slug: 1, title: 1, metaTitle: 1, date: 1 }).sort({ date: -1 }).lean();
	return Response.json(blogs);
}

// POST /api/admin/blogs -> create a blog (it is public straight away)
export async function POST(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const { data, error } = cleanBlog(await request.json(), { requireAll: true });
		if (error) return Response.json({ message: error }, { status: 400 });

		await connectDB();
		if (await Blog.exists({ slug: data.slug })) {
			return Response.json({ message: `A blog at /blog/${data.slug} already exists` }, { status: 409 });
		}

		const blog = await Blog.create({ date: new Date(), ...data, metaTitle: data.metaTitle || data.title });

		revalidatePath("/blog");
		revalidatePath(`/blog/${blog.slug}`);
		revalidatePath("/sitemap.xml");
		return Response.json({ success: true, blog: blog.toObject() }, { status: 201 });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to create the blog" }, { status: 500 });
	}
}
