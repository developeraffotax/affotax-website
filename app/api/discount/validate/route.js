import { discountMessage, quoteDiscount } from "@/lib/discountServer";

export const dynamic = "force-dynamic";

const list = (value) => (Array.isArray(value) ? value.slice(0, 100).map(String) : []);

// POST /api/discount/validate -> body: { code, priceIds, addOnIds }
// The cart asks what a discount code takes off its packages. The checkout works the discount out
// again itself (api/checkout_sessions), so nothing here is trusted when the customer pays.
export async function POST(request) {
	try {
		const body = await request.json();
		const quote = await quoteDiscount(body?.code, list(body?.priceIds), list(body?.addOnIds));
		return Response.json({ ...quote, message: discountMessage(quote) });
	} catch (error) {
		console.log(error);
		return Response.json({ valid: false, lines: [], discountPence: 0, message: "We couldn't check that code. Please try again." }, { status: 500 });
	}
}
