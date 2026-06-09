import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { 
  User, BookOpen, Calendar, FileText, CheckCircle, Clock, 
  MapPin, Phone, Mail, Award, BookOpenCheck, AlertCircle 
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import { AuthContext, ThemeContext } from '../App';

export default function StudentDashboard() {
  const { user } = useContext(AuthContext);
  const { theme } = useContext(ThemeContext);
  const [data, setData] = useState(null);
  const [submittingAssignId, setSubmittingAssignId] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadDashboard = () => {
    if (!user) return;
    axios.get(`/api/student/dashboard/${user.id}`)
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching student dashboard', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadDashboard();
  }, [user]);

  const handleAssignmentSubmit = async (e, assignmentId) => {
    e.preventDefault();
    setMsg('');
    try {
      await axios.post('/api/student/assignments/submit', {
        studentId: user.id,
        assignmentId,
        fileUrl: fileUrl || 'https://example.com/student_document.pdf'
      });
      setMsg('Assignment submitted successfully!');
      setFileUrl('');
      setSubmittingAssignId(null);
      loadDashboard();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      console.error(err);
      alert('Failed to submit assignment');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-oracle-brand border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-slate-500 font-semibold tracking-wider uppercase">Loading Student Metrics...</span>
        </div>
      </div>
    );
  }

  if (!data) return <div className="text-center py-10">No data found</div>;

  const { profile, attendance, marks, assignments, announcements, timetable } = data;

  // Process Attendance Chart Data (Total vs Attended)
  const attendanceChartData = attendance.map(item => ({
    name: item.courseCode,
    Attended: item.attendedClasses,
    Total: item.totalClasses,
    Percentage: item.totalClasses > 0 ? Math.round((item.attendedClasses / item.totalClasses) * 100) : 0
  }));

  // Process Marks Chart Data
  // Combine internal 1, internal 2 and semester end for each subject
  const subjectsMap = {};
  marks.forEach(m => {
    if (!subjectsMap[m.courseCode]) {
      subjectsMap[m.courseCode] = { name: m.courseCode };
    }
    if (m.examType === 'Internal 1') subjectsMap[m.courseCode]['Internal_1'] = m.marksObtained;
    if (m.examType === 'Internal 2') subjectsMap[m.courseCode]['Internal_2'] = m.marksObtained;
    if (m.examType === 'Semester End') subjectsMap[m.courseCode]['Semester_End'] = m.marksObtained;
  });
  const marksChartData = Object.values(subjectsMap);

  // Compute Overall GPA Estimate
  let totalCredits = 0;
  let totalScore = 0;
  attendance.forEach(() => { totalCredits += 4; }); // default 4 credits per subject
  marks.forEach(m => {
    const scale = m.examType === 'Semester End' ? 100 : 50;
    totalScore += (m.marksObtained / scale) * 10;
  });
  const gpa = marks.length > 0 ? (totalScore / marks.length).toFixed(2) : '8.5';

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-oracle-brand font-bold text-xs uppercase tracking-widest">Student Dashboard</span>
          <h1 className="text-3xl font-black tracking-tight">Academic Workspace</h1>
        </div>
        <div className={`px-4 py-2.5 rounded-2xl border flex items-center gap-3 ${
          theme === 'dark' ? 'bg-slate-900/40 border-oracle-borderDark' : 'bg-white border-slate-200'
        }`}>
          <div className="bg-orange-500/10 text-oracle-brand p-1.5 rounded-lg">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase font-bold block">Current GPA</span>
            <span className="text-lg font-black text-oracle-brand">{gpa} / 10.0</span>
          </div>
        </div>
      </div>

      {/* Grid 1: Profile & Timetable */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className={`p-6 rounded-3xl lg:col-span-2 transition-all duration-200 ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start border-b border-slate-200 dark:border-oracle-borderDark pb-6 mb-6">
            <img 
              src={profile.PHOTO_URL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${profile.NAME}`} 
              alt={profile.NAME} 
              className="w-24 h-24 rounded-2xl object-cover bg-orange-100 p-1 border-2 border-oracle-brand/40 shadow-inner"
            />
            <div className="text-center sm:text-left space-y-1.5 flex-1">
              <h2 className="text-2xl font-black tracking-tight">{profile.NAME}</h2>
              <p className="text-oracle-brand font-mono font-semibold text-sm">{profile.USN}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {profile.DEPT_NAME} &bull; Semester {profile.SEMESTER} &bull; Sec {profile.SECTION}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm font-medium">
            <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
              <Mail className="w-4.5 h-4.5 text-oracle-brand flex-shrink-0" />
              <span className="truncate">{profile.EMAIL}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
              <Phone className="w-4.5 h-4.5 text-oracle-brand flex-shrink-0" />
              <span>{profile.PHONE || 'N/A'}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 sm:col-span-2">
              <MapPin className="w-4.5 h-4.5 text-oracle-brand flex-shrink-0" />
              <span>{profile.ADDRESS || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* General Announcements */}
        <div className={`p-6 rounded-3xl transition-all duration-200 flex flex-col justify-between ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <div>
            <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2">
              <BookOpenCheck className="w-5 h-5 text-oracle-brand" />
              Notice Board
            </h3>
            <div className="space-y-4">
              {announcements.map(a => (
                <div key={a.id} className="border-l-2 border-oracle-brand/60 pl-3 py-0.5 space-y-1">
                  <h4 className="font-semibold text-sm leading-tight hover:text-oracle-brand transition-colors cursor-pointer">{a.title}</h4>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>By {a.sender}</span>
                    <span>{a.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grid 2: Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trends */}
        <div className={`p-6 rounded-3xl transition-all duration-200 ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <h3 className="font-extrabold text-lg tracking-tight mb-4">Attendance Percentage</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} unit="%" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
                    borderColor: theme === 'dark' ? '#334155' : '#cbd5e1',
                    color: theme === 'dark' ? '#f8fafc' : '#0f172a'
                  }} 
                />
                <Bar dataKey="Percentage" fill="#ff5335" radius={[6, 6, 0, 0]}>
                  {attendanceChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.Percentage < 75 ? '#ef4444' : '#ff5335'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex items-center justify-center gap-6 text-xs font-semibold">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-[#ff5335] rounded-full"></div>
              <span>Good Attendance (&ge;75%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>Attendance Shortage (&lt;75%)</span>
            </div>
          </div>
        </div>

        {/* Subject wise Marks comparison */}
        <div className={`p-6 rounded-3xl transition-all duration-200 ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <h3 className="font-extrabold text-lg tracking-tight mb-4">Academic Performances</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marksChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
                    borderColor: theme === 'dark' ? '#334155' : '#cbd5e1',
                    color: theme === 'dark' ? '#f8fafc' : '#0f172a'
                  }} 
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Bar dataKey="Internal_1" name="Internal 1 (50)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Internal_2" name="Internal 2 (50)" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Semester_End" name="Semester End (100)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Grid 3: Assignment submission and Timetable details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assignments Portal */}
        <div className={`p-6 rounded-3xl lg:col-span-2 transition-all duration-200 ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-oracle-brand" />
            Assignment Portal
          </h3>

          {msg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          <div className="space-y-4">
            {assignments.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No assignments assigned.</p>
            ) : (
              assignments.map(a => (
                <div key={a.ASSIGNMENT_ID} className={`p-4 rounded-2xl border transition-all ${
                  theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                    <div>
                      <h4 className="font-bold text-sm">{a.TITLE}</h4>
                      <p className="text-[11px] text-slate-500">{a.courseName} &bull; Due: {a.DUE_DATE}</p>
                    </div>
                    <div>
                      {a.submissionStatus === 'Graded' ? (
                        <span className="inline-flex px-2.5 py-1 text-[10px] font-bold rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                          Graded: {a.marksAwarded} Marks
                        </span>
                      ) : a.submissionStatus === 'Submitted' ? (
                        <span className="inline-flex px-2.5 py-1 text-[10px] font-bold rounded-lg bg-blue-500/10 text-blue-500 border border-blue-500/20">
                          Submitted
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-1 text-[10px] font-bold rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-3">{a.DESCRIPTION}</p>
                  
                  {a.submissionStatus !== 'Graded' && (
                    <div>
                      {submittingAssignId === a.ASSIGNMENT_ID ? (
                        <form onSubmit={(e) => handleAssignmentSubmit(e, a.ASSIGNMENT_ID)} className="flex gap-2">
                          <input
                            type="url"
                            required
                            value={fileUrl}
                            onChange={(e) => setFileUrl(e.target.value)}
                            placeholder="Enter PDF/Document link"
                            className={`flex-1 px-3 py-1.5 rounded-lg border text-xs outline-none bg-transparent ${
                              theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                            }`}
                          />
                          <button type="submit" className="px-4 py-1.5 bg-oracle-brand text-white rounded-lg font-bold text-xs">
                            Submit
                          </button>
                          <button type="button" onClick={() => setSubmittingAssignId(null)} className="px-3 py-1.5 bg-slate-800 text-slate-400 rounded-lg text-xs">
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <button 
                          onClick={() => setSubmittingAssignId(a.ASSIGNMENT_ID)}
                          className="text-xs font-bold text-oracle-brand hover:underline flex items-center gap-1"
                        >
                          {a.submissionStatus === 'Submitted' ? 'Resubmit Assignment' : 'Upload Submission'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Timetable schedule */}
        <div className={`p-6 rounded-3xl transition-all duration-200 ${
          theme === 'dark' ? 'glass-card' : 'glass-card-light'
        }`}>
          <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-oracle-brand" />
            Class Schedule
          </h3>
          <div className="space-y-4">
            {timetable.map(t => (
              <div key={t.day} className="space-y-1">
                <span className="text-xs font-extrabold text-oracle-brand uppercase tracking-wider block">{t.day}</span>
                <div className="flex flex-wrap gap-1.5">
                  {t.slots.map((s, idx) => (
                    <span key={idx} className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg ${
                      theme === 'dark' ? 'bg-[#0f1524] text-slate-300' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
