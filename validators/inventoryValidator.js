export const validateInventoryUpdate = (req, res, next) => {
  const { stock, adjustment } = req.body;

  if (stock === undefined && adjustment === undefined) {
    return res.status(400).json({
      status: "error",
      message: "Either stock or adjustment is required.",
    });
  }

  if (stock !== undefined && (typeof stock !== "number" || stock < 0)) {
    return res.status(400).json({
      status: "error",
      message: "stock must be a non-negative number.",
    });
  }

  if (adjustment !== undefined && typeof adjustment !== "number") {
    return res.status(400).json({
      status: "error",
      message: "adjustment must be a number.",
    });
  }

  next();
};
