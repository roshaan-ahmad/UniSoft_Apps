import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User, School, ClassRoom, Student } from "../src/suite/models.mjs";

const { MONGODB_URI, SEED_PASSWORD } = process.env;
if (!MONGODB_URI || (SEED_PASSWORD || "").length < 10) throw new Error("Set MONGODB_URI and SEED_PASSWORD (10+ characters)");
await mongoose.connect(MONGODB_URI);
try {
  if (await User.countDocuments()) console.log("Users already exist. Nothing changed.");
  else {
    const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);
    const add = (role, email, name, adminId) => User.create({ role, email, name, adminId, passwordHash, active: true });
    await add("superadmin", "super@demo.pk", "Super Admin");
    for (const n of [1, 2]) {
      const admin = await add("admin", `admin${n}@demo.pk`, `Admin ${n}`);
      const planStart = new Date();
      await School.create({ adminId: admin._id, name: `Sample School ${n}`, planStart, planEnd: new Date(+planStart + 365 * 864e5) });
      const teacher = await add("teacher", `teacher${n}@demo.pk`, `Teacher ${n}`, admin._id);
      const room = await ClassRoom.create({ adminId: admin._id, name: "9", section: "A", session: "2026-27", classTeacherId: teacher._id });
      await Student.create({ adminId: admin._id, admissionNo: "S-001", name: `Sample Student ${n}`, classId: room._id });
    }
    console.log("Seeded.");
  }
} finally { await mongoose.disconnect(); }
