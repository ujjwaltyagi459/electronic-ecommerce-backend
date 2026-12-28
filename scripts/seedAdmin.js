import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

const seedAdmin = async () => {
  await connectDB();

  const existingAdmin = await User.findOne({ role: "admin" });
  if (existingAdmin) {
    console.error("Admin account already exists. Creation of additional admin accounts is rejected.");
    await mongoose.disconnect();
    process.exit(1);
  }

  const name = process.env.ADMIN_NAME || "Store Admin";
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env to seed the admin account.");
    await mongoose.disconnect();
    process.exit(1);
  }

  const admin = await User.create({
    name,
    email,
    password,
    role: "admin",
    isActive: true,
  });

  console.log(`Admin account created successfully: ${admin.email}`);
  await mongoose.disconnect();
  process.exit(0);
};

seedAdmin().catch(async (err) => {
  console.error(`Seed admin failed: ${err.message}`);
  await mongoose.disconnect();
  process.exit(1);
});
