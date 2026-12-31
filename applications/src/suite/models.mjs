import mongoose from "mongoose";
import { ROLES } from "./rules.mjs";
const { Schema, models, model } = mongoose;
const id = { type: Schema.Types.ObjectId, index: true };
const make = (name, fields, unique) => {
  if (models[name]) return models[name];
  const s = new Schema({ ...fields, createdBy: id }, { timestamps: true });
  if (unique) s.index(unique, { unique: true });
  return model(name, s);
};
export const User = make("User", { name: { type: String, required: true }, email: { type: String, required: true, lowercase: true, trim: true, unique: true }, passwordHash: { type: String, required: true }, role: { type: String, enum: ROLES, required: true }, adminId: id, active: { type: Boolean, default: false }, blacklisted: { reason: String, by: Schema.Types.ObjectId, at: Date } });
export const School = make("School", { adminId: { ...id, required: true, unique: true }, name: String, planStart: Date, planEnd: Date });
export const ClassRoom = make("ClassRoom", { adminId: { ...id, required: true }, name: String, section: String, session: String, classTeacherId: id }, { adminId: 1, session: 1, name: 1, section: 1 });
export const Student = make("Student", { adminId: { ...id, required: true }, admissionNo: { type: String, required: true, trim: true }, name: { type: String, required: true, trim: true }, dob: Date, guardian: { name: String, phone: String, relation: String }, classId: { ...id, required: true }, rollNo: String, status: { type: String, enum: ["active", "left"], default: "active" }, userId: id, parentId: id }, { adminId: 1, admissionNo: 1 });
export const AuditLog = make("AuditLog", { adminId: id, actorId: id, action: String, entity: String, entityId: id });
