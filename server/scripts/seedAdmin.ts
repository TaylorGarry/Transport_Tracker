import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database";
import { ROLES } from "../src/constants/access";
import { User } from "../src/models/User";

dotenv.config();

const required = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const seedAdmin = async (): Promise<void> => {
  await connectDatabase();

  const email = required("SUPER_ADMIN_EMAIL").toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      await existing.save();
      console.log(`SuperAdmin reactivated: ${email}`);
    } else {
      console.log(`SuperAdmin already exists: ${email}`);
    }
    return;
  }

  await User.create({
    name: process.env.SUPER_ADMIN_NAME ?? "System Admin",
    email,
    passwordHash: await bcrypt.hash(required("SUPER_ADMIN_PASSWORD"), 12),
    role: ROLES.SUPER_ADMIN,
    permissions: [],
    isActive: true,
  });

  console.log(`SuperAdmin created: ${email}`);
};

seedAdmin()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
