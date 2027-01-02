import mongoose from "mongoose";
import { ROLES } from "./rules.mjs";
const { Schema, models, model } = mongoose;
const id = { type: Schema.Types.ObjectId, index: true };
const make = (name, fields, unique) => {
  // In dev the old model stays cached, so rebuild it when a field has been added (otherwise new fields are silently dropped)
  if (models[name]) {
    const old = models[name].schema;
    if (Object.keys(fields).every((k) => old.path(k) || old.nested[k])) return models[name];
    mongoose.deleteModel(name);
  }
  const s = new Schema({ ...fields, createdBy: id }, { timestamps: true });
  if (unique) s.index(unique, { unique: true });
  return model(name, s);
};
export const User = make("User", { name: { type: String, required: true }, email: { type: String, required: true, lowercase: true, trim: true, unique: true }, passwordHash: { type: String, required: true }, subjects: [String], photo: String, classes: [String], role: { type: String, enum: ROLES, required: true }, adminId: id, active: { type: Boolean, default: false }, blacklisted: { reason: String, by: Schema.Types.ObjectId, at: Date } });
export const School = make("School", { adminId: { ...id, required: true, unique: true }, name: String, planStart: Date, planEnd: Date, verified: { type: Boolean, default: false }, sample: Boolean, logo: String });
export const ClassRoom = make("ClassRoom", { adminId: { ...id, required: true }, name: String, section: String, session: String, classTeacherId: id }, { adminId: 1, session: 1, name: 1, section: 1 });
export const Student = make("Student", { adminId: { ...id, required: true }, admissionNo: { type: String, required: true, trim: true }, name: { type: String, required: true, trim: true }, dob: Date, guardian: { name: String, phone: String, relation: String }, classId: { ...id, required: true }, rollNo: String, photo: String, status: { type: String, enum: ["active", "left"], default: "active" }, userId: id, parentId: id }, { adminId: 1, admissionNo: 1 });
export const AuditLog = make("AuditLog", { adminId: id, actorId: id, action: String, entity: String, entityId: id });
const req = { ...id, required: true };
export const Attendance = make("Attendance", { adminId: req, studentId: req, date: String, status: { type: String, enum: ["present", "absent", "leave"] } }, { adminId: 1, studentId: 1, date: 1 });
export const Challan = make("Challan", { adminId: req, studentId: req, period: String, type: { type: String }, total: Number, paid: { type: Number, default: 0 }, dueDate: String, void: { reason: String, at: Date } }, { adminId: 1, studentId: 1, period: 1, type: 1 });
export const Payment = make("Payment", { adminId: req, challanId: req, amount: Number, method: String });
export const Record = make("Record", { adminId: req, kind: { type: String, index: true }, title: String, amount: Number, date: String, note: String, image: String, void: { reason: String, at: Date } });
export const Paper = make("Paper", { adminId: req, ownerId: req, key: Number, data: Object }, { adminId: 1, key: 1 });
export const PayRequest = make("PayRequest", { adminId: req, method: String, reference: String, amount: String, status: { type: String, default: "pending" } }, { method: 1, reference: 1 });
