import mongoose from "mongoose";
export function db() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing");
  globalThis.suiteDb ||= mongoose.connect(process.env.MONGODB_URI).catch((e) => { globalThis.suiteDb = null; throw e; });
  return globalThis.suiteDb;
}
