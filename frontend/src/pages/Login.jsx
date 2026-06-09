import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Database, Lock, Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { AuthContext, ThemeContext } from '../App';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useContext(AuthContext);
  const { theme } = useContext(ThemeContext);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post('/api/auth/login', { email, password });
      const { token, user } = response.data;
      login(user, token);
      
      // Redirect based on role
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'teacher') navigate('/teacher');
      else navigate('/student');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Decorative Gradients */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-oracle-brand/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      <div className={`max-w-md w-full p-8 rounded-3xl transition-all duration-200 ${
        theme === 'dark' ? 'glass-card text-white' : 'glass-card-light text-slate-800'
      }`}>
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-oracle-brand/10 text-oracle-brand rounded-2xl mb-4">
            <Database className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Oracle Academia</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Sign in to access DBMS Laboratory ERP
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm flex items-start gap-2">
            <AlertCircle className="w-4.5 h-4.5 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. admin@college.edu"
                className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none bg-transparent ${
                  theme === 'dark' 
                    ? 'border-oracle-borderDark text-white focus:border-oracle-brand focus:ring-1 focus:ring-oracle-brand' 
                    : 'border-slate-200 text-slate-900 focus:border-oracle-brand focus:ring-1 focus:ring-oracle-brand'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 w-5 h-5 text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full pl-11 pr-11 py-3 rounded-xl border text-sm font-medium transition-all outline-none bg-transparent ${
                  theme === 'dark' 
                    ? 'border-oracle-borderDark text-white focus:border-oracle-brand focus:ring-1 focus:ring-oracle-brand' 
                    : 'border-slate-200 text-slate-900 focus:border-oracle-brand focus:ring-1 focus:ring-oracle-brand'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-semibold text-sm py-3.5 rounded-xl transition-all shadow-lg shadow-orange-500/25 disabled:opacity-50 mt-6"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="text-oracle-brand hover:underline font-semibold">
              Create an account
            </Link>
          </p>
        </div>

        {/* Demo Credentials Guide Box */}
        <div className={`mt-8 p-4 rounded-2xl border text-xs leading-relaxed ${
          theme === 'dark' 
            ? 'bg-slate-950/40 border-oracle-borderDark text-slate-400' 
            : 'bg-slate-100 border-slate-200 text-slate-600'
        }`}>
          <h4 className="font-bold text-oracle-brand mb-1.5 uppercase tracking-wide">Demo Credentials:</h4>
          <ul className="space-y-1 font-mono">
            <li><strong className="text-slate-800 dark:text-slate-200">Admin:</strong> admin@college.edu / admin123</li>
            <li><strong className="text-slate-800 dark:text-slate-200">Student:</strong> aarav.bhat1@student.college.edu / password123</li>
            <li><strong className="text-slate-800 dark:text-slate-200">Teacher:</strong> drananyarao@college.edu / password123</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
