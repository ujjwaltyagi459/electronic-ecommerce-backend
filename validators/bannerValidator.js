export const validateBanner = (req, res, next) => {
  if (typeof req.body.isActive === "string") {
    if (req.body.isActive === "true") req.body.isActive = true;
    else if (req.body.isActive === "false") req.body.isActive = false;
  }

  if (typeof req.body.displayOrder === "string" && req.body.displayOrder.trim() !== "") {
    const parsed = Number(req.body.displayOrder);
    if (!Number.isNaN(parsed)) req.body.displayOrder = parsed;
  } else if (req.body.displayOrder === "") {
    delete req.body.displayOrder;
  }

  const { isActive, displayOrder } = req.body;
  const errors = [];

  if (isActive !== undefined && typeof isActive !== "boolean") {
    errors.push("isActive must be a boolean.");
  }

  if (displayOrder !== undefined && typeof displayOrder !== "number") {
    errors.push("displayOrder must be a number.");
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
