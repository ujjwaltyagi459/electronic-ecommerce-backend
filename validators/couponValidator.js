export const validateCoupon = (req, res, next) => {
  const { code, discountType, discountValue, expiresAt } = req.body;
  const errors = [];
  const isCreate = req.method === "POST";

  if (isCreate && (!code || typeof code !== "string" || !code.trim())) {
    errors.push("Coupon code is required.");
  }

  if (isCreate && !["percentage", "fixed"].includes(discountType)) {
    errors.push("discountType must be 'percentage' or 'fixed'.");
  } else if (discountType !== undefined && !["percentage", "fixed"].includes(discountType)) {
    errors.push("discountType must be 'percentage' or 'fixed'.");
  }

  if (isCreate && (typeof discountValue !== "number" || discountValue < 0)) {
    errors.push("discountValue must be a non-negative number.");
  } else if (discountValue !== undefined && (typeof discountValue !== "number" || discountValue < 0)) {
    errors.push("discountValue must be a non-negative number.");
  }

  if (isCreate && (!expiresAt || Number.isNaN(Date.parse(expiresAt)))) {
    errors.push("A valid expiresAt date is required.");
  } else if (expiresAt !== undefined && Number.isNaN(Date.parse(expiresAt))) {
    errors.push("expiresAt must be a valid date.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};

export const validateApplyCoupon = (req, res, next) => {
  const { code, orderAmount } = req.body;
  const errors = [];

  if (!code || typeof code !== "string" || !code.trim()) {
    errors.push("Coupon code is required.");
  }

  if (orderAmount === undefined || typeof orderAmount !== "number" || orderAmount < 0) {
    errors.push("A valid non-negative orderAmount is required.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};
