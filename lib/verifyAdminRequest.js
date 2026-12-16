import { cookies } from "next/headers";
import { jwtVerify } from "jose";

// The middleware only guards /admin pages, so admin API routes check the token themselves.
export async function isAdminRequest() {
	const token = cookies().get("token")?.value;
	if (!token) return false;

	try {
		const secret = new TextEncoder().encode(process.env.SECRET_JWT);
		await jwtVerify(token, secret);
		return true;
	} catch {
		return false;
	}
}

export const unauthorizedResponse = () =>
	Response.json({ message: "Unauthorized" }, { status: 401 });
