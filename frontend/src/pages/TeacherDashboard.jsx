import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { 
  Users, BookOpen, Calendar, ClipboardCheck, Edit, Plus, 
  FileText, GraduationCap, CalendarDays, CheckCircle, Info 
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { AuthContext, ThemeContext } from '../App';

export default function TeacherDashboard() {
  const { user } = useContext(AuthContext);
  const { theme } = useContext(ThemeContext);
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'attendance', 'marks', 'assignments'
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');

  // Attendance Form States
  const [selectedCourse, setSelectedCourse] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [studentAttendanceMap, setStudentAttendanceMap] = useState({}); // studentId -> 'Present'/'Absent'

  // Marks Form States
  const [selectedStudent, setSelectedStudent] = useState('');
  const [marksCourse, setMarksCourse] = useState('');
  const [examType, setExamType] = useState('Internal 1');
  const [marksObtained, setMarksObtained] = useState('');
  const [maxMarks, setMaxMarks] = useState('50');

  // Assignment Form States
  const [assignCourse, setAssignCourse] = useState('');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('');

  const loadDashboard = () => {
    if (!user) return;
    axios.get(`/api/teacher/dashboard/${user.id}`)
      .then(res => {
        setData(res.data);
        const { courses, students } = res.data;
        if (courses.length > 0) {
          setSelectedCourse(courses[0].COURSE_ID.toString());
          setMarksCourse(courses[0].COURSE_ID.toString());
          setAssignCourse(courses[0].COURSE_ID.toString());
        }
        if (students.length > 0) {
          setSelectedStudent(students[0].STUDENT_ID.toString());
          // Initialize attendance mapping as present for all students
          const initialMap = {};
          students.forEach(s => {
            initialMap[s.STUDENT_ID] = 'Present';
          });
          setStudentAttendanceMap(initialMap);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching teacher data', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadDashboard();
  }, [user]);

  const handleAttendanceSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    try {
      // Send individual post requests (triggers simulated in backend)
      const promises = Object.keys(studentAttendanceMap).map(studentId => {
        return axios.post('/api/teacher/attendance/entry', {
          studentId: parseInt(studentId),
          courseId: parseInt(selectedCourse),
          date: attendanceDate,
          status: studentAttendanceMap[studentId]
        });
      });
      await Promise.all(promises);
      setSuccessMsg('Attendance marked successfully for all students!');
      loadDashboard();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      alert('Failed to enter attendance details');
    }
  };

  const handleMarksSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    try {
      await axios.post('/api/teacher/marks/entry', {
        studentId: parseInt(selectedStudent),
        courseId: parseInt(marksCourse),
        examType,
        marksObtained: parseFloat(marksObtained),
        maxMarks: parseFloat(maxMarks)
      });
      setSuccessMsg('Marks entered/updated successfully (Procedure Executed)!');
      setMarksObtained('');
      loadDashboard();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to submit marks details');
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    try {
      await axios.post('/api/teacher/assignments/create', {
        teacherId: user.id,
        courseId: parseInt(assignCourse),
        title: assignTitle,
        description: assignDesc,
        dueDate: assignDueDate
      });
      setSuccessMsg('Assignment published successfully!');
      setAssignTitle('');
      setAssignDesc('');
      setAssignDueDate('');
      loadDashboard();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      alert('Failed to publish assignment');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-oracle-brand border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-slate-500 font-semibold tracking-wider uppercase">Loading Teacher Portal...</span>
        </div>
      </div>
    );
  }

  if (!data) return <div className="text-center py-10">No data found</div>;

  const { profile, courses, students, assignments, submissions } = data;

  // Process some summary stats
  const totalStudents = students.length;
  const activeAssignments = assignments.length;
  const totalSubmissions = submissions.length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-oracle-brand font-bold text-xs uppercase tracking-widest">Teacher Dashboard</span>
          <h1 className="text-3xl font-black tracking-tight">Academic Administrator Workspace</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {profile.DESIGNATION} &bull; {profile.QUALIFICATION} &bull; Dept of {profile.DEPT_NAME}
          </p>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex gap-1 p-1 bg-slate-900/10 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-oracle-borderDark">
          {[
            { id: 'overview', label: 'Overview', icon: Users },
            { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
            { id: 'marks', label: 'Grades Entry', icon: Edit },
            { id: 'assignments', label: 'Assignments', icon: Plus }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setSuccessMsg(''); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all ${
                  activeTab === tab.id
                    ? 'bg-oracle-brand text-white shadow'
                    : 'text-slate-500 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm flex items-center gap-2.5">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span className="font-semibold">{successMsg}</span>
        </div>
      )}

      {/* Tab Content: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-6 rounded-3xl border flex items-center gap-4 ${
              theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
            }`}>
              <div className="p-3.5 bg-blue-500/10 text-blue-500 rounded-2xl">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Managed Students</span>
                <span className="text-3xl font-black">{totalStudents}</span>
              </div>
            </div>

            <div className={`p-6 rounded-3xl border flex items-center gap-4 ${
              theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
            }`}>
              <div className="p-3.5 bg-amber-500/10 text-amber-500 rounded-2xl">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Created Assignments</span>
                <span className="text-3xl font-black">{activeAssignments}</span>
              </div>
            </div>

            <div className={`p-6 rounded-3xl border flex items-center gap-4 ${
              theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
            }`}>
              <div className="p-3.5 bg-emerald-500/10 text-emerald-500 rounded-2xl">
                <ClipboardCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Submissions Received</span>
                <span className="text-3xl font-black">{totalSubmissions}</span>
              </div>
            </div>
          </div>

          {/* Student Class List */}
          <div className={`p-6 rounded-3xl transition-all duration-200 ${
            theme === 'dark' ? 'glass-card' : 'glass-card-light'
          }`}>
            <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-oracle-brand" />
              Student List (Dept. Approved)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-oracle-borderDark text-xs uppercase tracking-wider text-slate-500">
                    <th className="pb-3 font-semibold">Student Name</th>
                    <th className="pb-3 font-semibold">USN / ID</th>
                    <th className="pb-3 font-semibold">Semester</th>
                    <th className="pb-3 font-semibold">Section</th>
                    <th className="pb-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-oracle-borderDark text-sm">
                  {students.map(s => (
                    <tr key={s.STUDENT_ID} className="hover:bg-slate-500/5">
                      <td className="py-3 font-bold">{s.NAME}</td>
                      <td className="py-3 text-slate-500 dark:text-slate-400 font-mono">{s.USN}</td>
                      <td className="py-3">Semester {s.SEMESTER}</td>
                      <td className="py-3">Sec {s.SECTION}</td>
                      <td className="py-3">
                        <span className="inline-flex px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 uppercase">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                  {students.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-slate-500">No students found in your department.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Attendance */}
      {activeTab === 'attendance' && (
        <div className={`p-6 rounded-3xl transition-all duration-200 ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <h3 className="font-extrabold text-lg tracking-tight mb-2 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-oracle-brand" />
            Class Attendance Entry
          </h3>
          <p className="text-xs text-slate-500 mb-6">Mark attendance for each student in the course. Inserting absent records triggers automatic student alerts.</p>

          <form onSubmit={handleAttendanceSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Select Subject</label>
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                  }`}
                >
                  {courses.map(c => (
                    <option key={c.COURSE_ID} value={c.COURSE_ID} className="bg-inherit text-slate-950 dark:text-slate-100">
                      {c.NAME} ({c.CODE})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Session Date</label>
                <input
                  type="date"
                  required
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-oracle-borderDark pt-6">
              <h4 className="font-bold text-sm mb-4">Student Register Status:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {students.map(s => (
                  <div key={s.STUDENT_ID} className={`p-4 rounded-xl border flex items-center justify-between ${
                    theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div>
                      <p className="font-bold text-sm">{s.NAME}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{s.USN}</p>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStudentAttendanceMap(prev => ({ ...prev, [s.STUDENT_ID]: 'Present' }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          studentAttendanceMap[s.STUDENT_ID] === 'Present'
                            ? 'bg-emerald-500 text-white shadow shadow-emerald-500/20'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentAttendanceMap(prev => ({ ...prev, [s.STUDENT_ID]: 'Absent' }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          studentAttendanceMap[s.STUDENT_ID] === 'Absent'
                            ? 'bg-rose-500 text-white shadow shadow-rose-500/20'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-orange-500/20"
            >
              Submit Attendance Records
            </button>
          </form>
        </div>
      )}

      {/* Tab Content: Grades Entry */}
      {activeTab === 'marks' && (
        <div className={`p-6 rounded-3xl transition-all duration-200 ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <h3 className="font-extrabold text-lg tracking-tight mb-2 flex items-center gap-2">
            <Edit className="w-5 h-5 text-oracle-brand" />
            Enter Academic Grades
          </h3>
          <p className="text-xs text-slate-500 mb-6 flex items-center gap-1.5 bg-slate-900/10 dark:bg-white/5 p-3 rounded-xl">
            <Info className="w-4 h-4 text-oracle-brand flex-shrink-0" />
            <span>This entry executes the Oracle-compatible Stored Procedure <code>UPDATE_MARKS</code> which performs ACID validation and saves the logs.</span>
          </p>

          <form onSubmit={handleMarksSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Select Student</label>
                <select
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                  }`}
                >
                  {students.map(s => (
                    <option key={s.STUDENT_ID} value={s.STUDENT_ID} className="bg-inherit text-slate-950 dark:text-slate-100">
                      {s.NAME} ({s.USN})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Select Subject</label>
                <select
                  value={marksCourse}
                  onChange={(e) => setMarksCourse(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                  }`}
                >
                  {courses.map(c => (
                    <option key={c.COURSE_ID} value={c.COURSE_ID} className="bg-inherit text-slate-950 dark:text-slate-100">
                      {c.NAME} ({c.CODE})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Exam Term</label>
                <select
                  value={examType}
                  onChange={(e) => {
                    setExamType(e.target.value);
                    setMaxMarks(e.target.value === 'Semester End' ? '100' : '50');
                  }}
                  className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                  }`}
                >
                  <option value="Internal 1" className="bg-inherit text-slate-950 dark:text-slate-100">Internal 1</option>
                  <option value="Internal 2" className="bg-inherit text-slate-950 dark:text-slate-100">Internal 2</option>
                  <option value="Semester End" className="bg-inherit text-slate-950 dark:text-slate-100">Semester End</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Score Secured</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={marksObtained}
                    onChange={(e) => setMarksObtained(e.target.value)}
                    placeholder="Marks"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                      theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Max Score</label>
                  <input
                    type="number"
                    disabled
                    value={maxMarks}
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none bg-slate-100/50 dark:bg-slate-900/30 border-dashed ${
                      theme === 'dark' ? 'border-oracle-borderDark text-slate-400' : 'border-slate-200 text-slate-500'
                    }`}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-orange-500/20"
            >
              Execute Stored Procedure & Save Marks
            </button>
          </form>
        </div>
      )}

      {/* Tab Content: Assignments */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          {/* Assignment Creator Form */}
          <div className={`p-6 rounded-3xl lg:col-span-1 h-fit transition-all duration-200 ${
            theme === 'dark' ? 'glass-card' : 'glass-card-light'
          }`}>
            <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-oracle-brand" />
              Publish Assignment
            </h3>

            <form onSubmit={handleCreateAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Course Subject</label>
                <select
                  value={assignCourse}
                  onChange={(e) => setAssignCourse(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                  }`}
                >
                  {courses.map(c => (
                    <option key={c.COURSE_ID} value={c.COURSE_ID} className="bg-inherit text-slate-950 dark:text-slate-100">
                      {c.NAME}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Assignment Title</label>
                <input
                  type="text"
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="e.g. Lab Exercise 4"
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Due Date</label>
                <input
                  type="date"
                  required
                  value={assignDueDate}
                  onChange={(e) => setAssignDueDate(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Instructions</label>
                <textarea
                  required
                  value={assignDesc}
                  onChange={(e) => setAssignDesc(e.target.value)}
                  rows="3"
                  placeholder="Details of submission..."
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-xs rounded-xl transition-all shadow-md"
              >
                Create Assignment File
              </button>
            </form>
          </div>

          {/* Submissions List */}
          <div className={`p-6 rounded-3xl lg:col-span-2 transition-all duration-200 ${
            theme === 'dark' ? 'glass-card' : 'glass-card-light'
          }`}>
            <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-oracle-brand" />
              Submissions Received
            </h3>
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
              {submissions.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">No submissions received yet.</p>
              ) : (
                submissions.map(sub => {
                  const [gradingScore, setGradingScore] = useState('');
                  const [isGrading, setIsGrading] = useState(false);
                  
                  const handleGrade = async (submissionId) => {
                    if (!gradingScore) return;
                    try {
                      await axios.post('/api/teacher/assignments/grade', {
                        submissionId,
                        marksAwarded: parseFloat(gradingScore)
                      });
                      setSuccessMsg('Submission graded successfully!');
                      setIsGrading(false);
                      setGradingScore('');
                      loadDashboard();
                      setTimeout(() => setSuccessMsg(''), 4000);
                    } catch (e) {
                      alert('Grading failed');
                    }
                  };

                  return (
                    <div key={sub.SUBMISSION_ID} className={`p-4 rounded-2xl border ${
                      theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-slate-50 border-slate-200'
                    } flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{sub.studentName}</span>
                          <span className="text-[10px] font-mono text-slate-500">{sub.studentUsn}</span>
                        </div>
                        <p className="text-xs text-slate-400">Assignment: <strong className="text-slate-300">{sub.assignmentTitle}</strong></p>
                        <p className="text-[10px] text-slate-500">Submitted: {sub.SUBMISSION_DATE} &bull; File: <a href={sub.FILE_URL} target="_blank" rel="noreferrer" className="text-oracle-brand underline">Download Attachment</a></p>
                      </div>

                      <div className="flex items-center gap-3">
                        {sub.STATUS === 'Graded' ? (
                          <div className="text-right">
                            <span className="text-[10px] font-bold text-slate-500 uppercase block">Score Awarded</span>
                            <span className="font-extrabold text-emerald-500 text-sm">{sub.MARKS_AWARDED} Marks</span>
                          </div>
                        ) : isGrading ? (
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              placeholder="Score"
                              value={gradingScore}
                              onChange={(e) => setGradingScore(e.target.value)}
                              className={`w-16 px-2 py-1 border rounded text-xs outline-none bg-transparent ${
                                theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                              }`}
                            />
                            <button onClick={() => handleGrade(sub.SUBMISSION_ID)} className="px-2 py-1 bg-emerald-500 text-white rounded text-[11px] font-bold">
                              Save
                            </button>
                            <button onClick={() => setIsGrading(false)} className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[11px]">
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button 
                            onClick={() => setIsGrading(true)}
                            className="px-3.5 py-1.5 bg-oracle-brand text-white font-bold text-xs rounded-xl shadow-md"
                          >
                            Grade Submission
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
