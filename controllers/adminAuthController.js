import jwt from "jsonwebtoken";
import User from "../models/User.js";

const generateAdminTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId, role: "admin" }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
  });

  const refreshSecret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  const refreshToken = jwt.sign({ id: userId, role: "admin" }, refreshSecret, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  });

  return { accessToken, refreshToken };
};

const setAdminRefreshCookie = (res, refreshToken) => {
  res.cookie("adminRefreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// @desc    Admin login (role === "admin" only)
// @route   POST /api/v1/admin/auth/login
export const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        status: "error",
        message: "Invalid email or password",
      });
    }

    if (user.role !== "admin") {
      return res.status(403).json({
        status: "error",
        message: "Forbidden: Admin access only",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        status: "error",
        message: "Admin account is deactivated",
      });
    }

    const { accessToken, refreshToken } = generateAdminTokens(user._id);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    setAdminRefreshCookie(res, refreshToken);

    res.status(200).json({
      status: "ok",
      accessToken,
      refreshToken,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin logout
// @route   POST /api/v1/admin/auth/logout
export const adminLogout = async (req, res, next) => {
  try {
    const token = req.cookies?.adminRefreshToken || req.body?.refreshToken;
    if (token) {
      await User.findOneAndUpdate({ refreshToken: token, role: "admin" }, { $unset: { refreshToken: 1 } });
    }

    res.clearCookie("adminRefreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    res.status(200).json({
      status: "ok",
      message: "Admin logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin refresh access token
// @route   POST /api/v1/admin/auth/refresh-token
export const adminRefreshToken = async (req, res, next) => {
  try {
    const token = req.body?.refreshToken || req.cookies?.adminRefreshToken;
    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "Admin refresh token is required",
      });
    }

    const refreshSecret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
    let decoded;
    try {
      decoded = jwt.verify(token, refreshSecret);
    } catch {
      return res.status(401).json({
        status: "error",
        message: "Invalid or expired admin refresh token",
      });
    }

    const user = await User.findById(decoded.id).select("+refreshToken");
    if (!user || !user.isActive || user.role !== "admin" || user.refreshToken !== token) {
      return res.status(403).json({
        status: "error",
        message: "Invalid admin refresh token",
      });
    }

    const { accessToken, refreshToken: newRefreshToken } = generateAdminTokens(user._id);
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    setAdminRefreshCookie(res, newRefreshToken);

    res.status(200).json({
      status: "ok",
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get admin profile
// @route   GET /api/v1/admin/auth/profile
export const getAdminProfile = async (req, res) => {
  res.status(200).json({
    status: "ok",
    data: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      isActive: req.user.isActive,
      createdAt: req.user.createdAt,
    },
  });
};
