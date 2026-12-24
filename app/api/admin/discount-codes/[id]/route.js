import mongoose from "mongoose";
import { connectDB } from "@/lib/connectDB";
import DiscountCode from "@/lib/Model/DiscountCode";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanDiscountCode } from "@/lib/discount";
import { existingDiscountPages } from "@/lib/discountServer";

export const dynamic = "force-dynamic";

const notFound = () => Response.json({ message: "Discount code not found" }, { status: 404 });

// PUT /api/admin/discount-codes/:id -> update a code (the whole code is sent)
export async function PUT(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();
	if (!mongoose.isValidObjectId(params.id)) return notFound();

	try {
		const { discountCode, error } = cleanDiscountCode(await request.json());
		if (error) return Response.json({ message: error }, { status: 400 });

		await connectDB();

		if (await DiscountCode.exists({ code: discountCode.code, _id: { $ne: params.id } })) {
			return Response.json({ message: `The code ${discountCode.code} already exists` }, { status: 409 });
		}
		const pages = await existingDiscountPages(discountCode);
		if (!pages) return Response.json({ message: "The chosen pages no longer exist. Choose the pages again." }, { status: 400 });

		const updated = await DiscountCode.findByIdAndUpdate(params.id, { $set: { ...discountCode, pages } }, { new: true, runValidators: true }).lean();
		if (!updated) return notFound();

		return Response.json(updated);
	} catch (error) {
		console.log(error);
		if (error?.code === 11000) return Response.json({ message: "A discount code with this name already exists" }, { status: 409 });
		return Response.json({ message: "Failed to update the discount code" }, { status: 500 });
	}
}

// DELETE /api/admin/discount-codes/:id
export async function DELETE(request, { params }) {
	if (!(await isAdminRequest())) return unauthorizedResponse();
	if (!mongoose.isValidObjectId(params.id)) return notFound();

	try {
		await connectDB();
		const deleted = await DiscountCode.findByIdAndDelete(params.id);
		if (!deleted) return notFound();

		return Response.json({ success: true });
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to delete the discount code" }, { status: 500 });
	}
}
