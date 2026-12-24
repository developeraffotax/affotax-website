import { connectDB } from "@/lib/connectDB";
import DiscountCode from "@/lib/Model/DiscountCode";
import Order from "@/lib/Model/Order";
import ServicePage from "@/lib/Model/ServicePage/ServicePage";
import { isAdminRequest, unauthorizedResponse } from "@/lib/verifyAdminRequest";
import { cleanDiscountCode } from "@/lib/discount";
import { existingDiscountPages } from "@/lib/discountServer";
import { landingSlugFromLink } from "@/lib/landingPricingSync";

export const dynamic = "force-dynamic";

// How a service page is named in the "chosen pages" picker. Pages that only hold prices are
// named after the page that sells them.
function pageLabel(page) {
	const title = String(page.title || "").trim();
	if (!page.link) return "Main packages (homepage and pricing page)";
	if (page.link === "customised-package") return "Custom package";
	if (landingSlugFromLink(page.link)) return `Landing page: ${title || landingSlugFromLink(page.link)}`;
	return title || page.link;
}

// GET /api/admin/discount-codes -> { codes, pages }: the list for the admin table, and the service
// pages a code can be limited to
export async function GET() {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		await connectDB();
		const [codes, pages] = await Promise.all([
			DiscountCode.find({}).sort({ createdAt: -1 }).lean(),
			ServicePage.find({}, { title: 1, link: 1, pageType: 1 }).lean(),
		]);

		// paid orders per code
		const used = await Order.aggregate([
			{ $match: { discountCode: { $in: codes.map((code) => code.code) }, payment_status: "completed" } },
			{ $group: { _id: "$discountCode", orders: { $sum: 1 } } },
		]);
		const ordersByCode = new Map(used.map((row) => [row._id, row.orders]));

		// service pages first, then the pages that only hold prices; each group by name
		const rank = (page) => (page.pageType === "pricing_only" ? 1 : 0);
		const options = pages
			.map((page) => ({ value: String(page._id), label: pageLabel(page), rank: rank(page) }))
			.sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label))
			.map(({ value, label }) => ({ value, label }));

		return Response.json({
			codes: codes.map((code) => ({ ...code, orders: ordersByCode.get(code.code) || 0 })),
			pages: options,
		});
	} catch (error) {
		console.log(error);
		return Response.json({ message: "Failed to load discount codes" }, { status: 500 });
	}
}

// POST /api/admin/discount-codes -> create a code
export async function POST(request) {
	if (!(await isAdminRequest())) return unauthorizedResponse();

	try {
		const { discountCode, error } = cleanDiscountCode(await request.json());
		if (error) return Response.json({ message: error }, { status: 400 });

		await connectDB();

		if (await DiscountCode.exists({ code: discountCode.code })) {
			return Response.json({ message: `The code ${discountCode.code} already exists` }, { status: 409 });
		}
		const pages = await existingDiscountPages(discountCode);
		if (!pages) return Response.json({ message: "The chosen pages no longer exist. Choose the pages again." }, { status: 400 });

		const created = await DiscountCode.create({ ...discountCode, pages });
		return Response.json(created, { status: 201 });
	} catch (error) {
		console.log(error);
		if (error?.code === 11000) return Response.json({ message: "A discount code with this name already exists" }, { status: 409 });
		return Response.json({ message: "Failed to create the discount code" }, { status: 500 });
	}
}
