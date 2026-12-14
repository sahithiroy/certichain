import { Field } from "./ui";

export const EMPTY_CERT = { studentId: "", studentName: "", course: "", academicYear: "", result: "" };

/** The certificate details faculty enter (and admins correct). `errors` are per-field API messages. */
export default function CertificateFields({ value, onChange, errors = {}, disabled }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="form-grid">
      <Field label="Student ID" error={errors.studentId}>
        <input value={value.studentId} onChange={set("studentId")} disabled={disabled} required placeholder="e.g. 21CS045" />
      </Field>
      <Field label="Student name" error={errors.studentName}>
        <input value={value.studentName} onChange={set("studentName")} disabled={disabled} required />
      </Field>
      <Field label="Course" error={errors.course}>
        <input value={value.course} onChange={set("course")} disabled={disabled} required placeholder="e.g. B.Tech Computer Science" />
      </Field>
      <Field label="Academic year" error={errors.academicYear} hint="e.g. 2024 or 2021-2025">
        <input value={value.academicYear} onChange={set("academicYear")} disabled={disabled} required />
      </Field>
      <Field label="Result" error={errors.result} hint="e.g. First Class, CGPA 8.4">
        <input value={value.result} onChange={set("result")} disabled={disabled} required />
      </Field>
    </div>
  );
}
