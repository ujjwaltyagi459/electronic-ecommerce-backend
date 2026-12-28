export const validateReview = (req, res, next) => {
  const { rating, comment } = req.body;
  const errors = [];
  const isCreate = req.method === "POST";

  if (isCreate && (rating === undefined || typeof rating !== "number" || rating < 1 || rating > 5)) {
    errors.push("Rating is required and must be between 1 and 5.");
  } else if (rating !== undefined && (typeof rating !== "number" || rating < 1 || rating > 5)) {
    errors.push("Rating must be between 1 and 5.");
  }

  if (comment !== undefined && typeof comment !== "string") {
    errors.push("Comment must be a string.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};
