import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Database, LayoutDashboard, Terminal, Compass, Network, 
  Sun, Moon, LogOut, LogIn, UserPlus, ShieldAlert, GraduationCap, Users 
} from 'lucide-react';

import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import SQLWorkbench from './pages/SQLWorkbench';
import DBMSShowcase from './pages/DBMSShowcase';
import SchemaVisualizer from './pages/SchemaVisualizer';

// Auth and Theme contexts
export const AuthContext = createContext(null);
export const ThemeContext = createContext(null);

function AppContent() {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const location = useLocation();
  const navigate = useNavigate();

  // Sidebar Links config based on role
  const getSidebarLinks = () => {
    if (!user) return [];
    
    const links = [];
    
    // Role based dashboards
    if (user.role === 'student') {
      links.push({ path: '/student', label: 'Dashboard', icon: LayoutDashboard });
    } else if (user.role === 'teacher') {
      links.push({ path: '/teacher', label: 'Dashboard', icon: LayoutDashboard });
    } else if (user.role === 'admin') {
      links.push({ path: '/admin', label: 'Admin Panel', icon: LayoutDashboard });
    }

    // Shared lab tools
    links.push(
      { path: '/sql-workbench', label: 'SQL Workbench', icon: Terminal },
      { path: '/dbms-concepts', label: 'DBMS Showcase', icon: Compass },
      { path: '/schema', label: 'Schema Visualizer', icon: Network }
    );

    return links;
  };

  const activeLink = (path) => {
    return location.pathname === path 
      ? 'bg-oracle-brand text-white' 
      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50';
  };

  const activeLinkLight = (path) => {
    return location.pathname === path 
      ? 'bg-oracle-brand text-white shadow-md shadow-orange-500/20' 
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100';
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // If loading or checking token, can show spinner
  const sidebarLinks = getSidebarLinks();
  const showSidebar = user && ['/login', '/register'].indexOf(location.pathname) === -1;

  return (
    <div className={`min-h-screen flex ${theme === 'dark' ? 'dark bg-oracle-dark text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      {showSidebar && (
        <aside className={`w-64 flex-shrink-0 flex flex-col border-r transition-colors duration-200 ${
          theme === 'dark' ? 'bg-[#0a0f1d] border-oracle-borderDark' : 'bg-white border-slate-200'
        }`}>
          {/* Brand Header */}
          <div className="h-16 flex items-center px-6 gap-3 border-b border-inherit">
            <div className="bg-oracle-brand p-1.5 rounded-lg text-white">
              <Database className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="font-extrabold text-md tracking-wider leading-none text-oracle-brand">ORACLE</h1>
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">academia erp</span>
            </div>
          </div>

          {/* User badge */}
          <div className="p-4 border-b border-inherit bg-slate-900/10 dark:bg-white/5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center text-oracle-brand font-bold uppercase text-lg border border-oracle-brand/30">
              {user.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <h2 className="font-semibold text-sm truncate">{user.name}</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize font-medium">{user.role} Portal</p>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto">
            {sidebarLinks.map(link => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    theme === 'dark' ? activeLink(link.path) : activeLinkLight(link.path)
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* System Control Foot */}
          <div className="p-4 border-t border-inherit space-y-2">
            <button
              onClick={toggleTheme}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                theme === 'dark' 
                  ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4.5 h-4.5 text-yellow-500" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4.5 h-4.5 text-slate-600" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-500/10 transition-all duration-150"
            >
              <LogOut className="w-4.5 h-4.5" />
              <span>Logout</span>
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto relative">
        <div className="p-6 md:p-8 max-w-7xl w-full mx-auto">
          <Routes>
            <Route path="/login" element={!user ? <Login /> : <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'teacher' ? '/teacher' : '/student'} />} />
            <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
            
            {/* Protected Student Route */}
            <Route path="/student" element={user && user.role === 'student' ? <StudentDashboard /> : <Navigate to="/login" />} />
            
            {/* Protected Teacher Route */}
            <Route path="/teacher" element={user && user.role === 'teacher' ? <TeacherDashboard /> : <Navigate to="/login" />} />
            
            {/* Protected Admin Route */}
            <Route path="/admin" element={user && user.role === 'admin' ? <AdminDashboard /> : <Navigate to="/login" />} />
            
            {/* Protected Lab Tools Routes */}
            <Route path="/sql-workbench" element={user ? <SQLWorkbench /> : <Navigate to="/login" />} />
            <Route path="/dbms-concepts" element={user ? <DBMSShowcase /> : <Navigate to="/login" />} />
            <Route path="/schema" element={user ? <SchemaVisualizer /> : <Navigate to="/login" />} />
            
            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [loading, setLoading] = useState(true);

  // Load user and theme from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    const savedTheme = localStorage.getItem('theme') || 'dark';

    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser));
    }
    setTheme(savedTheme);
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', nextTheme);
    setTheme(nextTheme);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <Database className="w-12 h-12 text-[#ff5335] animate-bounce" />
          <h2 className="text-xl font-bold tracking-widest">LOADING ERP DATABASE...</h2>
        </div>
      </div>
    );
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <AuthContext.Provider value={{ user, login, logout }}>
        <Router>
          <AppContent />
        </Router>
      </AuthContext.Provider>
    </ThemeContext.Provider>
  );
}
