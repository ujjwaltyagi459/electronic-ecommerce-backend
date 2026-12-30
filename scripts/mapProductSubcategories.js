import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Product from "../models/Product.js";
import Subcategory from "../models/Subcategory.js";

const isApply = process.argv.includes("--apply");

const matchSubcategory = (product, subcategories) => {
  const parentId = product.category?.toString();
  if (!parentId) return null;

  const candidates = subcategories.filter(
    (sub) => sub.parentCategory?.toString() === parentId
  );
  if (candidates.length === 0) return null;

  const haystack = [
    product.name,
    product.description,
    product.attributes?.furnitureType,
    product.attributes?.type,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  // Prefer exact/word boundary match, then substring match
  for (const sub of candidates) {
    const subName = sub.name.toLowerCase().trim();
    const regex = new RegExp(`\\b${subName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (regex.test(haystack)) return sub;
  }

  for (const sub of candidates) {
    const subName = sub.name.toLowerCase().trim();
    if (haystack.includes(subName)) return sub;
  }

  const KEYWORD_ALIASES = [
    { keyword: "television", target: "tv" },
    { keyword: "ceiling light", target: "led light" },
  ];

  for (const { keyword, target } of KEYWORD_ALIASES) {
    if (haystack.includes(keyword)) {
      const aliased = candidates.find((s) => s.name.toLowerCase().trim() === target);
      if (aliased) return aliased;
    }
  }

  return null;
};

const run = async () => {
  await connectDB();
  console.log(`Mode: ${isApply ? "APPLY (updating database)" : "DRY-RUN (no changes written)"}`);

  const [products, subcategories] = await Promise.all([
    Product.find().select("name description category subcategory attributes"),
    Subcategory.find().select("name slug parentCategory"),
  ]);

  const matched = [];
  const alreadyMapped = [];
  const unmatched = [];

  for (const product of products) {
    if (product.subcategory) {
      const existingSub = subcategories.find(
        (s) =>
          s._id.toString() === product.subcategory.toString() &&
          s.parentCategory?.toString() === product.category?.toString()
      );
      if (existingSub) {
        alreadyMapped.push({ id: product._id, name: product.name, subcategory: existingSub.name });
        continue;
      }
    }

    const sub = matchSubcategory(product, subcategories);
    if (sub) {
      matched.push({ product, sub });
      if (isApply) {
        await Product.updateOne({ _id: product._id }, { $set: { subcategory: sub._id } });
      }
    } else {
      unmatched.push({ id: product._id, name: product.name, category: product.category });
    }
  }

  console.log(`\nSummary:`);
  console.log(`- Total products: ${products.length}`);
  console.log(`- Already mapped (valid): ${alreadyMapped.length}`);
  console.log(`- ${isApply ? "Updated" : "Would update"}: ${matched.length}`);
  console.log(`- Unmatched: ${unmatched.length}`);

  if (matched.length > 0) {
    console.log(`\nMatched Products:`);
    for (const m of matched) {
      console.log(`  - ${m.product.name} (${m.product._id}) -> ${m.sub.name} (${m.sub._id})`);
    }
  }

  if (unmatched.length > 0) {
    console.log(`\nUnmatched Products:`);
    for (const u of unmatched) {
      console.log(`  - ${u.name} (${u.id}) [category: ${u.category}]`);
    }
  }

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error("Migration error:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
