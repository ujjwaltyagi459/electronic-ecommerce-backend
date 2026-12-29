export const validateTeamMember = (req, res, next) => {
  if (typeof req.body.isActive === "string") {
    if (req.body.isActive === "true") req.body.isActive = true;
    else if (req.body.isActive === "false") req.body.isActive = false;
  }

  const { name, designation, isActive } = req.body;
  const errors = [];
  const isCreate = req.method === "POST";

  if (isCreate && (!name || typeof name !== "string" || !name.trim())) {
    errors.push("Name is required and must be a non-empty string.");
  } else if (!isCreate && name !== undefined && (typeof name !== "string" || !name.trim())) {
    errors.push("Name must be a non-empty string.");
  }

  if (isCreate && (!designation || typeof designation !== "string" || !designation.trim())) {
    errors.push("Designation is required and must be a non-empty string.");
  } else if (
    !isCreate &&
    designation !== undefined &&
    (typeof designation !== "string" || !designation.trim())
  ) {
    errors.push("Designation must be a non-empty string.");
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
