export const validateCategory = (req, res, next) => {
  const { name, isActive } = req.body;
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

  if (errors.length > 0) {
    return res.status(400).json({
      status: "error",
      message: "Validation failed",
      errors,
    });
  }

  next();
};
