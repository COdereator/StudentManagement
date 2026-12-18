import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileUp,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import api from '../api/api.js'
import { courseModules } from "../courseModules.js";

const FULL_STACK_MODULES = ["HTML", "CSS", "JavaScript", "React", "Node.js", "MongoDB", "PHP", "MySQL"];

function defaultModules(course) {
  return /full[\s-]*stack/i.test(course) ? FULL_STACK_MODULES : [];
}

const batchTitle = (batch) =>
  batch.modules?.length ? `${batch.course} · ${batch.modules.join(", ")}` : batch.course;
const PHONE_RE = /^[0-9+\-\s]{10,15}$/;

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "students", label: "Students", icon: Users },
  { id: "add-student", label: "Add student", icon: UserPlus },
  { id: "batches", label: "Batches", icon: Layers },
  { id: "import", label: "Import a batch", icon: FileUp },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
];

const emptyForm = { name: "", email: "", phone: "", parentPhone: "", course: "" };

// Makes sure older saved records (with email/className) never break the page.
function normalizeStudent(student) {
  return {
    id: student.id ?? `${Date.now()}-${Math.random()}`,
    name: student.name ?? "",
    phone: student.phone ?? "",
    parentPhone: student.parentPhone ?? "",
    course: student.course ?? student.className ?? "",
  };
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const todayKey = () => dateKey(new Date());

// Batch timings: 1-hour slots from 8 AM to 9 PM (start hour 8 to 20)
const SLOT_HOURS = Array.from({ length: 13 }, (_, i) => 8 + i);

function hourParts(h) {
  return { hour: h % 12 === 0 ? 12 : h % 12, suffix: h >= 12 ? "PM" : "AM" };
}

function slotLabel(start) {
  const a = hourParts(start);
  const b = hourParts(start + 1);
  return a.suffix === b.suffix
    ? `${a.hour} – ${b.hour} ${b.suffix}`
    : `${a.hour} ${a.suffix} – ${b.hour} ${b.suffix}`;
}

// Students already placed in another batch at the same timing
function busyIdsFor(batches, slot, ignoreId) {
  if (slot === "" || slot === null) return new Set();
  return new Set(
    batches
      .filter((b) => b.id !== ignoreId && b.slot === Number(slot))
      .flatMap((b) => b.studentIds),
  );
}

function makeStudent({ name, phone, parentPhone, course }) {
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    name: name.trim(),
    phone: phone.trim(),
    parentPhone: parentPhone.trim(),
    course: course.trim(),
  };
}

const digits = (value) => String(value).replace(/\D/g, "");

function parseCsvRow(row) {
  const values = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < row.length; index += 1) {
    const character = row[index];
    if (character === '"' && row[index + 1] === '"' && quoted) {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      values.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }

  values.push(value.trim());
  return values;
}

// Columns: name, number, parent's number, course (header row optional)
function parseStudentCsv(input) {
  const rows = input
    .split(/\r?\n/)
    .map((row) => row.trim())
    .filter(Boolean)
    .map(parseCsvRow);

  if (!rows.length) return [];

  const header = rows[0].map((cell) => cell.toLowerCase());
  const find = (names) => header.findIndex((cell) => names.includes(cell));
  const hasHeader = header.includes("name");

  const nameIndex = hasHeader ? find(["name"]) : 0;
  const phoneIndex = hasHeader ? find(["number", "phone", "student number"]) : 1;
  const parentIndex = hasHeader
    ? find(["parent number", "parents number", "parent's number", "parent phone"])
    : 2;
  const courseIndex = hasHeader ? find(["course"]) : 3;
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const pick = (row, index) => (index >= 0 ? row[index] ?? "" : "");

  return dataRows.map((row) => ({
    name: pick(row, nameIndex),
    phone: pick(row, phoneIndex),
    parentPhone: pick(row, parentIndex),
    course: pick(row, courseIndex),
  }));
}

function formatToday() {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

function initials(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const avatarColors = [
  "bg-blue-100 text-blue-700",
  "bg-violet-100 text-violet-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
];


function Dashboard() {

  const navigate = useNavigate()

  useEffect(() => {
    getAllStudent();
  }, []);

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [batches, setBatches] = useState([]);
  const [modules, setModules] = useState({});
  const [activeView, setActiveView] = useState("batches");
  const [search, setSearch] = useState("");
  const [studentForm, setStudentForm] = useState(emptyForm);
  const [batchText, setBatchText] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Today's marks across all batches; a student in several batches can be "partial"
  const todayRecord = attendance[todayKey()] ?? {};
  const todayMarks = batches.flatMap((batch) =>
    Object.entries(todayRecord[batch.id] ?? {})
      .filter(([id]) => batch.studentIds.includes(id))
      .map(([id, status]) => ({ id, status })),
  );
  const todayAttendance = {};
  todayMarks.forEach(({ id, status }) => {
    const previous = todayAttendance[id];
    todayAttendance[id] = !previous || previous === status ? status : "partial";
  });
  const presentCount = todayMarks.filter((m) => m.status === "present").length;
  const absentCount = todayMarks.filter((m) => m.status === "absent").length;
  const markedCount = presentCount + absentCount;
  const attendanceRate = markedCount
    ? Math.round((presentCount / markedCount) * 100)
    : 0;

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      [student.name, student.phone, student.parentPhone, student.course]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [search, students]);

  function openView(id) {
    setActiveView(id);
    setError("");
    setNotice("");
  }

  const getAllStudent = async () => {
    try {
      const response = await api.get("/teacher/getAllStudents");
      setStudents(response.data.student);
      console.log(response.data.student);

      setNotice('Student fetched successfully')
    } catch (error) {
      setStudents([])
      setError("Error occured");
    }
  }

  async function addOneStudent(event) {
    event.preventDefault();
    setError("");

    if (!PHONE_RE.test(studentForm.phone.trim())) {
      setError("Enter a valid student number.");
      return;
    }
    if (!PHONE_RE.test(studentForm.parentPhone.trim())) {
      setError("Enter a valid parent's number.");
      return;
    }

    try {
      const { name, email, phone, parentPhone, course } = studentForm
      const response = await api.post("/teacher/addStudent", {
        name, email, phone, parentPhone, course
      });

      if (response.data.result) {
        setNotice(response.data.msg || "Student Added Successfully!");
        getAllStudent();
      } else {
        setError(response.data.msg || "Login failed. Please try again.");
      }
    } catch (error) {
      setError(
        error.response?.data?.msg ||
        error.message ||
        "Login failed. Please try again."
      );
    }

    setStudentForm(emptyForm);
  }

  function importStudents(event) {
    event.preventDefault();
    setError("");
    const rows = parseStudentCsv(batchText);
    if (!rows.length) {
      setError("Add at least one student row to import.");
      return;
    }

    const existing = new Set(students.map((s) => digits(s.phone)));
    const seen = new Set();
    const validRows = [];
    let skipped = 0;

    rows.forEach((row) => {
      const key = digits(row.phone);
      const valid =
        row.name.trim() &&
        row.course.trim() &&
        PHONE_RE.test(row.phone.trim()) &&
        PHONE_RE.test(row.parentPhone.trim()) &&
        !existing.has(key) &&
        !seen.has(key);

      if (valid) {
        seen.add(key);
        validRows.push(makeStudent(row));
      } else {
        skipped += 1;
      }
    });

    if (!validRows.length) {
      setError("No valid new students found. Check names, numbers, courses, and duplicates.");
      return;
    }

    setStudents((current) => [...current, ...validRows]);
    setBatchText("");
    setActiveView("students");
    setNotice(
      `${validRows.length} student${validRows.length === 1 ? "" : "s"} added${skipped ? `; ${skipped} row${skipped === 1 ? "" : "s"} skipped` : ""}.`,
    );
  }

  async function loadCsvFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Choose a .csv file to import.");
      event.target.value = "";
      return;
    }

    setError("");
    setBatchText(await file.text());
  }

  function exportRoster() {
    const rows = [
      ["Name", "Number", "Parent Number", "Course"],
      ...students.map(({ name, phone, parentPhone, course }) => [
        name,
        phone,
        parentPhone,
        course,
      ]),
    ];
    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "student-roster.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function logout() {
    navigate("/login");
  }

  const currentTitle =
    navigation.find((item) => item.id === activeView)?.label ?? "Overview";

  const setField = (key) => (value) =>
    setStudentForm((form) => ({ ...form, [key]: value }));

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <a href="/dashboard" className="mb-9 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
            <GraduationCap size={25} />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-800">
            EduManage
            <span className="mt-0.5 block text-[9px] font-semibold tracking-[2px] text-slate-400">
              STUDENT MANAGEMENT
            </span>
          </span>
        </a>

        <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.8px] text-slate-400">
          WORKSPACE
        </p>
        <nav className="space-y-1">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                openView(id);
              }}
              aria-current={activeView === id ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${activeView === id
                ? "bg-blue-50 text-blue-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
            >
              <Icon size={18} />
              {label}
              {id === "students" && students.length > 0 && (
                <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">
                  {students.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 p-4 text-white">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
            <BookOpen size={18} />
          </div>
          <p className="text-sm font-semibold">Your class, organized.</p>
          <p className="mt-1 text-xs leading-5 text-blue-100">
            Keep your student list and daily attendance in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      <div className="min-h-dvh lg:pl-64">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white lg:hidden">
              <GraduationCap size={21} />
            </span>
            <div>
              <p className="text-[10px] font-bold tracking-[1.5px] text-blue-600">
                TEACHER WORKSPACE
              </p>
              <h1 className="text-base font-bold text-slate-800">{currentTitle}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs font-medium text-slate-500 sm:flex">
              <CalendarDays size={15} />
              {formatToday()}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
              T
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 lg:hidden"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => openView(id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${activeView === id
                  ? "bg-blue-600 text-white"
                  : "bg-white text-slate-500 ring-1 ring-slate-200"
                  }`}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>

          {notice && (
            <div
              role="status"
              className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              <span className="flex items-center gap-2">
                <Check size={16} />
                {notice}
              </span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setNotice("")}
                className="rounded p-1 hover:bg-emerald-100"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {activeView === "overview" && (
            <>
              <section className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 px-6 py-7 text-white sm:px-8 sm:py-8">
                <div className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-2 -top-9 h-40 w-40 rounded-full border border-white/10" />
                <div className="relative z-10 max-w-2xl">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-widest">
                    <BookOpen size={13} />
                    YOUR CLASSROOM AT A GLANCE
                  </span>
                  <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                    Good morning, teacher.
                  </h2>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-blue-100">
                    Your student records, attendance, and class progress are all
                    in one place. Start by adding your students.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => openView("add-student")}
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
                    >
                      <Plus size={17} />
                      Add a student
                    </button>
                    <button
                      type="button"
                      onClick={() => openView("import")}
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                      <FileUp size={16} />
                      Import a batch
                    </button>
                  </div>
                </div>
              </section>

              <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total students"
                  value={students.length}
                  note="In your roster"
                  icon={Users}
                  color="blue"
                />
                <StatCard
                  title="Present today"
                  value={presentCount}
                  note={students.length ? `${markedCount} attendance marks` : "Add students to begin"}
                  icon={Check}
                  color="emerald"
                />
                <StatCard
                  title="Absent today"
                  value={absentCount}
                  note="Marked absent"
                  icon={ClipboardCheck}
                  color="amber"
                />
                <StatCard
                  title="Attendance rate"
                  value={`${attendanceRate}%`}
                  note={markedCount ? "Based on marked students" : "No attendance marked"}
                  icon={ArrowUpRight}
                  color="violet"
                />
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-800">
                      Recent students
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Your latest additions to the class roster
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openView("students")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    View roster
                    <ArrowUpRight size={14} />
                  </button>
                </div>
                {students.length ? (
                  <StudentTable
                    students={[...students].slice(-5).reverse()}
                    attendance={todayAttendance}
                  />
                ) : (
                  <EmptyState
                    title="Your roster is ready to grow"
                    description="Add a student or import a class list to get started."
                    action="Add your first student"
                    onAction={() => openView("add-student")}
                  />
                )}
              </section>
            </>
          )}

          {activeView === "students" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Student roster</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {students.length} student{students.length === 1 ? "" : "s"} in
                    your class
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportRoster}
                    disabled={!students.length}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowDownToLine size={15} />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => openView("add-student")}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                  >
                    <Plus size={15} />
                    Add student
                  </button>
                </div>
              </div>

              <label className="mb-5 flex max-w-md items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
                <Search size={17} className="shrink-0 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, number, or course..."
                  aria-label="Search students"
                  className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-400"
                />
              </label>

              {filteredStudents.length ? (
                <StudentTable
                  students={filteredStudents}
                  attendance={todayAttendance}
                />
              ) : students.length ? (
                <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  No students match “{search}”.
                </p>
              ) : (
                <EmptyState
                  title="No students yet"
                  description="Add students one at a time or import your class list in one go."
                  action="Add your first student"
                  onAction={() => openView("add-student")}
                />
              )}
            </section>
          )}

          {activeView === "add-student" && (
            <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-lg font-bold text-slate-800">Add a student</h2>
              <p className="mt-1 mb-5 text-sm text-slate-500">
                Add a student record to your class roster.
              </p>
              <form onSubmit={addOneStudent} className="space-y-4">
                <FormField
                  label="Full name"
                  name="student-name"
                  icon={User}
                  value={studentForm.name}
                  onChange={setField("name")}
                  placeholder="e.g. Maya Patel"
                  required
                />
                <FormField
                  label="Email"
                  name="student-name"
                  icon={User}
                  value={studentForm.email}
                  onChange={setField("email")}
                  placeholder="e.g. Maya Patel"
                  required
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Student number"
                    name="student-phone"
                    type="tel"
                    icon={Phone}
                    value={studentForm.phone}
                    onChange={setField("phone")}
                    placeholder="98765 43210"
                    required
                  />
                  <FormField
                    label="Parent's number"
                    name="parent-phone"
                    type="tel"
                    icon={Users}
                    value={studentForm.parentPhone}
                    onChange={setField("parentPhone")}
                    placeholder="98765 43211"
                    required
                  />
                </div>
                <FormField
                  label="Course"
                  name="student-course"
                  icon={BookOpen}
                  value={studentForm.course}
                  onChange={setField("course")}
                  placeholder="e.g. Data Analyst & Full Stack Web Development"
                  required
                />
                {error && <ErrorMessage>{error}</ErrorMessage>}
                <button
                  type="submit"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
                >
                  <Plus size={16} />
                  Add student
                </button>
              </form>
            </section>
          )}

          {activeView === "import" && (
            <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-lg font-bold text-slate-800">Import a batch</h2>
              <p className="mt-1 mb-5 text-sm text-slate-500">
                Upload a CSV file or paste student rows below.
              </p>
              <form onSubmit={importStudents} className="space-y-4">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-200 bg-blue-50/60 px-4 py-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-50">
                  <FileUp size={18} />
                  Choose a CSV file
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={loadCsvFile}
                    className="sr-only"
                  />
                </label>
                <div>
                  <label
                    htmlFor="batch-students"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Or paste CSV rows
                  </label>
                  <textarea
                    id="batch-students"
                    rows={7}
                    value={batchText}
                    onChange={(event) => setBatchText(event.target.value)}
                    placeholder={"Name,Number,Parent Number,Course\nAvery Chen,9876543210,9876543211,Class 10 Science"}
                    className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 font-mono text-xs leading-5 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  />
                  <p className="mt-1.5 text-[11px] leading-5 text-slate-400">
                    Columns: name, number, parent number, course. Rows with
                    invalid or duplicate numbers are skipped.
                  </p>
                </div>
                {error && <ErrorMessage>{error}</ErrorMessage>}
                <button
                  type="submit"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
                >
                  <FileUp size={15} />
                  Import students
                </button>
              </form>
            </section>
          )}

          {activeView === "batches" && (
            <BatchesView />
          )}

          {activeView === "attendance" && (
            <AttendanceView
              students={students}
              batches={batches}
              attendance={attendance}
              setAttendance={setAttendance}
              onAddBatch={() => openView("batches")}
            />
          )}

          <p className="mt-5 text-center text-[11px] text-slate-400">
            Student records are fetched from the server.
          </p>
        </main>
      </div>
    </div>
  );
}

const selectCls =
  "w-full min-w-0 bg-transparent py-2.5 text-sm text-slate-800 outline-none";

function SelectField({ label, name, icon: Icon, value, onChange, children }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </label>
      <div className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-3.5 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
        <Icon size={18} className="shrink-0 text-slate-400" />
        <select
          id={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={selectCls}
        >
          {children}
        </select>
      </div>
    </div>
  );
}

function BatchesView() {

  const [student, setStudent] = useState(null)
  const [email, setEmail] = useState('')
  const [course, setCourse] = useState('')

  const [form, setForm] = useState({
    module: '',
    batchName: '',
    startDate: '',
    endDate: '',
    timing: '',
    status: 'Ongoing'
  })

  const getStudent = async () => {
    if (email != '') {
      const response = await api.get('/teacher/getStudent', {
        params: { email }
      })
      setStudent(response.data.student);
      setCourse(response.data.student.courses[0]);
    }
  }

  const addBatch = async (e) => {
    e.preventDefault()
    form.module = !form.module ? courseModules[course][0] : form.module
    form.course = course
    form.studentId = student._id
    try {
      const response = await api.post('/teacher/addBatch', {
        form
      })
      console.log(response);
    } catch (error) {
      console.log("API ERROR:", error.response?.data);
    }
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Batch Management
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Manage your batches and student details.
          </p>
        </div>

      </div>

      {/* Batch Form UI */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

        <h3 className="text-lg font-bold text-slate-800 mb-5">
          Add New Batch
        </h3>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div className="relative">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Student Email
            </label>
            <input required
              type="text"
              placeholder="Enter email"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="absolute cursor-pointer right-0 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700" onClick={() => getStudent()}>Get</button>
          </div>

          {/* Batch Name */}

          {/* Course */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Course
            </label>
            <select className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              onChange={(e) => setCourse(e.target.value)} required
            >
              {(!student?.courses || student.courses.length === 0) ? (
                <option value="">Select Your Course</option>
              ) : (
                student.courses.map((item, index) => (
                  <option key={index} value={item} >
                    {item}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Module
            </label>
            <select className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" required onChange={(e) => {
              setForm({ ...form, module: e.target.value })
            }}>
              {(!courseModules[course] || courseModules[course].length === 0) ? (
                <option value="">Select Your Module</option>
              ) : (
                courseModules[course].map((item, index) => (
                  <option key={index} value={item} >
                    {item}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Student Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Batch Name
            </label>
            <input required
              type="text"
              placeholder="Enter batch name"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              onChange={(e) => setForm({ ...form, batchName: e.target.value })} />
          </div>


          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Start Date
            </label>
            <input required
              type="date"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Expected End Date
            </label>
            <input required
              type="date"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>

          {/* Timing */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Batch Timing
            </label>

            <select
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              onChange={(e) => setForm({ ...form, timing: e.target.value })} required>
              <option value="">Select Batch Timing</option>

              {Array.from({ length: 13 }, (_, i) => {
                const start = i + 8;
                const end = start + 1;

                const formatTime = (hour) => {
                  const period = hour >= 12 ? 'PM' : 'AM';
                  const formattedHour = hour > 12 ? hour - 12 : hour;

                  return `${formattedHour}:00 ${period}`;
                };

                return (
                  <option key={i} value={`${formatTime(start)} - ${formatTime(end)}`}>
                    {formatTime(start)} - {formatTime(end)}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Status
            </label>
            <select onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" value={form.status} required>
              <option value={'Ongoing'}>Ongoing</option>
              <option value={'Completed'}>Completed</option>
            </select>
          </div>

        </div>

        {/* Form Buttons */}
        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="button"
            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            onClick={addBatch}
          >
            Save Batch
          </button>
        </div>

      </section >

      {/* Batch List */}
      < section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" >

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              All Batches
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              View all your created batches.
            </p>
          </div>

          <input
            type="text"
            placeholder="Search batches..."
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[1100px] text-left">

            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Sr. No.</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Batch Name</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Course</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Student Name</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Start Date</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">End Date</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Timing</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Status</th>
                <th className="px-4 py-4 text-xs font-semibold text-slate-500">Actions</th>
              </tr>
            </thead>

            <tbody>

              {/* Sample Row 1 */}
              <tr className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-4 text-sm text-slate-600">01</td>
                <td className="px-4 py-4 text-sm font-semibold text-slate-800">Morning Batch A</td>
                <td className="px-4 py-4 text-sm text-slate-600">Tally</td>
                <td className="px-4 py-4 text-sm text-slate-600">Rahul Shah</td>
                <td className="px-4 py-4 text-sm text-slate-600">01 Dec 2026</td>
                <td className="px-4 py-4 text-sm text-slate-600">01 Mar 2027</td>
                <td className="px-4 py-4 text-sm text-slate-600">10 AM - 11 AM</td>
                <td className="px-4 py-4">
                  <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                    Ongoing
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex gap-2">
                    <button className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600">
                      Edit
                    </button>
                    <button className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>

              {/* Sample Row 2 */}
              <tr className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-4 text-sm text-slate-600">02</td>
                <td className="px-4 py-4 text-sm font-semibold text-slate-800">Evening Batch B</td>
                <td className="px-4 py-4 text-sm text-slate-600">Advanced Excel</td>
                <td className="px-4 py-4 text-sm text-slate-600">Amit Patel</td>
                <td className="px-4 py-4 text-sm text-slate-600">15 Dec 2026</td>
                <td className="px-4 py-4 text-sm text-slate-600">15 Mar 2027</td>
                <td className="px-4 py-4 text-sm text-slate-600">5 PM - 6 PM</td>
                <td className="px-4 py-4">
                  <span className="rounded-full bg-yellow-50 px-3 py-1.5 text-xs font-semibold text-yellow-700">
                    Upcoming
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex gap-2">
                    <button className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600">
                      Edit
                    </button>
                    <button className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>

              {/* Sample Row 3 */}
              <tr className="hover:bg-slate-50">
                <td className="px-4 py-4 text-sm text-slate-600">03</td>
                <td className="px-4 py-4 text-sm font-semibold text-slate-800">Weekend Batch C</td>
                <td className="px-4 py-4 text-sm text-slate-600">Graphic Designing</td>
                <td className="px-4 py-4 text-sm text-slate-600">Neha Shah</td>
                <td className="px-4 py-4 text-sm text-slate-600">01 Sep 2026</td>
                <td className="px-4 py-4 text-sm text-slate-600">01 Dec 2026</td>
                <td className="px-4 py-4 text-sm text-slate-600">11 AM - 1 PM</td>
                <td className="px-4 py-4">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                    Completed
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex gap-2">
                    <button className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600">
                      Edit
                    </button>
                    <button className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>

            </tbody>
          </table>

        </div>
      </section >

    </div >
  );
}


function Calendar({ selected, onSelect, marked }) {
  const [view, setView] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const today = todayKey();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells = [
    ...Array(view.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1)),
  ];
  const title = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(view);
  const move = (n) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  const onCurrentMonth = dateKey(view).slice(0, 7) === today.slice(0, 7);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => move(-1)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={onCurrentMonth}
            onClick={() => move(1)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i} className="py-1 text-[10px] font-bold text-slate-400">{d}</span>
        ))}
        {cells.map((date, i) => {
          if (!date) return <span key={`blank-${i}`} />;
          const key = dateKey(date);
          const isSelected = key === selected;
          const isToday = key === today;
          const future = key > today;
          return (
            <button
              key={key}
              type="button"
              disabled={future}
              aria-pressed={isSelected}
              aria-label={key}
              onClick={() => onSelect(key)}
              className={`relative flex h-10 items-center justify-center rounded-xl text-sm font-semibold transition ${isSelected
                ? "bg-blue-600 text-white"
                : isToday
                  ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                  : future
                    ? "cursor-not-allowed text-slate-300"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
            >
              {date.getDate()}
              {marked.has(key) && (
                <span className={`absolute bottom-1 h-1 w-1 rounded-full ${isSelected ? "bg-white" : "bg-emerald-500"}`} />
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Attendance was marked on this day
      </p>
    </div>
  );
}

function AttendanceView({ students, batches, attendance, setAttendance, onAddBatch }) {
  const today = todayKey();
  const [selected, setSelected] = useState(today);
  const [batchId, setBatchId] = useState("");

  const sorted = useMemo(() => [...batches].sort((a, b) => a.slot - b.slot), [batches]);
  const batch = sorted.find((b) => b.id === batchId) ?? sorted[0];
  const editable = selected === today;
  const record = (batch && attendance[selected]?.[batch.id]) || {};
  const members = batch
    ? batch.studentIds.map((id) => students.find((s) => s.id === id)).filter(Boolean)
    : [];
  const presentCount = members.filter((s) => record[s.id] === "present").length;
  const absentCount = members.filter((s) => record[s.id] === "absent").length;
  const marked = useMemo(
    () =>
      new Set(
        Object.keys(attendance).filter((date) =>
          Object.values(attendance[date] ?? {}).some((r) => Object.keys(r).length),
        ),
      ),
    [attendance],
  );

  const writeRecord = (next) =>
    setAttendance((current) => ({
      ...current,
      [today]: { ...current[today], [batch.id]: { ...current[today]?.[batch.id], ...next } },
    }));
  const setStatus = (studentId, status) => writeRecord({ [studentId]: status });
  const markAllPresent = () =>
    writeRecord(Object.fromEntries(members.map((s) => [s.id, "present"])));

  const heading = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${selected}T00:00:00`));

  if (!batches.length) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <EmptyState
          title="Create a batch to take attendance"
          description="Attendance is marked per batch, so set up a batch with its timing and students first."
          action="Create a batch"
          onAction={onAddBatch}
        />
      </section>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <Calendar selected={selected} onSelect={setSelected} marked={marked} />
      </section>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800">{heading}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {editable
                ? "Mark each student for today's batch."
                : "Past dates are view-only. You can mark attendance for today."}
            </p>
          </div>
          <div className="flex gap-2 text-xs font-semibold">
            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-700">{presentCount} present</span>
            <span className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{absentCount} absent</span>
          </div>
        </div>

        <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Batches">
          {sorted.map((b) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={b.id === batch.id}
              onClick={() => setBatchId(b.id)}
              className={`shrink-0 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${b.id === batch.id
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-blue-300"
                }`}
            >
              <span className="block">{slotLabel(b.slot)}</span>
              <span className={`block font-normal ${b.id === batch.id ? "text-blue-100" : "text-slate-400"}`}>
                {batchTitle(b)}
              </span>
            </button>
          ))}
        </div>

        {editable && members.length > 0 && (
          <button
            type="button"
            onClick={markAllPresent}
            className="mb-3 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
          >
            Mark all present
          </button>
        )}

        {members.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            This batch has no students. Add some from the Batches page.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {members.map((student, index) => {
              const status = record[student.id];
              return (
                <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarColors[index % avatarColors.length]}`}
                    >
                      {initials(student.name)}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{student.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{student.phone}</p>
                    </div>
                  </div>
                  {editable ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        aria-pressed={status === "present"}
                        onClick={() => setStatus(student.id, "present")}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${status === "present"
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        aria-pressed={status === "absent"}
                        onClick={() => setStatus(student.id, "absent")}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${status === "absent"
                          ? "bg-red-600 text-white"
                          : "bg-red-50 text-red-700 hover:bg-red-100"
                          }`}
                      >
                        Absent
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${status === "present"
                        ? "bg-emerald-50 text-emerald-700"
                        : status === "absent"
                          ? "bg-red-50 text-red-700"
                          : "bg-slate-100 text-slate-500"
                        }`}
                    >
                      {status ? status[0].toUpperCase() + status.slice(1) : "Not marked"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({ title, value, note, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold text-slate-500">{title}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${colors[color]}`}>
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-800">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-slate-400">{note}</p>
    </article>
  );
}

function StudentTable({ students, attendance }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left">
        <thead>
          <tr className="border-y border-slate-100 text-[10px] font-bold tracking-[1.2px] text-slate-400">
            <th className="py-3 pr-4">STUDENT</th>
            <th className="py-3 pr-4">COURSE</th>
            <th className="py-3 pr-4">NUMBER</th>
            <th className="py-3 pr-4">PARENT'S NUMBER</th>
            <th className="py-3 text-right">TODAY</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((student, index) => {
            const status = attendance[student.id];
            return (
              <tr key={student._id} className="transition hover:bg-slate-50/70">
                <td className="py-3.5 pr-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarColors[index % avatarColors.length]}`}
                    >
                      {initials(student.name)}
                    </span>
                    <span className="whitespace-nowrap text-sm font-semibold text-slate-800">
                      {student.name.toUpperCase()}
                    </span>
                  </div>
                </td>
                <td className="py-3.5 pr-4 text-sm text-slate-600">
                  {student.courses.join(', ') || "—"}
                </td>
                <td className="py-3.5 pr-4 text-sm text-slate-500">
                  {student.phone || "—"}
                </td>
                <td className="py-3.5 pr-4 text-sm text-slate-500">
                  {student.parentPhone || "—"}
                </td>
                <td className="py-3.5 text-right">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${status === "present"
                      ? "bg-emerald-50 text-emerald-700"
                      : status === "absent"
                        ? "bg-red-50 text-red-700"
                        : status === "partial"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                  >
                    {status ? status[0].toUpperCase() + status.slice(1) : "Not marked"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({ title, description, action, onAction }) {
  return (
    <div className="flex flex-col items-center px-4 py-9 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <Users size={22} />
      </span>
      <h3 className="mt-3 text-sm font-bold text-slate-800">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
        {description}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
      >
        {action}
      </button>
    </div>
  );
}

function FormField({
  label,
  name,
  type = "text",
  icon: Icon,
  value,
  onChange,
  placeholder,
  required = false,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block text-xs font-semibold text-slate-700"
      >
        {label}
      </label>
      <div className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-3.5 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
        {Icon && <Icon size={18} className="shrink-0 text-slate-400" />}
        <input
          id={name}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          className="w-full min-w-0 bg-transparent py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
      </div>
    </div>
  );
}

function ErrorMessage({ children }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">
      {children}
    </p>
  );
}

export default Dashboard;