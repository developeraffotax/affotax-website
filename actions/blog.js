"use server";

import { getFormData } from "@/lib/getFormData";
import { put } from "@vercel/blob";
import { isAdminRequest } from "@/lib/verifyAdminRequest";

// Blogs are created and edited through api/admin/blogs.

// Uploads an admin image to Vercel Blob. Server actions can be called by anyone, so check the admin token.
export async function UploadImage(formData) {
	if (!(await isAdminRequest())) {
		return { status: "error", message: "Unauthorized" };
	}

	const { imgFile } = getFormData(formData, "imgFile");

	try {
		const blob = await put(imgFile.name, imgFile, {
			access: "public",
		});

		return {
			percent: 100,
			status: "done",
			...blob,
		};
	} catch (error) {
		console.log(error);
		return {
			status: "error",
		};
	}
}
