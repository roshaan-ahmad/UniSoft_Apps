// Temporary Super Admin admin/admin plus the sample school. Local use only.
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User, School, ClassRoom, Student } from "../src/suite/models.mjs";
await mongoose.connect(process.env.MONGODB_URI);
try {
  await User.updateOne({ email: "admin" }, { name: "Super Admin", role: "superadmin", active: true, passwordHash: await bcrypt.hash("admin", 12) }, { upsert: true });
  if (!(await School.exists({ sample: true }))) {
    const adminId = new mongoose.Types.ObjectId();
    await School.create({ adminId, name: "Sample School", sample: true, planEnd: new Date(0) });
    const room = await ClassRoom.create({ adminId, name: "9", section: "A", session: "Sample" });
    await Student.insertMany(["Ali Raza", "Sara Khan", "Bilal Ahmed"].map((name, i) => ({ adminId, name, admissionNo: `DEMO-${i + 1}`, classId: room._id })));
  }
  console.log("Super Admin ready: admin / admin. Change it before going online.");
} finally { await mongoose.disconnect(); }
