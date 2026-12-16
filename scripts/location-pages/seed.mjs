/**
 * Loads location-pages.seed.json (made by extract.mjs) into the LocationPage collection.
 *
 *   node --env-file=.env.local scripts/location-pages/seed.mjs [--force] [file]
 *
 * Pages whose slug already exists are skipped, so admin edits are never overwritten.
 * Pass --force to overwrite them with the seed data.
 */

import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

const args = process.argv.slice(2);
const force = args.includes("--force");
const file = path.resolve(
	process.cwd(),
	args.find((a) => !a.startsWith("--")) || "scripts/location-pages/location-pages.seed.json",
);

if (!process.env.MONGO_URI) {
	console.error("MONGO_URI is not set. Run with: node --env-file=.env.local scripts/location-pages/seed.mjs");
	process.exit(1);
}

const pages = JSON.parse(fs.readFileSync(file, "utf8"));

await mongoose.connect(process.env.MONGO_URI);
console.log(`Connected to database "${mongoose.connection.name}"`);

// Same collection as lib/Model/LocationPage (mongoose pluralises "LocationPage" to "locationpages")
const collection = mongoose.connection.collection("locationpages");
await collection.createIndex({ slug: 1 }, { unique: true });

let inserted = 0;
let updated = 0;
let skipped = 0;

for (const page of pages) {
	const now = new Date();
	const { slug, ...rest } = page;

	if (force) {
		const res = await collection.updateOne(
			{ slug },
			{ $set: { ...rest, updatedAt: now }, $setOnInsert: { slug, createdAt: now } },
			{ upsert: true },
		);
		if (res.upsertedCount) inserted++;
		else updated++;
	} else {
		const res = await collection.updateOne(
			{ slug },
			{ $setOnInsert: { slug, ...rest, createdAt: now, updatedAt: now } },
			{ upsert: true },
		);
		if (res.upsertedCount) inserted++;
		else skipped++;
	}
}

console.log(`Done: ${inserted} inserted, ${updated} overwritten, ${skipped} skipped (already existed).`);
await mongoose.disconnect();
