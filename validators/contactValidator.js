export const validateContact = (req, res, next) => {
  const { fullName, email, phone, subject, message } = req.body;
  const errors = [];

  if (!fullName || typeof fullName !== "string" || !fullName.trim()) {
    errors.push("Full Name is required.");
  }

  if (!email || typeof email !== "string" || !email.includes("@")) {
    errors.push("A valid Email Address is required.");
  }

  if (!message || typeof message !== "string" || !message.trim()) {
    errors.push("Message is required.");
  }

  if (phone !== undefined && typeof phone !== "string") {
    errors.push("Phone Number must be a string.");
  }

  if (subject !== undefined && typeof subject !== "string") {
    errors.push("Subject must be a string.");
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
