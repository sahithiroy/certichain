// Unit tests for submission field validation. Impossible values are refused, not just flagged.
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateFields } = require("../src/services/certificates");

const ok = { studentId: "21CS045", studentName: "Asha Rao", course: "B.Tech Computer Science", academicYear: "2021-2025", result: "First Class" };

test("an academic year that ends before it starts is refused", () => {
  assert.throws(() => validateFields({ ...ok, academicYear: "2019-2018" }), (err) => {
    assert.equal(err.status, 400);
    assert.match(err.details.academicYear, /end year \(2018\) is before the start year \(2019\)/);
    assert.equal(err.message, err.details.academicYear);
    return true;
  });
  assert.throws(() => validateFields({ ...ok, academicYear: "2021-19" }), /end year \(2019\)/);
});

test("valid academic years are accepted", () => {
  for (const y of ["2024", "2021-2025", "2021-25", "2024-2024", "2023/2024"])
    assert.equal(validateFields({ ...ok, academicYear: y }).academicYear, y);
});

test("several wrong fields give one summary message and a message per field", () => {
  assert.throws(() => validateFields({ ...ok, studentName: "", academicYear: "2020-2010" }), (err) => {
    assert.equal(err.message, "Please correct the highlighted fields");
    assert.deepEqual(Object.keys(err.details).sort(), ["academicYear", "studentName"]);
    return true;
  });
});
