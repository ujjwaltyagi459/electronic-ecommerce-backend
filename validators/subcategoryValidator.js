import mongoose from "mongoose";

export const validateSubcategory = (req, res, next) => {
  if (typeof req.body.isActive === "string") {
    if (req.body.isActive === "true") req.body.isActive = true;
    else if (req.body.isActive === "false") req.body.isActive = false;
  }

  const { name, parentCategory, isActive } = req.body;
  const errors = [];
  const isCreate = req.method === "POST";

  if (isCreate && (!name || typeof name !== "string" || !name.trim())) {
    errors.push("Subcategory name is required.");
  } else if (!isCreate && name !== undefined && (typeof name !== "string" || !name.trim())) {
    errors.push("Subcategory name must be a non-empty string.");
  }

  if (isCreate && (!parentCategory || !mongoose.Types.ObjectId.isValid(parentCategory))) {
    errors.push("A valid parentCategory ObjectId is required.");
  } else if (
    !isCreate &&
    parentCategory !== undefined &&
    !mongoose.Types.ObjectId.isValid(parentCategory)
  ) {
    errors.push("parentCategory must be a valid ObjectId.");
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    errors.push("isActive must be a boolean.");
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
