import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { 
  Users, UserCheck, ShieldAlert, Trash2, Database, 
  RotateCcw, Landmark, HelpCircle, BarChart2, Check, X, ShieldAlert as AlertIcon 
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { AuthContext, ThemeContext } from '../App';

export default function AdminDashboard() {
  const { theme } = useContext(ThemeContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeUserTab, setActiveUserTab] = useState('students'); // 'students', 'teachers'
  const [message, setMessage] = useState('');

  const loadDashboard = () => {
    axios.get('/api/admin/dashboard')
      .then(res => {
        setData(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching admin details', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleApproval = async (role, id, action) => {
    setMessage('');
    try {
      await axios.put(`/api/admin/approvals/${role}/${id}`, { action });
      setMessage(`Registration successfully ${action.toLowerCase()}ed.`);
      loadDashboard();
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      console.error(err);
      alert('Approval action failed.');
    }
  };

  const handleDeleteUser = async (role, id) => {
    if (!window.confirm(`Are you sure you want to permanently delete this ${role}?`)) return;
    setMessage('');
    try {
      await axios.delete(`/api/admin/users/${role}/${id}`);
      setMessage('User account deleted permanently.');
      loadDashboard();
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      console.error(err);
      alert('Delete account action failed.');
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('This will wipe all custom entries and rebuild the 100 students + 20 teachers database. Continue?')) return;
    setLoading(true);
    setMessage('');
    try {
      const res = await axios.post('/api/admin/reset-demo');
      setMessage(res.data.message);
      loadDashboard();
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      console.error(err);
      alert('Failed to reset database.');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-oracle-brand border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-slate-500 font-semibold tracking-wider uppercase">Loading Admin Dashboard...</span>
        </div>
      </div>
    );
  }

  if (!data) return <div className="text-center py-10">No data found</div>;

  const { counts, pendingApprovals, departmentStats, users } = data;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-oracle-brand font-bold text-xs uppercase tracking-widest">Admin Dashboard</span>
          <h1 className="text-3xl font-black tracking-tight">College Control Center</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Manage accounts, approve registrations, and view structural metrics.</p>
        </div>

        <button
          onClick={handleResetDemo}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-900/10 dark:bg-white/5 border border-dashed border-orange-500/30 text-oracle-brand hover:bg-orange-500/10 font-bold text-xs rounded-xl transition-all uppercase tracking-wider"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Demo Dataset</span>
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm flex items-center gap-2.5">
          <Check className="w-5 h-5 flex-shrink-0" />
          <span className="font-semibold">{message}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`p-6 rounded-3xl border flex items-center gap-4 ${
          theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
        }`}>
          <div className="p-3.5 bg-orange-500/10 text-oracle-brand rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Total Students</span>
            <span className="text-3xl font-black">{counts.students}</span>
          </div>
        </div>

        <div className={`p-6 rounded-3xl border flex items-center gap-4 ${
          theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
        }`}>
          <div className="p-3.5 bg-blue-500/10 text-blue-500 rounded-2xl">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Total Teachers</span>
            <span className="text-3xl font-black">{counts.teachers}</span>
          </div>
        </div>

        <div className={`p-6 rounded-3xl border flex items-center gap-4 ${
          theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
        }`}>
          <div className="p-3.5 bg-[#10b981]/10 text-[#10b981] rounded-2xl">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Departments</span>
            <span className="text-3xl font-black">{counts.departments}</span>
          </div>
        </div>
      </div>

      {/* Pending Approvals Section */}
      {pendingApprovals.length > 0 && (
        <div className={`p-6 rounded-3xl border border-rose-500/20 bg-rose-500/5 transition-all duration-200`}>
          <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2 text-rose-500">
            <AlertIcon className="w-5 h-5" />
            Pending Registration Approvals ({pendingApprovals.length})
          </h3>
          <div className="space-y-4">
            {pendingApprovals.map(app => (
              <div key={`${app.role}-${app.id}`} className={`p-4 rounded-2xl border ${
                theme === 'dark' ? 'bg-[#0a0f1d] border-oracle-borderDark' : 'bg-white border-slate-200'
              } flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{app.name}</span>
                    <span className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase ${
                      app.role === 'Student' ? 'bg-orange-500/10 text-oracle-brand' : 'bg-blue-500/10 text-blue-500'
                    }`}>
                      {app.role}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Email: {app.email} &bull; ID/USN: <strong className="text-slate-300">{app.usn}</strong></p>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApproval(app.role, app.id, 'Approved')}
                    className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5 text-xs font-bold"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleApproval(app.role, app.id, 'Rejected')}
                    className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5 text-xs font-bold"
                  >
                    <X className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grid 2: Department Statistics Chart */}
      <div className={`p-6 rounded-3xl transition-all duration-200 ${
        theme === 'dark' ? 'glass-card' : 'glass-card-light'
      }`}>
        <h3 className="font-extrabold text-lg tracking-tight mb-4 flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-oracle-brand" />
          Department Student Enrollment Distribution
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentStats}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'} />
              <XAxis dataKey="deptCode" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
                  borderColor: theme === 'dark' ? '#334155' : '#cbd5e1',
                  color: theme === 'dark' ? '#f8fafc' : '#0f172a'
                }} 
              />
              <Bar dataKey="studentCount" name="Registered Students" fill="#ff5335" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Active User Manager */}
      <div className={`p-6 rounded-3xl transition-all duration-200 ${
        theme === 'dark' ? 'glass-card' : 'glass-card-light'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-oracle-borderDark pb-4 mb-4">
          <h3 className="font-extrabold text-lg tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-oracle-brand" />
            Manage Active Accounts
          </h3>

          <div className="flex p-0.5 bg-slate-900/10 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-oracle-borderDark">
            <button
              onClick={() => setActiveUserTab('students')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                activeUserTab === 'students' ? 'bg-oracle-brand text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Students ({users.students.length})
            </button>
            <button
              onClick={() => setActiveUserTab('teachers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                activeUserTab === 'teachers' ? 'bg-oracle-brand text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Teachers ({users.teachers.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[400px] overflow-y-auto pr-2">
          {activeUserTab === 'students' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-oracle-borderDark text-xs uppercase tracking-wider text-slate-500">
                  <th className="pb-3 font-semibold">Student Name</th>
                  <th className="pb-3 font-semibold">USN</th>
                  <th className="pb-3 font-semibold">Email</th>
                  <th className="pb-3 font-semibold">Dept</th>
                  <th className="pb-3 font-semibold">Sem</th>
                  <th className="pb-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-oracle-borderDark text-sm">
                {users.students.map(s => (
                  <tr key={s.STUDENT_ID} className="hover:bg-slate-500/5">
                    <td className="py-2.5 font-bold">{s.NAME}</td>
                    <td className="py-2.5 text-slate-500 dark:text-slate-400 font-mono text-xs">{s.USN}</td>
                    <td className="py-2.5 text-xs text-slate-400">{s.EMAIL}</td>
                    <td className="py-2.5 font-bold">{s.DEPT_CODE}</td>
                    <td className="py-2.5">Sem {s.SEMESTER}</td>
                    <td className="py-2.5 text-right">
                      <button 
                        onClick={() => handleDeleteUser('student', s.STUDENT_ID)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-oracle-borderDark text-xs uppercase tracking-wider text-slate-500">
                  <th className="pb-3 font-semibold">Teacher Name</th>
                  <th className="pb-3 font-semibold">Employee ID</th>
                  <th className="pb-3 font-semibold">Email</th>
                  <th className="pb-3 font-semibold">Dept</th>
                  <th className="pb-3 font-semibold">Designation</th>
                  <th className="pb-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-oracle-borderDark text-sm">
                {users.teachers.map(t => (
                  <tr key={t.TEACHER_ID} className="hover:bg-slate-500/5">
                    <td className="py-2.5 font-bold">{t.NAME}</td>
                    <td className="py-2.5 text-slate-500 dark:text-slate-400 font-mono text-xs">{t.EMP_ID}</td>
                    <td className="py-2.5 text-xs text-slate-400">{t.EMAIL}</td>
                    <td className="py-2.5 font-bold">{t.DEPT_CODE}</td>
                    <td className="py-2.5 text-xs">{t.DESIGNATION}</td>
                    <td className="py-2.5 text-right">
                      <button 
                        onClick={() => handleDeleteUser('teacher', t.TEACHER_ID)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
