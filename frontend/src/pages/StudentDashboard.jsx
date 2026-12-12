import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  UserRound,
  BookOpen,
  Layers,
  ClipboardCheck,
  CalendarDays,
  GraduationCap,
  Clock3,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  XCircle,
  CircleHelp,
  Bell,
} from "lucide-react";

/*
  EduManage Student Dashboard
  --------------------------------
  Reads the same browser storage keys as the supplied teacher dashboard:
    edumanage.students
    edumanage.batches
    edumanage.attendance.v2
    edumanage.modules

  IMPORTANT:
  The teacher dashboard source does not define a student login/session ID.
  Pass the logged-in student's record ID as <StudentDashboard studentId="..." />.
  Alternatively, set localStorage["edumanage.currentStudentId"] after login.

  This localStorage version is a front-end prototype, not secure authentication.
  For production/multiple devices, replace storage reads with authenticated API calls.
*/

const STORAGE_KEYS = {
  students: "edumanage.students",
  batches: "edumanage.batches",
  attendance: "edumanage.attendance.v2",
  modules: "edumanage.modules",
  currentStudentId: "edumanage.currentStudentId",
};

const NAV_ITEMS = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: UserRound },
  { id: "course", label: "My Course", icon: BookOpen },
  { id: "batch", label: "My Batch", icon: Layers },
  { id: "modules", label: "My Modules", icon: GraduationCap },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
];

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function hourParts(hour) {
  return {
    hour: hour % 12 === 0 ? 12 : hour % 12,
    suffix: hour >= 12 ? "PM" : "AM",
  };
}

function slotLabel(start) {
  if (start === undefined || start === null || Number.isNaN(Number(start))) {
    return "Timing not set";
  }
  const a = hourParts(Number(start));
  const b = hourParts(Number(start) + 1);
  return a.suffix === b.suffix
    ? `${a.hour}:00 – ${b.hour}:00 ${b.suffix}`
    : `${a.hour}:00 ${a.suffix} – ${b.hour}:00 ${b.suffix}`;
}

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase() || "S";
}

function getModuleList(course, modulesByCourse, batches) {
  const saved = modulesByCourse?.[course];
  if (Array.isArray(saved) && saved.length) return saved;

  // The supplied teacher dashboard stores selected module names on each batch.
  return [...new Set(batches.flatMap((batch) => batch.modules || []))];
}

function StatCard({ title, value, note, icon: Icon, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </article>
  );
}

function EmptyPanel({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
      <CircleHelp className="mx-auto text-slate-400" size={28} />
      <h3 className="mt-3 font-semibold text-slate-800">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}

export default function StudentDashboard({ studentId: studentIdProp, onLogout }) {
  const [studentId, setStudentId] = useState(
    studentIdProp || readStorage(STORAGE_KEYS.currentStudentId, "")
  );
  const [students, setStudents] = useState(() => readStorage(STORAGE_KEYS.students, []));
  const [batches, setBatches] = useState(() => readStorage(STORAGE_KEYS.batches, []));
  const [attendance, setAttendance] = useState(() => readStorage(STORAGE_KEYS.attendance, {}));
  const [modulesByCourse, setModulesByCourse] = useState(() =>
    readStorage(STORAGE_KEYS.modules, {})
  );
  const [activeView, setActiveView] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Keep the dashboard in sync if the teacher updates localStorage in the same browser.
  useEffect(() => {
    const refresh = () => {
      setStudents(readStorage(STORAGE_KEYS.students, []));
      setBatches(readStorage(STORAGE_KEYS.batches, []));
      setAttendance(readStorage(STORAGE_KEYS.attendance, {}));
      setModulesByCourse(readStorage(STORAGE_KEYS.modules, {}));
      if (!studentIdProp) {
        setStudentId(readStorage(STORAGE_KEYS.currentStudentId, ""));
      }
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [studentIdProp]);

  useEffect(() => {
    if (studentIdProp) setStudentId(studentIdProp);
  }, [studentIdProp]);

  const student = useMemo(
    () => students.find((item) => String(item.id) === String(studentId)),
    [students, studentId]
  );

  const myBatches = useMemo(
    () => batches
      .filter((batch) => (batch.studentIds || []).some((id) => String(id) === String(studentId)))
      .sort((a, b) => Number(a.slot) - Number(b.slot)),
    [batches, studentId]
  );

  const myCourse = student?.course || myBatches[0]?.course || "";
  const myModules = useMemo(
    () => getModuleList(myCourse, modulesByCourse, myBatches),
    [myCourse, modulesByCourse, myBatches]
  );

  const attendanceRows = useMemo(() => {
    const rows = [];
    Object.entries(attendance || {}).forEach(([date, batchRecords]) => {
      myBatches.forEach((batch) => {
        const status = batchRecords?.[batch.id]?.[studentId];
        if (status === "present" || status === "absent") {
          rows.push({ date, batch, status });
        }
      });
    });
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  }, [attendance, myBatches, studentId]);

  const presentCount = attendanceRows.filter((row) => row.status === "present").length;
  const absentCount = attendanceRows.filter((row) => row.status === "absent").length;
  const totalMarked = presentCount + absentCount;
  const attendancePercent = totalMarked
    ? Math.round((presentCount / totalMarked) * 100)
    : 0;

  const currentTitle =
    NAV_ITEMS.find((item) => item.id === activeView)?.label || "Dashboard";

  function logout() {
    if (onLogout) {
      onLogout();
      return;
    }
    localStorage.removeItem(STORAGE_KEYS.currentStudentId);
    window.location.href = "/login";
  }

  function navigateTo(view) {
    setActiveView(view);
    setMobileMenuOpen(false);
  }

  if (!studentId) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-5">
        <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-7 text-center shadow-sm">
          <GraduationCap className="mx-auto text-blue-600" size={38} />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Student ID not found</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Pass the logged-in student's ID to this component, or set
            <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5">edumanage.currentStudentId</code>
            after login.
          </p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-5">
        <EmptyPanel
          title="Student record not found"
          description="The supplied student ID does not match a student in edumanage.students. Check the ID saved during login."
        />
      </div>
    );
  }

  const pageContent = () => {
    if (activeView === "overview") {
      return (
        <>
          <section className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 px-6 py-7 text-white sm:px-8">
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
            <div className="relative max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-widest">
                <GraduationCap size={14} /> STUDENT PORTAL
              </span>
              <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
                Welcome, {student.name.split(" ")[0]}!
              </h2>
              <p className="mt-2 text-sm leading-6 text-blue-100">
                Here is your course, batch and learning progress at a glance.
              </p>
              <div className="mt-5 flex flex-wrap gap-3 text-xs">
                <span className="rounded-lg bg-white/10 px-3 py-2">
                  Course: {myCourse || "Not assigned"}
                </span>
                <span className="rounded-lg bg-white/10 px-3 py-2">
                  {myBatches.length} assigned batch{myBatches.length === 1 ? "" : "es"}
                </span>
              </div>
            </div>
          </section>

          <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="My batches" value={myBatches.length} note="Assigned batches" icon={Layers} />
            <StatCard title="Total modules" value={myModules.length} note="Modules in your course/batch" icon={BookOpen} tone="violet" />
            <StatCard title="Present classes" value={presentCount} note="Recorded attendance" icon={CheckCircle2} tone="green" />
            <StatCard title="Attendance" value={`${attendancePercent}%`} note={`${totalMarked} marked class sessions`} icon={ClipboardCheck} tone="amber" />
          </section>

          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">My batch schedule</h3>
                  <p className="mt-1 text-xs text-slate-500">Your assigned course and class timing</p>
                </div>
                <button onClick={() => navigateTo("batch")} className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                  View all
                </button>
              </div>
              {myBatches.length ? (
                <div className="space-y-3">
                  {myBatches.map((batch) => (
                    <div key={batch.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4">
                      <div>
                        <p className="font-semibold text-slate-800">{batch.course}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {(batch.modules || []).join(", ") || "Modules not specified"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                        <Clock3 size={14} /> {slotLabel(batch.slot)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyPanel title="No batch assigned" description="Your batch details will appear here after the teacher assigns you to a batch." />
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">Attendance summary</h3>
              <p className="mt-1 text-xs text-slate-500">Based on recorded class sessions</p>
              <div className="mt-5 flex items-end gap-2">
                <span className="text-4xl font-bold text-slate-900">{attendancePercent}%</span>
                <span className="pb-1 text-xs text-slate-400">attendance</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${attendancePercent}%` }} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50 p-3">
                  <p className="text-xl font-bold text-emerald-700">{presentCount}</p>
                  <p className="text-xs text-emerald-700">Present</p>
                </div>
                <div className="rounded-xl bg-red-50 p-3">
                  <p className="text-xl font-bold text-red-700">{absentCount}</p>
                  <p className="text-xs text-red-700">Absent</p>
                </div>
              </div>
              <button onClick={() => navigateTo("attendance")} className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-700">
                View attendance history →
              </button>
            </section>
          </div>
        </>
      );
    }

    if (activeView === "profile") {
      return (
        <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-lg font-bold text-blue-700">
              {initials(student.name)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{student.name}</h2>
              <p className="mt-1 text-sm text-slate-500">Student profile</p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <ProfileField label="Student name" value={student.name} />
            <ProfileField label="Student number" value={student.phone} />
            <ProfileField label="Parent's number" value={student.parentPhone} />
            <ProfileField label="Course" value={student.course} />
            <ProfileField label="Student ID" value={student.id} />
          </div>
          <p className="mt-5 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-700">
            Contact your institute administrator if any profile information needs to be corrected.
          </p>
        </section>
      );
    }

    if (activeView === "course") {
      return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">My Course</h2>
          <p className="mt-1 text-sm text-slate-500">Course information assigned by your institute</p>
          {myCourse ? (
            <div className="mt-5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
                <BookOpen size={23} />
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">{myCourse}</h3>
              <p className="mt-1 text-sm text-slate-600">
                {myModules.length} module{myModules.length === 1 ? "" : "s"} listed
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {myBatches.map((batch) => (
                  <span key={batch.id} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {slotLabel(batch.slot)}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5"><EmptyPanel title="Course not assigned" description="Your course details will appear here once your enrollment is added." /></div>
          )}
        </section>
      );
    }

    if (activeView === "batch") {
      return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">My Batch</h2>
          <p className="mt-1 text-sm text-slate-500">Your assigned class groups and timings</p>
          {myBatches.length ? (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {myBatches.map((batch) => (
                <article key={batch.id} className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Course</p>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">{batch.course}</h3>
                    </div>
                    <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><Layers size={19} /></span>
                  </div>
                  <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                    <Clock3 size={16} /> {slotLabel(batch.slot)}
                  </p>
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-slate-500">Assigned modules</p>
                    <div className="flex flex-wrap gap-2">
                      {(batch.modules || []).length ? batch.modules.map((module) => (
                        <span key={module} className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700">{module}</span>
                      )) : <span className="text-xs text-slate-400">No modules listed</span>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-5"><EmptyPanel title="No batch assigned" description="Please contact your teacher or institute administrator for batch allocation." /></div>
          )}
        </section>
      );
    }

    if (activeView === "modules") {
      return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">My Modules</h2>
          <p className="mt-1 text-sm text-slate-500">Modules listed for your course and assigned batches</p>
          {myModules.length ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {myModules.map((module, index) => (
                <div key={`${module}-${index}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">{module}</p>
                    <p className="mt-0.5 text-xs text-slate-400">Course module</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5"><EmptyPanel title="No modules available" description="Your teacher has not added modules to your course or batch yet." /></div>
          )}
          <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            Module completion tracking is not stored by the current teacher dashboard. This page lists the modules assigned to your batch.
          </p>
        </section>
      );
    }

    if (activeView === "attendance") {
      return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Attendance History</h2>
              <p className="mt-1 text-sm text-slate-500">Your date-wise attendance from teacher records</p>
            </div>
            <span className="rounded-xl bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700">{attendancePercent}% overall</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-emerald-50 p-4"><p className="text-2xl font-bold text-emerald-700">{presentCount}</p><p className="text-xs text-emerald-700">Present</p></div>
            <div className="rounded-xl bg-red-50 p-4"><p className="text-2xl font-bold text-red-700">{absentCount}</p><p className="text-xs text-red-700">Absent</p></div>
            <div className="rounded-xl bg-slate-100 p-4"><p className="text-2xl font-bold text-slate-800">{totalMarked}</p><p className="text-xs text-slate-500">Marked sessions</p></div>
          </div>
          {attendanceRows.length ? (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead><tr className="border-y border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="py-3 pr-4">Date</th><th className="py-3 pr-4">Course / Batch</th><th className="py-3">Status</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {attendanceRows.map((row) => (
                    <tr key={`${row.date}-${row.batch.id}`}>
                      <td className="py-3.5 pr-4 text-sm text-slate-700">{formatDate(row.date)}</td>
                      <td className="py-3.5 pr-4 text-sm text-slate-600">{row.batch.course} · {slotLabel(row.batch.slot)}</td>
                      <td className="py-3.5">
                        {row.status === "present" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><CheckCircle2 size={13} /> Present</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"><XCircle size={13} /> Absent</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-5"><EmptyPanel title="No attendance records yet" description="Your attendance history will appear here after your teacher marks attendance for your batch." /></div>
          )}
        </section>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {mobileMenuOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 transition-transform lg:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-9 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <GraduationCap size={25} />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-800">
              EduManage
              <span className="mt-0.5 block text-[9px] font-semibold tracking-[2px] text-slate-400">STUDENT PORTAL</span>
            </span>
          </div>
          <button className="rounded-lg p-2 text-slate-400 lg:hidden" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu"><X size={19} /></button>
        </div>

        <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.8px] text-slate-400">MY LEARNING</p>
        <nav className="space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => navigateTo(id)}
              aria-current={activeView === id ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                activeView === id ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 p-4 text-white">
          <BookOpen size={19} className="mb-3" />
          <p className="text-sm font-semibold">Keep learning!</p>
          <p className="mt-1 text-xs leading-5 text-blue-100">Your course and attendance details are available here.</p>
        </div>
        <button onClick={logout} className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600">
          <LogOut size={18} /> Sign out
        </button>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu size={20} /></button>
            <div>
              <p className="text-[10px] font-bold tracking-[1.5px] text-blue-600">STUDENT WORKSPACE</p>
              <h1 className="text-base font-bold text-slate-800">{currentTitle}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs font-medium text-slate-500 sm:flex"><CalendarDays size={15} /> {new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date())}</span>
            <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" title="Notifications are not connected yet" aria-label="Notifications"><Bell size={18} /></button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{initials(student.name)}</div>
            <button onClick={logout} aria-label="Sign out" className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"><LogOut size={18} /></button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => navigateTo(id)} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${activeView === id ? "bg-blue-600 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200"}`}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
          {pageContent()}
          <p className="mt-6 text-center text-[11px] text-slate-400">EduManage Student Portal</p>
        </main>
      </div>
    </div>
  );
}

function ProfileField({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value || "Not provided"}</p>
    </div>
  );
}
