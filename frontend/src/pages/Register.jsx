import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Database, User, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ThemeContext } from '../App';

export default function Register() {
  const [role, setRole] = useState('student'); // 'student' or 'teacher'
  const [departments, setDepartments] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    deptId: '',
    // Student specific
    usn: '',
    semester: '1',
    section: 'A',
    address: '',
    // Teacher specific
    empId: '',
    designation: '',
    qualification: '',
    experience: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const { theme } = useContext(ThemeContext);
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch departments
    axios.get('/api/departments')
      .then(res => {
        setDepartments(res.data);
        if (res.data.length > 0) {
          setFormData(prev => ({ ...prev, deptId: res.data[0].DEPT_ID }));
        }
      })
      .catch(err => console.error('Error fetching departments', err));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        role,
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        deptId: parseInt(formData.deptId),
        ...(role === 'student' ? {
          usn: formData.usn,
          semester: parseInt(formData.semester),
          section: formData.section,
          address: formData.address
        } : {
          empId: formData.empId,
          designation: formData.designation,
          qualification: formData.qualification,
          experience: parseInt(formData.experience) || 0
        })
      };

      await axios.post('/api/auth/register', payload);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 5000);
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Check your values.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Decorative Blur BG */}
      <div className="absolute top-20 right-10 w-72 h-72 bg-oracle-brand/10 rounded-full blur-3xl -z-10"></div>
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -z-10"></div>

      <div className={`max-w-2xl w-full p-8 rounded-3xl transition-all duration-200 ${
        theme === 'dark' ? 'glass-card text-white' : 'glass-card-light text-slate-800'
      }`}>
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-oracle-brand/10 text-oracle-brand rounded-2xl mb-4">
            <Database className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Create Account</h2>
          <p className="mt-2 text-sm text-slate-500">
            Submit credentials to register in the ERP system
          </p>
        </div>

        {/* Success Banner */}
        {success && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Registration Request Received!</p>
              <p className="text-xs text-slate-400 mt-1">
                Your request has been filed under status <strong>PENDING</strong>. The Admin must review and approve your account. Redirecting you to login...
              </p>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm flex items-start gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!success && (
          <>
            {/* Role Tab Selector */}
            <div className="flex gap-2 p-1.5 rounded-2xl bg-slate-900/10 dark:bg-white/5 mb-8">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  role === 'student'
                    ? 'bg-oracle-brand text-white shadow'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <User className="w-4 h-4" />
                Student Signup
              </button>
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  role === 'teacher'
                    ? 'bg-oracle-brand text-white shadow'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Shield className="w-4 h-4" />
                Teacher Signup
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-6">
              {/* Common Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Name</label>
                  <input
                    type="text"
                    required
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Full Name"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                      theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@college.edu"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                      theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Password</label>
                  <input
                    type="password"
                    required
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min 6 characters"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                      theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    required
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="10 digit mobile"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                      theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Department</label>
                  <select
                    name="deptId"
                    value={formData.deptId}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                      theme === 'dark' 
                        ? 'border-oracle-borderDark text-white bg-oracle-cardDark focus:border-oracle-brand' 
                        : 'border-slate-200 text-slate-900 bg-white focus:border-oracle-brand'
                    }`}
                  >
                    {departments.map(d => (
                      <option key={d.DEPT_ID} value={d.DEPT_ID} className="bg-inherit text-slate-950 dark:text-slate-100">
                        {d.NAME} ({d.CODE})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Role Specific Fields */}
                {role === 'student' ? (
                  <>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Student USN / Registration ID</label>
                      <input
                        type="text"
                        required
                        name="usn"
                        value={formData.usn}
                        onChange={handleChange}
                        placeholder="e.g. 1MS22CS054"
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Semester</label>
                      <select
                        name="semester"
                        value={formData.semester}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' 
                            ? 'border-oracle-borderDark text-white bg-oracle-cardDark focus:border-oracle-brand' 
                            : 'border-slate-200 text-slate-900 bg-white focus:border-oracle-brand'
                        }`}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                          <option key={s} value={s} className="bg-inherit text-slate-950 dark:text-slate-100">Semester {s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Section</label>
                      <input
                        type="text"
                        required
                        name="section"
                        value={formData.section}
                        onChange={handleChange}
                        placeholder="e.g. A"
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                        }`}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Home Address</label>
                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        rows="2"
                        placeholder="Complete residential address"
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                        }`}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Teacher Employee ID</label>
                      <input
                        type="text"
                        required
                        name="empId"
                        value={formData.empId}
                        onChange={handleChange}
                        placeholder="e.g. EMP4002"
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Designation</label>
                      <input
                        type="text"
                        required
                        name="designation"
                        value={formData.designation}
                        onChange={handleChange}
                        placeholder="e.g. Assistant Professor"
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Qualification</label>
                      <input
                        type="text"
                        required
                        name="qualification"
                        value={formData.qualification}
                        onChange={handleChange}
                        placeholder="e.g. Ph.D. in DBMS / Machine Learning"
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Experience (Years)</label>
                      <input
                        type="number"
                        required
                        name="experience"
                        value={formData.experience}
                        onChange={handleChange}
                        placeholder="e.g. 8"
                        className={`w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white focus:border-oracle-brand' : 'border-slate-200 text-slate-900 focus:border-oracle-brand'
                        }`}
                      />
                    </div>
                  </>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-semibold text-sm py-3.5 rounded-xl transition-all shadow-lg shadow-orange-500/25 disabled:opacity-50 mt-6"
              >
                {loading ? 'Submitting Registration...' : 'Submit Request'}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="text-oracle-brand hover:underline font-semibold">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
