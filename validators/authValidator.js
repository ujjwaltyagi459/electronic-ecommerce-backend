export const validateRegister = (req, res, next) => {
  const { name, email, phone, password } = req.body;
  const errors = [];

  if (!name || typeof name !== "string" || !name.trim()) {
    errors.push("Name is required.");
  }

  if (!email || typeof email !== "string" || !email.includes("@")) {
    errors.push("A valid email is required.");
  }

  if (phone !== undefined && typeof phone !== "string") {
    errors.push("Phone number must be a string.");
  }

  if (!password || typeof password !== "string" || password.length < 6) {
    errors.push("Password is required and must be at least 6 characters.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== "string") {
    errors.push("Email is required.");
  }

  if (!password || typeof password !== "string") {
    errors.push("Password is required.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};

export const validateUpdateProfile = (req, res, next) => {
  const { name, email, phone } = req.body;
  const errors = [];

  if (name !== undefined && (typeof name !== "string" || !name.trim())) {
    errors.push("Name must be a non-empty string.");
  }

  if (email !== undefined && (typeof email !== "string" || !email.includes("@"))) {
    errors.push("Email must be valid.");
  }

  if (phone !== undefined && typeof phone !== "string") {
    errors.push("Phone number must be a string.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};

export const validateChangePassword = (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const errors = [];

  if (!currentPassword || typeof currentPassword !== "string") {
    errors.push("Current password is required.");
  }

  if (!newPassword || typeof newPassword !== "string" || newPassword.length < 6) {
    errors.push("New password is required and must be at least 6 characters.");
  }

  if (errors.length > 0) {
    return res.status(400).json({ status: "error", message: "Validation failed", errors });
  }

  next();
};
