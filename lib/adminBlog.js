// Validation shared by the admin blog API routes.
import { SLUG_REGEX, cleanKeywords } from "@/lib/adminPageHelpers";

export const BLOG_FIELDS = ["title", "slug", "description", "imageUrl", "content", "metaTitle", "metaDescription", "keywords", "author", "date", "ldSchema"];

const str = (v) => (v === undefined || v === null ? "" : String(v));

// Cleans the fields present in body; returns { data } or { error }.
export function cleanBlog(body, { requireAll = false } = {}) {
	const data = {};
	for (const key of BLOG_FIELDS) {
		if (body[key] !== undefined) data[key] = body[key];
	}

	for (const key of ["title", "slug", "description", "imageUrl", "content", "metaTitle", "metaDescription", "author", "ldSchema"]) {
		if (data[key] !== undefined) data[key] = str(data[key]);
	}
	if (data.slug !== undefined) data.slug = data.slug.trim().toLowerCase();
	if (data.keywords !== undefined) data.keywords = cleanKeywords(data.keywords);

	if (requireAll || data.title !== undefined) {
		if (!str(data.title).trim()) return { error: "Enter a title" };
	}
	if (requireAll || data.slug !== undefined) {
		if (!SLUG_REGEX.test(str(data.slug))) return { error: "URL must be lowercase letters, numbers and hyphens (e.g. how-to-file-a-tax-return)" };
	}
	if (requireAll || data.content !== undefined) {
		if (!str(data.content).replace(/<[^>]*>|&nbsp;/g, "").trim()) return { error: "Write the blog content" };
	}

	if (data.date !== undefined && data.date !== null && data.date !== "") {
		const date = new Date(data.date);
		if (Number.isNaN(date.getTime())) return { error: "The date is not valid" };
		if (date > new Date()) return { error: "The date can't be in the future" };
		data.date = date;
	} else if (data.date !== undefined) {
		delete data.date;
	}

	if (data.ldSchema !== undefined && data.ldSchema.trim()) {
		// it is written into a <script type="application/ld+json"> tag as is
		try {
			JSON.parse(data.ldSchema);
		} catch {
			return { error: "The structured data (LD schema) is not valid JSON. Paste only the JSON, without <script> tags." };
		}
	}

	return { data };
}
