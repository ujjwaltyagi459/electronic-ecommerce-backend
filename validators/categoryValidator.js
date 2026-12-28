export const validateCategory = (req, res, next) => {
  if (typeof req.body.isActive === "string") {
    if (req.body.isActive === "true") req.body.isActive = true;
    else if (req.body.isActive === "false") req.body.isActive = false;
  }

  if (typeof req.body.customFields === "string") {
    try {
      req.body.customFields = JSON.parse(req.body.customFields);
    } catch {
      return res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: ["customFields must be a valid JSON array."],
      });
    }
  }

  const { name, isActive, customFields } = req.body;
  const errors = [];

  if (req.method === "POST" && (!name || typeof name !== "string" || !name.trim())) {
    errors.push("Category name is required and must be a non-empty string.");
  }

  if (req.method === "PUT" && name !== undefined && (typeof name !== "string" || !name.trim())) {
    errors.push("Category name must be a non-empty string.");
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    errors.push("isActive must be a boolean.");
  }

  if (customFields !== undefined && !Array.isArray(customFields)) {
    errors.push("customFields must be an array.");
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
