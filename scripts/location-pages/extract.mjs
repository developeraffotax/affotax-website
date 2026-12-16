/**
 * One-off migration helper: reads the old hand-written location pages
 * (app/(user)/location/**\/page.jsx) and turns each into a LocationPage document.
 *
 * Usage:
 *   node scripts/location-pages/extract.mjs [sourceDir] [outFile]
 *
 * Defaults: sourceDir = app/(user)/location, outFile = scripts/location-pages/location-pages.seed.json
 * Then load the JSON into MongoDB with seed.mjs.
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parse } = require("next/dist/compiled/babel/parser");

const ROOT = process.cwd();
const SRC_DIR = path.resolve(ROOT, process.argv[2] || "app/(user)/location");
const OUT_FILE = path.resolve(
	ROOT,
	process.argv[3] || "scripts/location-pages/location-pages.seed.json",
);

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function findPages(dir) {
	const out = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			if (entry.name.startsWith("[")) continue; // the new dynamic route
			out.push(...findPages(full));
		} else if (/^page\.(jsx|js)$/.test(entry.name)) {
			out.push(full);
		}
	}
	return out;
}

// Image dimensions from PNG / JPEG headers
function imageSize(file) {
	const buf = fs.readFileSync(file);
	if (buf.slice(1, 4).toString() === "PNG") {
		return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
	}
	if (buf[0] === 0xff && buf[1] === 0xd8) {
		let i = 2;
		while (i < buf.length) {
			const marker = buf[i + 1];
			const len = buf.readUInt16BE(i + 2);
			if (marker >= 0xc0 && marker <= 0xc3) {
				return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
			}
			i += 2 + len;
		}
	}
	return { width: 0, height: 0 };
}

// "@/public/assets/x/y.png" -> "/assets/x/y.png"
function publicUrl(spec) {
	return spec.replace(/^@\/public/, "");
}

// Resolves the identifiers imported from "@/public/..." to public URLs.
function resolveImageImports(ast) {
	const map = {};
	for (const node of ast.program.body) {
		if (node.type !== "ImportDeclaration") continue;
		const source = node.source.value;
		if (!source.startsWith("@/public")) continue;

		if (/\.(png|jpe?g|webp|svg|gif)$/i.test(source)) {
			const local = node.specifiers[0].local.name;
			map[local] = publicUrl(source);
			continue;
		}

		// barrel file: @/public/assets/<folder>/index.js
		const indexFile = path.join(ROOT, source.replace(/^@\//, ""), "index.js");
		const indexAst = parse(fs.readFileSync(indexFile, "utf8"), {
			sourceType: "module",
		});
		const barrel = {};
		for (const n of indexAst.program.body) {
			if (n.type === "ImportDeclaration") {
				barrel[n.specifiers[0].local.name] = publicUrl(n.source.value);
			}
		}
		for (const s of node.specifiers) {
			map[s.local.name] = barrel[s.imported.name];
		}
	}
	return map;
}

function imageFromUrl(url, alt = "") {
	if (!url) return { url: "", alt, width: 0, height: 0 };
	const size = imageSize(path.join(ROOT, "public", url));
	return { url, alt, ...size };
}

/* ---------------------------- JSX utils --------------------------- */

const tagName = (el) => el.openingElement.name.name;

function attr(el, name) {
	const a = el.openingElement.attributes.find(
		(x) => x.type === "JSXAttribute" && x.name.name === name,
	);
	if (!a) return undefined;
	if (!a.value) return true;
	if (a.value.type === "StringLiteral") return a.value.value;
	if (a.value.type === "JSXExpressionContainer") {
		const e = a.value.expression;
		if (e.type === "StringLiteral") return e.value;
		if (e.type === "TemplateLiteral") return e.quasis.map((q) => q.value.cooked).join("");
		if (e.type === "Identifier") return { identifier: e.name };
	}
	return undefined;
}

const cls = (el) => (typeof attr(el, "className") === "string" ? attr(el, "className") : "");
const hasCls = (el, c) => cls(el).split(/\s+/).includes(c);

const elementChildren = (el) => el.children.filter((c) => c.type === "JSXElement");

function* walk(el) {
	yield el;
	for (const c of elementChildren(el)) yield* walk(c);
}

const findAll = (el, pred) => [...walk(el)].filter(pred);
const find = (el, pred) => findAll(el, pred)[0];

// React's whitespace rules for JSX text
function cleanJSXText(text) {
	const lines = text.split(/\r\n|\n|\r/);
	let lastNonEmpty = 0;
	lines.forEach((l, i) => {
		if (/[^ \t]/.test(l)) lastNonEmpty = i;
	});
	let str = "";
	lines.forEach((line, i) => {
		let t = line.replace(/\t/g, " ");
		if (i !== 0) t = t.replace(/^[ ]+/, "");
		if (i !== lines.length - 1) t = t.replace(/[ ]+$/, "");
		if (t) {
			if (i !== lastNonEmpty) t += " ";
			str += t;
		}
	});
	return str;
}

// Converts JSX children into an HTML string. Classes are dropped (the new
// template owns the styling); only content markup is kept.
function childrenToHtml(el, opts = {}) {
	return el.children.map((c) => nodeToHtml(c, opts)).join("");
}

function nodeToHtml(node, opts) {
	if (node.type === "JSXText") return cleanJSXText(node.value);
	if (node.type === "JSXExpressionContainer") {
		const e = node.expression;
		if (e.type === "JSXEmptyExpression") return "";
		if (e.type === "StringLiteral") return e.value;
		if (e.type === "TemplateLiteral") return e.quasis.map((q) => q.value.cooked).join("");
		throw new Error(`Unsupported expression in JSX: ${e.type}`);
	}
	if (node.type === "JSXElement") {
		const name = tagName(node);
		// "be" is a typo for "br" in two of the original pages
		if (name === "br" || name === "be") return "<br />";
		if (name === "Link" || name === "a") {
			return `<a href="${attr(node, "href")}">${childrenToHtml(node, opts)}</a>`;
		}
		const inner = childrenToHtml(node, opts);
		if (name === "li" && opts.boldListItems) return `<li><strong>${inner.trim()}</strong></li>`;
		if (name === "ul") {
			const bold = hasCls(node, "font-semibold") || hasCls(node, "font-bold");
			return `<ul>${childrenToHtml(node, { ...opts, boldListItems: bold })}</ul>`;
		}
		if (["p", "h2", "h3", "h4", "li", "strong", "em", "b", "i", "span"].includes(name)) {
			return `<${name}>${inner.trim()}</${name}>`;
		}
		throw new Error(`Unsupported element in rich content: <${name}>`);
	}
	return "";
}

const text = (el) => childrenToHtml(el).replace(/\s+/g, " ").trim();

/* ------------------------------------------------------------------ */
/* page extraction                                                     */
/* ------------------------------------------------------------------ */

function readMetadata(ast) {
	const decl = ast.program.body.find(
		(n) =>
			n.type === "ExportNamedDeclaration" &&
			n.declaration?.declarations?.[0]?.id.name === "metadata",
	);
	const obj = decl.declaration.declarations[0].init;
	const meta = {};
	for (const p of obj.properties) {
		const key = p.key.name;
		const v = p.value;
		if (key === "title" || key === "description") meta[key] = v.value;
		if (key === "keywords") meta.keywords = v.elements.map((e) => e.value);
		if (key === "alternates") {
			const canonical = v.properties.find((x) => x.key.name === "canonical");
			const cv = canonical.value;
			meta.canonical = cv.type === "StringLiteral" ? cv.value : cv.quasis.map((q) => q.value.cooked).join("");
		}
	}
	return meta;
}

function readMain(ast) {
	const fn = ast.program.body.find((n) => n.type === "ExportDefaultDeclaration").declaration;
	const ret = fn.body.body.find((s) => s.type === "ReturnStatement");
	return ret.argument;
}

const layoutReport = {};
function noteLayout(slug, key, value) {
	layoutReport[key] ??= {};
	layoutReport[key][value] ??= [];
	layoutReport[key][value].push(slug);
}

function extractPage(file) {
	const code = fs.readFileSync(file, "utf8");
	const ast = parse(code, { sourceType: "module", plugins: ["jsx"] });
	const images = resolveImageImports(ast);
	const meta = readMetadata(ast);
	const main = readMain(ast);

	const slug = path.basename(path.dirname(file));
	const img = (el, fallbackAlt = "") => {
		const src = attr(el, "src");
		const alt = typeof attr(el, "alt") === "string" ? attr(el, "alt") : fallbackAlt;
		return imageFromUrl(images[src.identifier], alt);
	};

	const sections = elementChildren(main).filter((c) => tagName(c) === "section");
	const components = elementChildren(main)
		.map(tagName)
		.filter((n) => /^[A-Z]/.test(n));

	const doc = {
		slug,
		name: "",
		disabled: false,
		metaTitle: meta.title || "",
		metaDescription: meta.description || "",
		keywords: meta.keywords || [],
		canonical: meta.canonical || `/location/${slug}`,
		hero: null,
		howItWorks: { enabled: false, heading: "", intro: "", items: [] },
		whyChooseUs: { enabled: false, layout: "cards", cardsWrap: false, heading: "", intro: "", items: [], content: "" },
		cta: { enabled: false, heading: "", content: "", buttonText: "", buttonLink: "" },
		hiddenContent: "",
		locations: { enabled: false, heading: "", links: [] },
		showTrustPilotReviews: components.includes("TrustPilotReviews"),
		showEmailPhone: components.includes("EmailPhone"),
	};

	// Visually hidden SEO text: a <section className="hidden"> or a nested <p className="hidden">
	const hiddenTexts = [];
	for (const section of sections) {
		for (const el of findAll(section, (e) => hasCls(e, "hidden"))) {
			const t = findAll(el, (e) => tagName(e) === "p").concat(tagName(el) === "p" ? [el] : []);
			hiddenTexts.push(...new Set(t.map((p) => text(p)).filter(Boolean)));
		}
	}
	doc.hiddenContent = [...new Set(hiddenTexts)].join("\n\n");

	for (const section of sections) {
		// HERO
		if (find(section, (e) => tagName(e) === "h1")) {
			const h1 = find(section, (e) => tagName(e) === "h1");
			const p = find(section, (e) => tagName(e) === "p");
			const buttons = findAll(section, (e) => tagName(e) === "Link").map((link) => {
				const btn = find(link, (e) => tagName(e) === "button");
				return {
					text: text(btn),
					link: attr(link, "href"),
					variant: hasCls(btn, "bg-primary") ? "solid" : "outline",
				};
			});
			const heroImg = find(section, (e) => tagName(e) === "Image");
			doc.hero = {
				heading: text(h1),
				content: childrenToHtml(p).trim(),
				image: img(heroImg, "hero"),
				buttons,
			};
			noteLayout(slug, "hero.section", cls(section));
			continue;
		}

		// HIDDEN SEO TEXT
		if (hasCls(section, "hidden")) continue; // collected above

		const h2 = find(section, (e) => tagName(e) === "h2");

		// HOW IT WORKS (timeline list)
		const timeline = find(section, (e) => tagName(e) === "ul" && hasCls(e, "grid"));
		if (timeline) {
			const howHeader = find(section, (e) => tagName(e) === "div" && hasCls(e, "text-center") && hasCls(e, "mb-12"));
			doc.howItWorks = {
				enabled: true,
				heading: text(h2),
				intro: elementChildren(howHeader)
					.filter((c) => tagName(c) === "p")
					.map((p) => text(p))
					.join("<br /><br />"),
				items: elementChildren(timeline).map((li) => ({
					title: text(find(li, (e) => tagName(e) === "h3")),
					content: text(find(li, (e) => tagName(e) === "h4")),
					icon: img(find(li, (e) => tagName(e) === "Image")),
				})),
			};
			noteLayout(slug, "howItWorks.ul", cls(timeline));
			noteLayout(slug, "howItWorks.section", cls(section));
			continue;
		}

		// LOCATIONS SERVED
		const links = findAll(section, (e) => tagName(e) === "Link");
		if (links.length && links.every((l) => String(attr(l, "href")).startsWith("/location/"))) {
			doc.locations = {
				enabled: true,
				heading: text(h2),
				links: links.map((l) => ({
					label: text(find(l, (e) => tagName(e) === "span" && hasCls(e, "title-font"))),
					link: attr(l, "href"),
				})),
			};
			continue;
		}

		// WHY CHOOSE US (cards + CTA) or free content
		const cardsRow = find(
			section,
			(e) => tagName(e) === "div" && elementChildren(e).some((c) => hasCls(c, "md:w-1/3")),
		);
		const ctaBox = find(section, (e) => tagName(e) === "div" && hasCls(e, "mt-20"));

		if (cardsRow) {
			const header = find(section, (e) => tagName(e) === "div" && hasCls(e, "text-center") && hasCls(e, "mb-16"));
			const intro = elementChildren(header).filter((c) => tagName(c) === "p");
			doc.whyChooseUs = {
				enabled: true,
				layout: "cards",
				cardsWrap: hasCls(cardsRow, "flex-wrap"),
				heading: text(find(header, (e) => tagName(e) === "h2")),
				intro: intro.map((p) => text(p)).join("<br /><br />"),
				items: elementChildren(cardsRow).map((card) => ({
					title: text(find(card, (e) => tagName(e) === "h2")),
					content: text(find(card, (e) => tagName(e) === "p")),
					icon: img(find(card, (e) => tagName(e) === "Image")),
				})),
				content: "",
			};
			noteLayout(slug, "whyChooseUs.cardsRow", cls(cardsRow));
			noteLayout(slug, "whyChooseUs.cards", [...new Set(elementChildren(cardsRow).map(cls))].join(" || "));
		} else {
			// free-form content (e.g. Scotland's "Get digital")
			const container = elementChildren(section)[0];
			doc.whyChooseUs = {
				enabled: true,
				layout: "content",
				cardsWrap: false,
				heading: "",
				intro: "",
				items: [],
				content: elementChildren(container)
					.map((c) => nodeToHtml(c, {}))
					.join(""),
			};
		}
		noteLayout(slug, "whyChooseUs.section", cls(section));

		if (ctaBox) {
			const link = find(ctaBox, (e) => tagName(e) === "Link");
			doc.cta = {
				enabled: true,
				heading: text(find(ctaBox, (e) => tagName(e) === "h2")),
				content: text(find(ctaBox, (e) => tagName(e) === "p")),
				buttonText: text(find(link, (e) => tagName(e) === "button")),
				buttonLink: attr(link, "href"),
			};
		}
	}

	// Admin label, e.g. "Accountants in Bradford" from the meta title
	doc.name = slug
		.split("-")
		.map((w) => (w === "in" ? w : w.charAt(0).toUpperCase() + w.slice(1)))
		.join(" ");

	return doc;
}

/* ------------------------------------------------------------------ */

const files = findPages(SRC_DIR);
const docs = [];
for (const file of files) {
	try {
		docs.push(extractPage(file));
	} catch (err) {
		console.error(`✖ ${path.relative(ROOT, file)}: ${err.message}`);
		process.exitCode = 1;
	}
}

docs.sort((a, b) => a.slug.localeCompare(b.slug));
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(docs, null, "\t"));

console.log(`Extracted ${docs.length} of ${files.length} pages -> ${path.relative(ROOT, OUT_FILE)}`);
console.log("\nLayout variations (class signature -> pages):");
for (const [key, values] of Object.entries(layoutReport)) {
	const entries = Object.entries(values);
	if (entries.length === 1) {
		console.log(`  ${key}: uniform`);
		continue;
	}
	console.log(`  ${key}:`);
	for (const [v, slugs] of entries) console.log(`    [${slugs.length}] "${v}" -> ${slugs.join(", ")}`);
}
