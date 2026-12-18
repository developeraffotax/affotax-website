/**
 * One-off migration helper: reads the hand-written who-we-help pages
 * (components/WhoWeHelp/<Name>/*.jsx) and turns each into a Page document (lib/Model/Page)
 * in the "sections" format rendered by components/WhoWeHelp/Template.
 *
 * Usage (from the root of the code to read):
 *   node scripts/who-we-help-pages/extract.mjs [outFile]
 *
 * Default outFile: scripts/who-we-help-pages/who-we-help-pages.seed.json
 * Then load the JSON into MongoDB with seed.mjs.
 *
 * The page's SEO fields are read from `staticMeta` in the route file given by META_FILE.
 *
 * The hand-written pages and `staticMeta` were deleted once the pages were in the database, so
 * this only runs against a checkout from before that (commit c6e3407 or earlier): run it with
 * that checkout as the working directory. It is kept as a record of how the seed file was made.
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parse } = require("next/dist/compiled/babel/parser");

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "components/WhoWeHelp");
const META_FILE = path.join(ROOT, "app/(user)/(services)/[slug]/page.js");
const OUT_FILE = path.resolve(ROOT, process.argv[2] || "scripts/who-we-help-pages/who-we-help-pages.seed.json");

// URL slug -> folder under components/WhoWeHelp
const PAGES = {
	"sole-traders": "SoleTraders",
	"limited-companies": "LimitedCompanies",
	partnerships: "Partnerships",
	"limited-liability-partnerships": "LimitedLiabilityPartnership",
	"contractor-accountants": "ContractorAccountants",
	"small-business-accountants": "SmallBusinessAccountants",
	"xero-accountants": "XeroAccountants",
	"ecommerce-accountants": "EcommerceAccountants",
	"property-accountants": "PropertyAccountants",
	"freelance-accountants": "FreelanceAccountants",
	"accountants-near-me": "AccountantsNearMe",
	"cheap-accountants": "CheapAccountants",
};

// Rendered by the template itself, not stored per page
const SHARED_COMPONENTS = ["InstantQuoteForm", "TrustPilotReviews", "EmailPhone"];

// The hero button of two pages scrolled to the quote form instead of linking to a page
const QUOTE_FORM_ANCHOR = "#instant-quote";

/* ------------------------------------------------------------------ */
/* files, images                                                       */
/* ------------------------------------------------------------------ */

const parseFile = (file) => parse(fs.readFileSync(file, "utf8"), { sourceType: "module", plugins: ["jsx"] });

function imageSize(file) {
	const buf = fs.readFileSync(file);
	if (buf.slice(1, 4).toString() === "PNG") {
		return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
	}
	return { width: 0, height: 0 };
}

// "@/public/x.png" -> { url: "/x.png", alt: "", width, height }
function imageFromImport(source) {
	const url = source.replace(/^@\/public/, "");
	return { url, alt: "", ...imageSize(path.join(ROOT, "public", url)) };
}

// local name -> image, and local name -> "./File" for component imports
function readImports(ast) {
	const images = {};
	const components = {};
	for (const node of ast.program.body) {
		if (node.type !== "ImportDeclaration") continue;
		const source = node.source.value;
		const local = node.specifiers[0]?.local.name;
		if (!local) continue;
		if (/^@\/public\/.+\.(png|jpe?g|webp)$/i.test(source)) images[local] = imageFromImport(source);
		else if (source.startsWith("./") || source.startsWith("../")) components[local] = source;
	}
	return { images, components };
}

/* ------------------------------------------------------------------ */
/* JSX utils                                                           */
/* ------------------------------------------------------------------ */

function tagName(el) {
	const n = el.openingElement.name;
	return n.type === "JSXMemberExpression" ? `${n.object.name}.${n.property.name}` : n.name;
}

function attr(el, name) {
	const a = el.openingElement.attributes.find((x) => x.type === "JSXAttribute" && x.name.name === name);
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

const classes = (el) => (typeof attr(el, "className") === "string" ? attr(el, "className").split(/\s+/).filter(Boolean) : []);
const hasCls = (el, c) => classes(el).includes(c);
const isEl = (n) => n.type === "JSXElement";
const elementChildren = (el) => el.children.filter(isEl);

function* walk(el) {
	yield el;
	for (const c of elementChildren(el)) yield* walk(c);
}
const findAll = (el, pred) => [...walk(el)].filter(pred);
const find = (el, pred) => findAll(el, pred)[0];
const contains = (el, target) => [...walk(el)].includes(target);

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

const squash = (s) => String(s).replace(/\s+/g, " ").trim();

// Plain values of object / array / string literals. Calls (uuidv4()) become undefined.
function evaluate(node, images = {}) {
	switch (node.type) {
		case "StringLiteral":
			return node.value;
		case "NumericLiteral":
			return node.value;
		case "TemplateLiteral":
			return node.quasis.map((q) => q.value.cooked).join("");
		case "Identifier":
			return images[node.name];
		case "ArrayExpression":
			return node.elements.map((e) => evaluate(e, images));
		case "ObjectExpression": {
			const obj = {};
			for (const p of node.properties) obj[p.key.name ?? p.key.value] = evaluate(p.value, images);
			return obj;
		}
		default:
			return undefined;
	}
}

/* ------------------------------------------------------------------ */
/* JSX -> rich text HTML (the shape the admin's Quill editor produces)   */
/* ------------------------------------------------------------------ */

const BR = Symbol("br");

// Inline content as a list of HTML strings and BR markers. `scope` holds the item of a .map() callback.
function inlineTokens(nodes, scope) {
	const out = [];
	for (const node of nodes) {
		if (node.type === "JSXText") {
			out.push(cleanJSXText(node.value));
		} else if (node.type === "JSXExpressionContainer") {
			const e = node.expression;
			if (e.type === "JSXEmptyExpression") continue;
			if (e.type === "MemberExpression" && scope && e.object.name in scope) {
				out.push(squash(scope[e.object.name][e.property.name]));
			} else {
				const value = evaluate(e);
				if (typeof value !== "string") throw new Error(`Unsupported expression in text: ${e.type}`);
				out.push(value);
			}
		} else if (isEl(node)) {
			const name = tagName(node);
			if (name === "br") {
				out.push(BR);
			} else if (name === "strong" || name === "b") {
				// keep a space typed just inside the tag, e.g. <b>Label: </b>text
				const raw = inlineTokens(node.children, scope)
					.map((t) => (t === BR ? " " : t))
					.join("");
				out.push(`${/^\s/.test(raw) ? " " : ""}<strong>${squash(raw)}</strong>${/\s$/.test(raw) ? " " : ""}`);
			} else if (name === "h3" || name === "h2") {
				// a heading set inline inside a list item, e.g. <h3 className="inline">31st January:</h3>
				out.push(` <strong>${inlineHtml(node.children, scope)}</strong> `);
			} else if (name === "p" || name === "span") {
				out.push(" ", ...inlineTokens(node.children, scope), " ");
			} else if (/^[A-Z]/.test(name)) {
				continue; // icon component
			} else {
				throw new Error(`Unsupported inline element <${name}>`);
			}
		}
	}
	return out;
}

const inlineHtml = (nodes, scope) =>
	squash(
		inlineTokens(nodes, scope)
			.map((t) => (t === BR ? " " : t))
			.join(""),
	);

// "a<br/><br/>b" -> <p>a</p><p><br></p><p>b</p>  (a blank line is an empty paragraph, as in Quill)
function paragraphs(nodes, scope, wrap = (s) => s) {
	const lines = [[]];
	for (const t of inlineTokens(nodes, scope)) {
		if (t === BR) lines.push([]);
		else lines[lines.length - 1].push(t);
	}
	const texts = lines.map((l) => squash(l.join("")));
	if (texts.length > 1 && !texts[texts.length - 1]) texts.pop(); // a trailing <br> does not add a line
	return texts.map((t) => (t ? `<p>${wrap(t)}</p>` : "<p><br></p>")).join("");
}

const isBold = (el) => hasCls(el, "font-semibold") || hasCls(el, "font-bold");
const bold = (s) => `<strong>${s}</strong>`;

// {[...].map((el) => <li>…</li>)} -> the returned element once per item
function expandMap(expr) {
	const isMap =
		expr.type === "CallExpression" &&
		expr.callee.type === "MemberExpression" &&
		expr.callee.property.name === "map" &&
		expr.callee.object.type === "ArrayExpression";
	if (!isMap) throw new Error(`Unsupported expression in content: ${expr.type}`);

	const fn = expr.arguments[0];
	const param = fn.params[0].name;
	const body = fn.body.type === "BlockStatement" ? fn.body.body.find((s) => s.type === "ReturnStatement").argument : fn.body;
	return evaluate(expr.callee.object).map((item) => ({ el: body, scope: { [param]: item } }));
}

function listHtml(ul, scope) {
	let before = "";
	const items = [];
	for (const child of ul.children) {
		if (child.type === "JSXExpressionContainer" && child.expression.type !== "JSXEmptyExpression") {
			for (const { el, scope: itemScope } of expandMap(child.expression)) items.push(inlineHtml(el.children, itemScope));
		} else if (isEl(child) && tagName(child) === "li") {
			items.push(inlineHtml(child.children, scope));
		} else if (isEl(child) && tagName(child) === "h3") {
			before += `<h3>${inlineHtml(child.children, scope)}</h3>`; // a heading placed inside the <ul>
		}
	}
	return `${before}<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
}

// Block-level content of a text column
function blockHtml(nodes, scope) {
	let html = "";
	for (const node of nodes) {
		if (!isEl(node)) continue;
		const name = tagName(node);
		if (name === "span" || name === "p") {
			html += paragraphs(node.children, scope, isBold(node) ? bold : undefined);
		} else if (name === "h2") {
			// a second gradient heading stays an h2; a plain bold line becomes an h3
			const tag = hasCls(node, "bg-clip-text") ? "h2" : "h3";
			html += `<${tag}>${inlineHtml(node.children, scope)}</${tag}>`;
		} else if (name === "h3") {
			html += `<h3>${inlineHtml(node.children, scope)}</h3>`;
		} else if (name === "ul") {
			html += listHtml(node, scope);
		} else if (name === "div") {
			html += blockHtml(node.children, scope);
		} else {
			throw new Error(`Unsupported block element <${name}>`);
		}
	}
	return html;
}

/* ------------------------------------------------------------------ */
/* components -> sections                                              */
/* ------------------------------------------------------------------ */

// The outermost <div> a component returns
function rootElement(ast) {
	const decl = ast.program.body.find((n) => n.type === "ExportDefaultDeclaration")?.declaration;
	let fn = decl;
	if (decl?.type === "Identifier") {
		// const X = forwardRef(function X() {…}); export default X
		const v = ast.program.body.flatMap((n) => (n.type === "VariableDeclaration" ? n.declarations : [])).find((d) => d.id.name === decl.name);
		fn = v.init.type === "CallExpression" ? v.init.arguments[0] : v.init;
	}
	let node = fn.body.body.find((s) => s.type === "ReturnStatement").argument;
	while (node.type === "JSXFragment") node = node.children.find(isEl);
	return node;
}

function stepsArray(ast, images) {
	for (const node of ast.program.body) {
		if (node.type !== "VariableDeclaration") continue;
		const d = node.declarations.find((x) => x.id.name === "steps");
		if (d) return evaluate(d.init, images);
	}
	return null;
}

const report = [];

function heroSection(ast, images) {
	const root = rootElement(ast);
	const h1 = find(root, (e) => tagName(e) === "h1");
	const body = elementChildren(find(root, (e) => elementChildren(e).includes(h1))).find((e) => tagName(e) === "span");
	const link = find(root, (e) => tagName(e) === "Link");
	// two pages use a <button> / <div onClick> that scrolls to the quote form
	const button = link || find(root, (e) => attr(e, "onClick") !== undefined);
	const image = find(root, (e) => tagName(e) === "Image");

	return {
		heading: inlineTokens(h1.children)
			.map((t) => (t === BR ? "\n" : t))
			.join("")
			.split("\n")
			.map(squash)
			.join("\n"),
		html: paragraphs(body.children),
		image: images[attr(image, "src").identifier],
		btnText: inlineHtml(button.children),
		btnLink: link ? attr(link, "href") : QUOTE_FORM_ANCHOR,
		btnAnimate: hasCls(button, "animate-bounce"),
	};
}

// heading + intro + a `steps` array: numbered steps, why-choose-us cards or the services list
function listSection(ast, images, source) {
	const root = rootElement(ast);
	const items = stepsArray(ast, images);
	const h2 = find(root, (e) => tagName(e) === "h2");
	const inner = find(root, (e) => elementChildren(e).includes(h2));
	const intro = elementChildren(inner).find((e) => tagName(e) === "span");
	const note = elementChildren(inner).find((e) => tagName(e) === "p");

	const usesSlider = /@splidejs\/react-splide/.test(source);
	const hasImages = items.some((i) => i.img);
	const hasLinks = items.some((i) => i.link);
	const hasTicks = /FaCheck|SingleSplide/.test(source);

	const base = {
		heading: inlineHtml(h2.children),
		description: intro ? inlineHtml(intro.children) : "",
	};

	if (hasImages && !hasLinks) {
		return {
			kind: "whyChooseUs",
			...base,
			items: items.map((i) => ({
				title: squash(i.title),
				// one card holds an intro line and a bullet list instead of plain text
				content:
					typeof i.content === "string"
						? squash(i.content)
						: `<p>${squash(i.content.head)}</p><ul>${i.content.ul.map((li) => `<li>${squash(li)}</li>`).join("")}</ul>`,
				image: i.img,
			})),
		};
	}

	if (hasTicks || hasLinks) {
		return {
			kind: "services",
			layout: hasLinks ? "cards" : usesSlider ? "slider" : "grid",
			...base,
			items: items.map((i) => ({
				title: squash(i.title),
				content: squash(i.content),
				...(hasLinks ? { image: i.img, link: i.link } : {}),
			})),
			note: note ? inlineHtml(note.children) : "",
		};
	}

	return {
		kind: "steps",
		...base,
		items: items.map((i) => ({ title: squash(i.title), content: squash(i.content) })),
	};
}

// One or more "text next to an image" blocks
function contentSections(ast, images) {
	const root = rootElement(ast);
	const isBlob = !!elementChildren(root).find((e) => hasCls(e, "blob"));
	const blocks = isBlob ? [root] : elementChildren(root);

	return blocks.map((block) => {
		const imageEl = find(block, (e) => tagName(e) === "Image");
		const h2 = find(block, (e) => tagName(e) === "h2");
		const columns = elementChildren(block);
		const imageCol = columns.find((c) => contains(c, imageEl));
		const textCol = columns.find((c) => contains(c, h2));

		let layout = "plain";
		if (isBlob) layout = "blob";
		else if (hasCls(block, "bg-slate-200/30") || hasCls(block, "shadow-md")) layout = "card";
		else if (hasCls(block, "border-b")) layout = "bordered";

		const width = classes(imageCol)
			.map((c) => c.match(/^w-\[(\d+)%\]$/))
			.find(Boolean);

		return {
			kind: "content",
			layout,
			heading: inlineHtml(h2.children),
			html: blockHtml(textCol.children.slice(textCol.children.indexOf(h2) + 1)),
			image: images[attr(imageEl, "src").identifier],
			imagePosition: columns.indexOf(imageCol) < columns.indexOf(textCol) ? "Left" : "Right",
			imageWidth: width ? Number(width[1]) : 30,
		};
	});
}

function extractPage(slug, dir, meta) {
	const pageDir = path.join(SRC_DIR, dir);
	const index = parseFile(path.join(pageDir, "index.jsx"));
	const { components } = readImports(index);

	// components in the order the page renders them (commented-out ones are not JSX elements)
	const order = findAll(rootElement(index), (e) => /^[A-Z]/.test(tagName(e)))
		.map(tagName)
		.filter((name) => !SHARED_COMPONENTS.includes(name));

	const doc = {
		slug,
		// admin label, e.g. "Sole Traders"
		title: slug
			.split("-")
			.map((w) => w.charAt(0).toUpperCase() + w.slice(1))
			.join(" "),
		disabled: false,
		metaTitle: meta.title || "",
		metaDescription: meta.description || "",
		keywords: meta.keywords || [],
		// two pages wrapped everything in Poppins
		font: hasCls(rootElement(index), "font-poppins") ? "poppins" : "default",
		HeroSection: null,
		sections: [],
	};

	for (const name of order) {
		const file = path.join(pageDir, `${components[name]}.jsx`);
		const source = fs.readFileSync(file, "utf8");
		const ast = parseFile(file);
		const { images } = readImports(ast);

		if (name === "Hero") {
			doc.HeroSection = heroSection(ast, images);
		} else if (stepsArray(ast, images)) {
			doc.sections.push(listSection(ast, images, source));
		} else {
			doc.sections.push(...contentSections(ast, images));
		}
	}

	report.push(
		`${slug}${doc.font === "poppins" ? " (Poppins)" : ""}\n    hero: button "${doc.HeroSection.btnText}" -> ${doc.HeroSection.btnLink}${doc.HeroSection.btnAnimate ? " (bounce)" : ""}, ${doc.HeroSection.image.url}\n` +
			doc.sections
				.map((s) =>
					s.kind === "content"
						? `    content/${s.layout} image ${s.imagePosition} ${s.imageWidth}% ${s.image.url}: ${s.heading}`
						: `    ${s.kind}${s.layout ? `/${s.layout}` : ""} (${s.items.length} items)${s.note ? " + note" : ""}: ${s.heading}`,
				)
				.join("\n"),
	);

	return doc;
}

/* ------------------------------------------------------------------ */

// `const staticMeta = {...}` in the route file
function readStaticMeta() {
	const ast = parseFile(META_FILE);
	for (const node of ast.program.body) {
		if (node.type !== "VariableDeclaration") continue;
		const d = node.declarations.find((x) => x.id.name === "staticMeta");
		if (d) return evaluate(d.init);
	}
	throw new Error(`staticMeta not found in ${path.relative(ROOT, META_FILE)}`);
}

const staticMeta = readStaticMeta();
const docs = [];
for (const [slug, dir] of Object.entries(PAGES)) {
	try {
		docs.push(extractPage(slug, dir, staticMeta[slug] || {}));
	} catch (err) {
		console.error(`✖ ${slug}: ${err.message}`);
		process.exitCode = 1;
	}
}

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(docs, null, "\t"));

console.log(`Extracted ${docs.length} of ${Object.keys(PAGES).length} pages -> ${path.relative(ROOT, OUT_FILE)}\n`);
console.log(report.join("\n\n"));
