export const validateAddress = (req, res, next) => {
  const requiredFields = ["fullName", "phone", "street", "city", "state", "postalCode", "country"];
  const errors = [];
  const isCreate = req.method === "POST";

  for (const field of requiredFields) {
    const val = req.body[field];
    if (isCreate && (!val || typeof val !== "string" || !val.trim())) {
      errors.push(`${field} is required.`);
    } else if (!isCreate && val !== undefined && (typeof val !== "string" || !val.trim())) {
      errors.push(`${field} must be a non-empty string.`);
    }
  }

  if (req.body.isDefault !== undefined && typeof req.body.isDefault !== "boolean") {
    errors.push("isDefault must be a boolean.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};
