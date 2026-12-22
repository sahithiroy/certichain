// Unit tests for the OCR field finder (requirement 6.9). No database or blockchain needed.
const test = require("node:test");
const assert = require("node:assert/strict");
const { parseFields } = require("../src/services/fieldParser");

const L = (...texts) => texts.map((text) => ({ text, confidence: 90 }));
const values = (lines) => Object.fromEntries(Object.entries(parseFields(lines)).map(([k, v]) => [k, v.value]));

test("grade sheet with two columns and OCR specks", () => {
  // Same layout and the same kind of OCR noise as a scanned university grade sheet (names are made up)
  const v = values(L(
    "JAWAHARLAL NEHRU TECHNOLOGICAL UNIVERSITY ANANTAPUR 74",
    "N CcGS No. : JpcG 001234 J",
    "\\ Candidate Name : RAVULA SR| LAKSHMI Admission No. ~~ :20191A0599 Regulation : R20 7",
    "NN Father's Name : RAVULA SRINIVAS. Year of Admission : 2020 Medium : ENGLISH 4",
    "Ni Mother's Name : RAVULA LATHA Year of Completion: 2024 Aadhaar No. : 123412341234 7,",
    "O Course : BACHELOR OF TECHNOLOGY aq",
    "Branch : COMPUTER SCIENCE AND ENGINEERING . A",
    "Result : First Class with Distinction",
  ));
  assert.equal(v.studentName, "Ravula Sri Lakshmi");
  assert.equal(v.studentId, "20191A0599");
  assert.equal(v.course, "Bachelor of Technology in Computer Science and Engineering");
  assert.equal(v.academicYear, "2020-2024");
  assert.equal(v.result, "First Class with Distinction");
});

test("a parent's name is never taken as the student's name", () => {
  const v = values(L("Father's Name : RAVULA SRINIVAS", "Name of the Student : RAVULA PRIYA"));
  assert.equal(v.studentName, "Ravula Priya");
});

test("'Year of Admission' is not a student ID", () => {
  const v = values(L("Year of Admission : 2020", "Roll No : 21CS045"));
  assert.equal(v.studentId, "21CS045");
});

test("classic certificate wording still works", () => {
  const v = values(L(
    "DEMO COLLEGE OF ENGINEERING",
    "This is to certify that",
    "Asha Verma",
    "Roll No: 21CS045",
    "has successfully completed the degree of Bachelor of Technology in Computer Science",
    "during the academic year 2021-2025 and secured First Class (CGPA 8.4)",
  ));
  assert.equal(v.studentName, "Asha Verma");
  assert.equal(v.studentId, "21CS045");
  assert.equal(v.course, "Bachelor of Technology in Computer Science");
  assert.equal(v.academicYear, "2021-2025");
  assert.equal(v.result, "First Class (CGPA 8.4)");
});

test("labelled fields on separate lines", () => {
  const v = values(L("Student Name: Kiran Rao", "Register No: 22MCA017", "Programme: MCA", "Year of passing: 2024", "CGPA: 9.1"));
  assert.equal(v.studentName, "Kiran Rao");
  assert.equal(v.studentId, "22MCA017");
  assert.equal(v.course, "MCA");
  assert.equal(v.academicYear, "2024");
  assert.equal(v.result, "CGPA 9.1");
});

test("a colon read as '1' before the year is ignored", () => {
  const v = values(L("Year of Admission 12021", "Year of Completion 12025"));
  assert.equal(v.academicYear, "2021-2025");
  assert.equal(values(L("Year of Admission 1999", "Year of Completion 2003")).academicYear, "1999-2003");
});
