import mongoose from "mongoose";

for (const key of ["MONGODB_URI", "AUTH_SECRET", "SEED_PASSWORD"])
  console.log(key, process.env[key] ? "OK" : "MISSING");

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  const users = mongoose.connection.collection("users");
  console.log("Database OK:", mongoose.connection.name);
  console.log("Users:", await users.countDocuments());
  console.log("admin1:", (await users.findOne({ email: "admin1@demo.pk" })) ? "found" : "NOT FOUND");
} catch (e) {
  console.log("Database ERROR:", e.name, e.message);
} finally {
  await mongoose.disconnect();
}