import { requireUser } from "../../../../suite/guard";
import { studentQuery } from "../../../../suite/students";
import { Student } from "../../../../suite/models.mjs";
import { csvCell } from "../../../../suite/rules.mjs";

export async function GET(request) {
  const ctx = await requireUser(["superadmin", "admin", "accountant", "teacher"]);
  const { where } = await studentQuery(ctx, Object.fromEntries(new URL(request.url).searchParams));
  const list = await Student.find(where).sort({ name: 1 }).lean();
  const rows = [["Admission no", "Name", "Roll no", "Guardian", "Phone", "Status"], ...list.map((s) => [s.admissionNo, s.name, s.rollNo, s.guardian?.name, s.guardian?.phone, s.status])];
  return new Response("\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="students.csv"' } });
}
