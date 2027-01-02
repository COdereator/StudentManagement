import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardCheck,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Phone,
  Plus,
  Search,
  User,
  UserPlus,
  Users,
  X,
  ChartNoAxesCombined
} from "lucide-react";
import api from '../api/api.js'
import { courseModules } from "../courseModules.js";


const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "students", label: "Students", icon: Users },
  { id: "add-student", label: "Add student", icon: UserPlus },
  { id: "batches", label: "Batches", icon: Layers },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
  { id: "report", label: "Report", icon: ChartNoAxesCombined },
];

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

const emptyForm = { name: "", email: "", phone: "", parentPhone: "", course: "" };

const avatarColors = [
  "bg-blue-100 text-blue-700",
  "bg-violet-100 text-violet-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
];

function Dashboard() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [batches, setBatches] = useState([])
  const [batch, setBatch] = useState([])
  const [activeView, setActiveView] = useState("report");
  const [search, setSearch] = useState("");
  const [studentForm, setStudentForm] = useState(emptyForm);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const getAllBatches = async () => {
    try {
      const response = await api.get('/teacher/getAllStudentWithBatches');
      if (response.data.result) {
        setBatches(response.data.batches);
      }
    } catch (error) {
      console.log("API ERROR:", error.response?.data);
      setBatches([])
    }
  }

  const getBatch = async () => {
    try {
      const response = await api.get('/teacher/getAllBatches');
      if (response.data.result) {
        setBatch(response.data.batch)
      }
    } catch (error) {
      console.log("API ERROR:", error.response?.data);
    }
  }

  const getAttendance = async () => {
    try {
      const response = await api.get('/teacher/getAttendance')
      if (response.data.result) {
        setAttendance(response.data.attendance)
        setNotice('Attendance Fetched Success')
      }
    } catch (error) {
      console.log(error)
      setError('Error Occured')
    }
  }

  useEffect(() => {
    getAllStudent();
    getAllBatches();
    getAttendance();
    getBatch();
  }, []);

  // Search and filter students
  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter((student) =>
      [
        student.name,
        student.phone,
        student.parentPhone,
        student.course,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [search, students]);

  // Change active view
  function openView(id) {
    setActiveView(id);
    setError("");
    setNotice("");
  }

  // Get all students
  const getAllStudent = async () => {
    try {
      const response = await api.get("/teacher/getAllStudents");
      setStudents(response.data.student || []);
      setNotice("Student fetched successfully");
    } catch (error) {
      setStudents([]);
      setError("Error occurred while fetching students");
    }
  };

  // Add student
  async function addOneStudent(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    try {
      const {
        name,
        email,
        phone,
        parentPhone,
        course,
      } = studentForm;

      const response = await api.post("/teacher/addStudent", {
        name,
        email,
        phone,
        parentPhone,
        course,
      });

      if (response.data.result) {
        setNotice(
          response.data.msg || "Student Added Successfully!"
        );

        setStudentForm(emptyForm);

        await getAllStudent();
      } else {
        setError(
          response.data.msg || "Unable to add student."
        );
      }
    } catch (error) {
      setError(
        error.response?.data?.msg ||
        error.message ||
        "Unable to add student."
      );
    }
  }

  // Update student form
  const setField = (key) => (value) =>
    setStudentForm((form) => ({
      ...form,
      [key]: value,
    }));

  // Logout
  function logout() {
    navigate("/login");
  }

  useEffect(() => {
    if (!notice && !error) return;

    const timer = setTimeout(() => {
      setNotice("");
      setError("");
    }, 2000);

    return () => clearTimeout(timer);
  }, [notice, error]);

  const currentTitle =
    navigation.find((item) => item.id === activeView)?.label ??
    "Overview";

  const totalStudents = students.length

  const presentToday = attendance.flatMap((item) => item.students).filter(
    (item) => item.status == 'Present'
  ).length

  const absentToday = attendance.flatMap((item) => item.students).filter(
    (student) => student.status === "Absent"
  ).length;

  const notMarked = totalStudents - presentToday - absentToday

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-800">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">

        <a href="/dashboard" className="mb-9 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <GraduationCap size={25} />
          </span>

          <span className="text-lg font-bold">
            EduManage
            <span className="mt-0.5 block text-[9px] font-semibold tracking-[2px] text-slate-400">
              STUDENT MANAGEMENT
            </span>
          </span>
        </a>

        <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-slate-400">
          WORKSPACE
        </p>

        <nav className="space-y-1">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => openView(id)}
              aria-current={activeView === id ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${activeView === id
                ? "bg-blue-50 text-blue-700"
                : "text-slate-500 hover:bg-slate-50"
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

        <button
          type="button"
          onClick={logout}
          className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      {/* Main Content */}
      <div className="min-h-dvh lg:pl-64">

        {/* Header */}
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">

          <div>
            <p className="text-[10px] font-bold tracking-widest text-blue-600">
              TEACHER WORKSPACE
            </p>

            <h1 className="text-base font-bold">
              {currentTitle}
            </h1>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 lg:hidden"
          >
            <LogOut size={18} />
          </button>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">

          {/* Mobile Navigation */}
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

          {/* Success Message */}
          {notice && (
            <div
              role="status"
              className="fixed inset-x-0 bottom-4 z-[100]
              mx-auto
              flex w-[calc(100%-2rem)] max-w-2xl
              items-center justify-between gap-3
              rounded-xl border border-emerald-200
              bg-emerald-50
              px-3 py-3 sm:px-4 sm:py-3
              text-sm text-emerald-800
              shadow-lg
              transition-all duration-300 ease-in-out
              sm:bottom-6"
            >
              <span>{notice}</span>

              <button
                type="button"
                onClick={() => setNotice("")}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div
              role="status"
              className="fixed inset-x-0 bottom-4 z-[100]
              mx-auto
              flex w-[calc(100%-2rem)] max-w-2xl
              items-center justify-between gap-3
              rounded-xl border border-red-200 bg-red-50
              px-3 py-3 sm:px-4 sm:py-3
              text-sm text-red-800
              shadow-lg
              transition-all duration-300 ease-in-out
              sm:bottom-6"
            >
              {error}
            </div>
          )}

          {/* OVERVIEW */}
          {activeView === "overview" && (
            <>
              {/* Welcome Banner */}
              <section className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600 px-6 py-8 text-white sm:px-8">
                <div className="relative z-10">
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-widest">
                    YOUR CLASSROOM AT A GLANCE
                  </span>

                  <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
                    Good morning, teacher.
                  </h2>

                  <p className="mt-2 max-w-lg text-sm text-blue-100">
                    Manage your students, attendance, and classroom
                    activities from one place.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      onClick={() => openView("add-student")}
                      className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      <Plus size={16} className="mr-2 inline" />
                      Add a student
                    </button>

                    <button
                      onClick={() => openView("students")}
                      className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
                    >
                      View students
                    </button>
                  </div>
                </div>
              </section>

              {/* Statistics Cards - Static UI */}
              <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                  title="Total Students"
                  value={totalStudents}
                  note="Registered students"
                  icon={Users}
                  color="blue"
                />

                <StatCard
                  title="Present Today"
                  value={presentToday}
                  note="Students present"
                  icon={Check}
                  color="emerald"
                />

                <StatCard
                  title="Absent Today"
                  value={absentToday}
                  note="Students absent"
                  icon={ClipboardCheck}
                  color="amber"
                />

                <StatCard
                  title="Not Marked"
                  value={notMarked}
                  note="Not Marked"
                  icon={ArrowUpRight}
                  color="violet"
                />

              </section>

              {/* Recent Students */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-800">
                      Recent Students
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Latest students added to your classroom
                    </p>
                  </div>

                  <button
                    onClick={() => openView("students")}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    View all
                    <ArrowUpRight size={14} className="ml-1 inline" />
                  </button>
                </div>

                {students.length ? (
                  <StudentTable
                    students={[...students].slice(-5).reverse()}
                    attendance={attendance}
                  />
                ) : (
                  <EmptyState
                    title="Your roster is ready to grow"
                    description="Add your first student to get started."
                    action="Add student"
                    onAction={() => openView("add-student")}
                  />
                )}

              </section>
            </>
          )}

          {/* STUDENTS */}
          {activeView === "students" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">
                    Student roster
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {students.length} students in your class
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openView("add-student")}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white"
                >
                  <Plus size={15} className="inline mr-1" />
                  Add student
                </button>
              </div>

              {/* Student Search */}
              <label className="mb-5 flex max-w-md items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 focus-within:border-blue-500">
                <Search size={17} className="text-slate-400" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, number, or course..."
                  aria-label="Search students"
                  className="w-full bg-transparent py-2.5 text-sm outline-none"
                />
              </label>

              {filteredStudents.length ? (
                <StudentTable
                  students={filteredStudents}
                  attendance={attendance}
                />
              ) : students.length ? (
                <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  No students match "{search}".
                </p>
              ) : (
                <EmptyState
                  title="No students yet"
                  description="Add your first student."
                  action="Add student"
                  onAction={() => openView("add-student")}
                />
              )}

            </section>
          )}

          {/* ADD STUDENT */}
          {activeView === "add-student" && (
            <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

              <h2 className="text-lg font-bold">
                Add a student
              </h2>

              <p className="mb-5 mt-1 text-sm text-slate-500">
                Add a student record to your class roster.
              </p>

              <form
                onSubmit={addOneStudent}
                className="space-y-4"
              >
                <FormField
                  label="Full name"
                  name="student-name"
                  icon={User}
                  value={studentForm.name}
                  onChange={setField("name")}
                  placeholder="Enter student name"
                  required
                />

                <FormField
                  label="Email"
                  name="student-email"
                  icon={User}
                  value={studentForm.email}
                  onChange={setField("email")}
                  placeholder="Enter email"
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
                  placeholder="Enter course"
                  required
                />

                <button
                  type="submit"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Plus size={16} />
                  Add student
                </button>
              </form>
            </section>
          )}

          {/* BATCHES */}
          {activeView === "batches" && (
            <BatchesView
              batches={batches}
              batch={batch}
              setNotice={setNotice}
              setError={setError}
            />
          )}

          {/* ATTENDANCE */}
          {activeView === "attendance" && (
            <AttendanceView
              attendance={attendance}
              students={students}
              batch={batch}
              setNotice={setNotice}
              setError={setError}
            />
          )}

          {activeView === "report" && (
            <StudentReport
              students={students}
              attendance={attendance}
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


function StudentReport({ students, attendance }) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("January 2027");
  const [email, setEmail] = useState('')

  // const student = students.find((item) => item.email == email);
  const student = students[3]

  const getStudentStatus = (studentId) => {
    
    const attend = attendance.flatMap((item) => item.students);
    const data = attend.filter((item) => item.studentId == studentId)
    console.log(data)
    return studentId;
  };

  getStudentStatus(student?._id)

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-7">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Student Attendance Report
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete attendance history and performance.
          </p>
        </div>

        <button className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold">
          <i className="ri-download-line text-lg"></i>
          Export Report
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6">

        <h2 className="text-sm font-bold text-slate-800 mb-1">
          Find Student Report
        </h2>

        <p className="text-xs text-slate-400 mb-4">
          Enter the student's registered email to view their attendance report.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">

          <div className="relative flex-1">
            <i className="ri-mail-line absolute left-3 top-3 text-slate-400 text-lg"></i>

            <input
              type="email"
              placeholder="Enter student email address..."
              className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <i className="ri-search-line text-lg"></i>
            Search Student
          </button>

        </div>
      </div>

      {/* Student Profile */}
      {
        student && (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 mb-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl font-bold">
                    {student?.name?.charAt(0).toUpperCase() || "S"}
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-slate-800">
                      {student?.name || "Student Name"}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      {student?.email || "student@email.com"}
                    </p>
                    <span className="inline-block mt-2 text-xs bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full font-semibold">
                      Registered Student
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div>
                    <p className="text-xs text-slate-400">Phone Number</p>
                    <p className="text-sm font-semibold text-slate-700 mt-1">
                      {student?.phone || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Parent Phone</p>
                    <p className="text-sm font-semibold text-slate-700 mt-1">
                      {student?.parentPhone || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Student ID</p>
                    <p className="text-sm font-semibold text-slate-700 mt-1">
                      {student?._id || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Course</p>
                    <p className="text-sm font-semibold text-slate-700 mt-1">
                      {student?.courses?.join(", ") || "-"}
                    </p>
                  </div>
                </div>

              </div>
            </div>


            {/* Attendance Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500">Total Classes</p>
                  <i className="ri-calendar-check-line text-xl text-blue-500"></i>
                </div>
                <h2 className="text-3xl font-bold text-slate-800 mt-4">24</h2>
                <p className="text-xs text-slate-400 mt-1">Scheduled classes</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500">Present</p>
                  <i className="ri-user-follow-line text-xl text-emerald-500"></i>
                </div>
                <h2 className="text-3xl font-bold text-emerald-600 mt-4">20</h2>
                <p className="text-xs text-slate-400 mt-1">Classes attended</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500">Absent</p>
                  <i className="ri-user-unfollow-line text-xl text-red-500"></i>
                </div>
                <h2 className="text-3xl font-bold text-red-600 mt-4">4</h2>
                <p className="text-xs text-slate-400 mt-1">Classes missed</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500">Attendance Rate</p>
                  <i className="ri-bar-chart-line text-xl text-violet-500"></i>
                </div>
                <h2 className="text-3xl font-bold text-violet-600 mt-4">83.3%</h2>
                <div className="w-full bg-slate-100 h-2 rounded-full mt-3">
                  <div className="bg-violet-500 h-2 rounded-full w-[83.3%]"></div>
                </div>
              </div>

            </div>

            {/* Attendance History */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

              <div className="p-5 border-b border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-bold text-slate-800">
                      Attendance History
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Detailed record of this student's attendance.
                    </p>
                  </div>

                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none"
                  >
                    <option>January 2027</option>
                    <option>December 2026</option>
                    <option>November 2026</option>
                  </select>
                </div>
              </div>

              {/* Date Filters */}
              <div className="p-5 bg-slate-50 border-b border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

                  <div>
                    <label className="text-xs text-slate-500 font-semibold block mb-2">
                      From Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-500 font-semibold block mb-2">
                      To Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div className="flex items-end">
                    <button className="w-full bg-slate-800 hover:bg-slate-900 text-white rounded-xl px-4 py-2.5 text-sm font-semibold">
                      Apply Filter
                    </button>
                  </div>

                </div>
              </div>

              {/* Attendance Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left">

                  <thead className="bg-white border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-4 text-xs font-bold text-slate-500">
                        DATE
                      </th>

                      <th className="px-5 py-4 text-xs font-bold text-slate-500">
                        DAY
                      </th>

                      <th className="px-5 py-4 text-xs font-bold text-slate-500">
                        CLASS TIMING
                      </th>

                      <th className="px-5 py-4 text-xs font-bold text-slate-500">
                        STATUS
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {[
                      {
                        date: "02 Jan 2027",
                        day: "Saturday",
                        timing: "9:00 AM - 10:00 AM",
                        status: "Present"
                      },
                      {
                        date: "01 Jan 2027",
                        day: "Friday",
                        timing: "9:00 AM - 10:00 AM",
                        status: "Present"
                      },
                      {
                        date: "31 Dec 2026",
                        day: "Thursday",
                        timing: "9:00 AM - 10:00 AM",
                        status: "Absent"
                      },
                      {
                        date: "30 Dec 2026",
                        day: "Wednesday",
                        timing: "9:00 AM - 10:00 AM",
                        status: "Present"
                      },
                      {
                        date: "29 Dec 2026",
                        day: "Tuesday",
                        timing: "9:00 AM - 10:00 AM",
                        status: "Not marked"
                      }
                    ].map((record, index) => (
                      <tr key={index} className="hover:bg-slate-50">

                        <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                          {record.date}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {record.day}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {record.timing}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${record.status === "Present"
                              ? "bg-emerald-50 text-emerald-700"
                              : record.status === "Absent"
                                ? "bg-red-50 text-red-700"
                                : "bg-slate-100 text-slate-500"
                              }`}
                          >
                            {record.status}
                          </span>
                        </td>

                      </tr>
                    ))}

                  </tbody>
                </table>
              </div>


              {/* Footer */}
              <div className="p-5 border-t border-slate-100 flex justify-between items-center">
                <p className="text-xs text-slate-400">
                  Showing attendance history
                </p>

                <div className="flex gap-2">
                  <button className="border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-500">
                    Previous
                  </button>

                  <button className="border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-500">
                    Next
                  </button>
                </div>
              </div>

            </div>
          </>
        )
      }
    </div>
  );
}



function BatchesView({ batches, batch, setNotice, setError }) {

  const [student, setStudent] = useState(null)
  const [email, setEmail] = useState('')
  const [course, setCourse] = useState('')
  const [batchId, setBatchId] = useState(null)

  const [form, setForm] = useState({
    module: '',
    batchName: '',
    startDate: '',
    endDate: '',
    timing: '',
    status: 'Ongoing'
  })

  const getStudent = async () => {
    try {
      if (email != '') {
        const response = await api.get('/teacher/getStudent', {
          params: { email }
        })
        if (response.data.result) {
          setStudent(response.data.student);
          setCourse(response.data.student.courses[0]);
        }
      }
    }
    catch (error) {
      setError(error.response?.data?.msg)
    }
  }

  const addBatch = async (e) => {
    e.preventDefault()

    if (!form.module || !form.batchName || !form.startDate || !form.endDate || !form.timing) {
      return setError('Please Fill All The Fields')
    }

    const selectedDate = new Date(form.startDate + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      setError("Previous dates are not allowed");
      return;
    }

    form.module = !form.module ? courseModules[course][0] : form.module
    form.course = course
    form.studentId = student._id
    form.existingBatchId = batchId

    try {
      const response = await api.post('/teacher/addBatch', {
        form
      })
      setNotice(response?.data?.msg);
    } catch (error) {
      setError(error.response?.data.msg);
    }
  }

  const formatDate = (date) => {
    if (!date) return '';

    return new Date(date)
      .toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'

      })
      .replace(/\//g, '-');
  };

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
                  <option key={index} value={item}>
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

            <input
              required
              type="text"
              placeholder="Enter batch name"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              value={form.batchName}
              onChange={(e) => {
                setForm(prev => ({
                  ...prev,
                  batchName: e.target.value
                }));
                setBatchId("");
              }}
            />

            {form.batchName !== "" && (
              <select
                value={batchId}
                className="w-70 mt-2 rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                onChange={(e) => {
                  const selectedBatch = batch.find(
                    item => item._id === e.target.value
                  );

                  if (selectedBatch) {
                    setBatchId(selectedBatch._id);

                    setForm(prev => ({
                      ...prev,
                      batchName: selectedBatch.batchName
                    }));
                  }
                }}
              >
                <option value="" disabled>
                  Select Batch
                </option>

                {batch?.filter(item =>
                  item.batchName.toLowerCase().includes(form.batchName.toLowerCase())
                ).map(item => (
                  <option value={item._id} key={item._id}>
                    {item.batchName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Start Date
            </label>
            <input required
              type="date"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              min={new Date().toISOString().split('T')[0]}
            />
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
              {
                batches?.map((item, index) => {
                  return (
                    <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-4 text-sm text-slate-600">{index + 1}</td>
                      <td className="px-4 py-4 text-sm font-semibold text-slate-800">{item.batchName}</td>
                      <td className="px-4 py-4 text-sm text-slate-600">{item.module}</td>
                      <td className="px-4 py-4 text-sm text-slate-600">{item.studentName.toUpperCase()}</td>
                      <td className="px-4 py-4 text-sm text-slate-600">{formatDate(item.startDate)}</td>
                      <td className="px-4 py-4 text-sm text-slate-600">{formatDate(item.endDate)}</td>
                      <td className="px-4 py-4 text-sm text-slate-600">{item.timing}</td>
                      <td className="px-4 py-4">
                        <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600">
                            Edit
                          </button>
                          <button className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-600">
                            Complete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              }
            </tbody>
          </table>

        </div>
      </section >

    </div >
  );
}


function AttendanceView({ batch, students, setNotice, setError }) {

  const [input, setInput] = useState({
    date: '',
    batchTiming: '',
    students: []
  })

  const [batchStudent, setBatchStudent] = useState([])
  const [attendance, setAttendance] = useState([])

  const getStudent = async () => {

    if (input.date == '' || input.batchTiming == '') {
      return setError('Please select date and timing first')
    }

    const selectedDate = new Date(input.date + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      setError("Previous dates are not allowed");
      return;
    }

    try {
      const response = await api.get('/teacher/getAllAttendance', {
        params: {
          date: input.date,
          timing: input.batchTiming
        }
      })
      if (response.data.result) {
        console.log(response.data)
        setAttendance(response.data.attendance)
        setNotice('Attendance Fetched Success')
      }
    } catch (error) {
      console.log(error)
      setError('Error Occured')
    }

    const stud = students
      .filter(student =>
        student.batchId.some(id =>
          batch.some(b =>
            String(b._id) === String(id) &&
            b.timing === input.batchTiming
          )
        )
      )
      .map(student => ({
        ...student,
        batchName: batch.find(b =>
          student.batchId.some(id =>
            String(id) === String(b._id) &&
            b.timing === input.batchTiming
          )
        )?.batchName
      }));

    setBatchStudent(stud)
  };

  const saveAttendance = async () => {
    try {
      if (batchStudent.length !== input.students.length) {
        return setError('Please mark all the student as present or absent')
      }
      const response = await api.post('/teacher/attendance', {
        input
      })
      if (response.data.result) {
        setNotice('Attendance Marked Success')
        getAllStudent();
      }
    } catch (error) {
      setError(error.response.data.msg)
    }
  }

  const setPresentAbsent = (status, student) => {
    setInput(prev => ({
      ...prev,
      students: [
        ...prev.students.filter(
          item => item.studentId !== student._id
        ),
        {
          studentId: student._id,
          status: status
        }
      ]
    }));
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Attendance Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage and track your students' daily attendance.
            </p>
          </div>

          <input
            type="date"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
            required onChange={(e) => setInput({ ...input, date: e.target.value })}
            min={new Date().toISOString().split("T")[0]}
          />
        </div>

        {/* Batch & Timing Selection */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 md:grid-cols-2">

            {/* Timing */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Select Class Timing
              </label>
              <select
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 outline-none focus:border-blue-500" onChange={(e) => setInput({ ...input, batchTiming: e.target.value })}
              >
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
            <div>
              <button onClick={getStudent} className="rounded-lg bg-blue-600 px-5 py-3.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 mt-7">Get Student</button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Total Students</div>
            <h2 className="mt-2 text-3xl font-bold text-slate-800">45</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Present</div>
            <h2 className="mt-2 text-3xl font-bold text-emerald-600">38</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Absent</div>
            <h2 className="mt-2 text-3xl font-bold text-red-600">05</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Not Marked</div>
            <h2 className="mt-2 text-3xl font-bold text-amber-600">02</h2>
          </div>

        </div>
        {batchStudent.length !== 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Student Attendance
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Mark attendance for each student.
                </p>
              </div>
            </div>

            {/* Student List */}
            <div className="divide-y divide-slate-100 px-5">

              {batchStudent?.map((student, index) => (
                <div
                  key={student._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold ${index % 2 === 0
                        ? "bg-blue-100 text-blue-700"
                        : "bg-purple-100 text-purple-700"
                        }`}
                    >
                      {initials(student.name)}
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {student.name.toUpperCase()}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {student.phone}
                      </p>
                    </div>
                  </div>

                  <div>{student.batchName}</div>
                  {
                    attendance !== null ? (
                      <div className="flex gap-2">
                        <button
                          className={`rounded-lg border px-4 py-2 text-xs font-semibold ${attendance.students.some(
                            (item) =>
                              item.studentId === student._id &&
                              item.status === "Present"
                          )
                            ? "border-emerald-500 bg-emerald-100 text-emerald-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                            }`}
                          disabled
                        >
                          {attendance.students.some(
                            (item) =>
                              item.studentId === student._id &&
                              item.status === "Present"
                          )
                            ? "✓ Present"
                            : "Present"}
                        </button>

                        <button
                          className={`rounded-lg border px-4 py-2 text-xs font-semibold ${attendance.students.some(
                            (item) =>
                              item.studentId === student._id &&
                              item.status === "Absent"
                          )
                            ? "border-red-500 bg-red-100 text-red-700"
                            : "border-red-200 bg-red-50 text-red-700"
                            }`}
                          disabled
                        >
                          {attendance.students.some(
                            (item) =>
                              item.studentId === student._id &&
                              item.status === "Absent"
                          )
                            ? "✓ Absent"
                            : "Absent"}
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100" onClick={() => setPresentAbsent('Present', student)}>
                          {input.students.some(item => item.studentId === student._id && item.status === "Present") ? "✓" : "Present"}
                        </button>

                        <button className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100" onClick={() => setPresentAbsent('Absent', student)}>
                          {input.students.some(item => item.studentId === student._id && item.status === "Absent") ? "✓" : "Absent"}
                        </button>
                      </div>
                    )
                  }


                </div>
              ))}

            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 p-5">
              <p className="text-xs text-slate-500">
                Total {batchStudent.length} students in this batch
              </p>

              <div className="flex gap-2">
                <button className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600">
                  Cancel
                </button>

                <button onClick={saveAttendance} className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700" disabled={attendance != null ? true : false} style={{ backgroundColor: attendance != null && 'lightblue' }}>
                  Save Attendance
                </button>
              </div>
            </div>

          </div>
        )}
      </div>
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


function StudentTable({ students, attendance: todayAttendance }) {

  const attendance = todayAttendance.filter((item) => item.date == new Date().toISOString().split('T')[0])

  const getStudentStatus = (studentId) => {
    const attendanceRecord = attendance?.find((record) =>
      record.students?.some(
        (student) => student.studentId === studentId
      )
    );

    const studentAttendance = attendanceRecord?.students?.find(
      (student) => student.studentId === studentId
    );

    return studentAttendance?.status || "Not marked";
  };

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
            const status = getStudentStatus(student._id);
            return (
              <tr
                key={student._id || index}
                className="transition hover:bg-slate-50/70"
              >
                {/* Student Name */}
                <td className="py-3.5 pr-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarColors[index % avatarColors.length]
                        }`}
                    >
                      {initials(student.name || "")}
                    </span>

                    <span className="whitespace-nowrap text-sm font-semibold text-slate-800">
                      {student.name?.toUpperCase() || "—"}
                    </span>
                  </div>
                </td>

                {/* Course */}
                <td className="py-3.5 pr-4 text-sm text-slate-600">
                  {student.courses?.join(", ") || "—"}
                </td>

                {/* Student Number */}
                <td className="py-3.5 pr-4 text-sm text-slate-500">
                  {student.phone || "—"}
                </td>

                {/* Parent Number */}
                <td className="py-3.5 pr-4 text-sm text-slate-500">
                  {student.parentPhone || "—"}
                </td>

                {/* Attendance */}
                <td className="py-3.5 text-right">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${status === "Present"
                      ? "bg-emerald-50 text-emerald-700"
                      : status === "Absent"
                        ? "bg-red-50 text-red-700"
                        : "bg-slate-100 text-slate-500"
                      }`}
                  >
                    {status === "Not marked"
                      ? "Not marked"
                      : status}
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