import mongoose from "mongoose";

const ALLOWED_STATUSES = ["active", "inactive", "out_of_stock"];

export const validateProduct = (req, res, next) => {
  // Normalize multipart/form-data string fields
  for (const numField of ["price", "salePrice", "stock"]) {
    if (typeof req.body[numField] === "string" && req.body[numField].trim() !== "") {
      const parsed = Number(req.body[numField]);
      if (!Number.isNaN(parsed)) req.body[numField] = parsed;
    } else if (req.body[numField] === "") {
      delete req.body[numField];
    }
  }

  for (const boolField of ["isFeatured", "isTrending", "isBestSeller", "isSpecialDeal", "isRecommended"]) {
    if (typeof req.body[boolField] === "string") {
      if (req.body[boolField] === "true") req.body[boolField] = true;
      else if (req.body[boolField] === "false") req.body[boolField] = false;
    }
  }

  for (const jsonField of ["attributes", "images"]) {
    if (typeof req.body[jsonField] === "string") {
      if (req.body[jsonField].trim() === "") {
        delete req.body[jsonField];
      } else {
        try {
          req.body[jsonField] = JSON.parse(req.body[jsonField]);
        } catch {
          return res.status(400).json({
            status: "error",
            message: "Validation failed",
            errors: [`${jsonField} must be valid JSON.`],
          });
        }
      }
    }
  }

  const {
    name,
    description,
    category,
    subcategory,
    price,
    salePrice,
    images,
    SKU,
    stock,
    status,
    attributes,
  } = req.body;

  const errors = [];
  const isCreate = req.method === "POST";

  if (isCreate && (!name || typeof name !== "string" || !name.trim())) {
    errors.push("Product name is required.");
  } else if (name !== undefined && (typeof name !== "string" || !name.trim())) {
    errors.push("Product name must be a non-empty string.");
  }

  if (isCreate && (!description || typeof description !== "string" || !description.trim())) {
    errors.push("Product description is required.");
  } else if (description !== undefined && (typeof description !== "string" || !description.trim())) {
    errors.push("Product description must be a non-empty string.");
  }

  if (isCreate && !category) {
    errors.push("Product category is required.");
  } else if (category !== undefined && !mongoose.Types.ObjectId.isValid(category)) {
    errors.push("Category must be a valid ObjectId.");
  }

  if (req.body.subcategory === "" || req.body.subcategory === "null") {
    req.body.subcategory = null;
  }

  if (
    subcategory !== undefined &&
    subcategory !== null &&
    subcategory !== "" &&
    subcategory !== "null" &&
    !mongoose.Types.ObjectId.isValid(subcategory)
  ) {
    errors.push("Subcategory must be a valid ObjectId.");
  }

  if (isCreate && (price === undefined || typeof price !== "number" || price < 0)) {
    errors.push("Product price is required and must be a non-negative number.");
  } else if (price !== undefined && (typeof price !== "number" || price < 0)) {
    errors.push("Product price must be a non-negative number.");
  }

  if (salePrice !== undefined && salePrice !== null && (typeof salePrice !== "number" || salePrice < 0)) {
    errors.push("Sale price must be a non-negative number.");
  }

  if (
    price !== undefined &&
    salePrice !== undefined &&
    salePrice !== null &&
    typeof price === "number" &&
    typeof salePrice === "number" &&
    salePrice > price
  ) {
    errors.push("Sale price cannot be greater than regular price.");
  }

  if (images !== undefined && (!Array.isArray(images) || !images.every((img) => typeof img === "string"))) {
    errors.push("Images must be an array of strings.");
  }

  if (isCreate && (!SKU || typeof SKU !== "string" || !SKU.trim())) {
    errors.push("Product SKU is required.");
  } else if (SKU !== undefined && (typeof SKU !== "string" || !SKU.trim())) {
    errors.push("Product SKU must be a non-empty string.");
  }

  if (stock !== undefined && (typeof stock !== "number" || stock < 0)) {
    errors.push("Stock must be a non-negative number.");
  }

  if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${ALLOWED_STATUSES.join(", ")}.`);
  }

  // Attributes are optional, can be empty {}, and can contain any custom keys
  if (
    attributes !== undefined &&
    (typeof attributes !== "object" || attributes === null || Array.isArray(attributes))
  ) {
    errors.push("Attributes must be a plain object.");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      status: "error",
      message: "Validation failed",
      errors,
    });
  }

  next();
};
