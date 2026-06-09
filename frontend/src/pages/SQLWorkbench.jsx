import React, { useState, useEffect, useRef, useContext } from 'react';
import axios from 'axios';
import { 
  Terminal, Play, Clock, Save, Download, FileSpreadsheet, 
  Trash2, Database, AlertCircle, FileText, CheckCircle 
} from 'lucide-react';
import { ThemeContext } from '../App';

const DEFAULT_SAVED_QUERIES = [
  { label: 'Select All Students', query: 'SELECT * FROM STUDENTS;' },
  { label: 'Select High Performing Students', query: 'SELECT STUDENT_ID, STUDENT_NAME, EMAIL, DEPARTMENT_NAME FROM STUDENT_SUMMARY_VIEW WHERE STUDENT_ID IN (SELECT STUDENT_ID FROM MARKS WHERE MARKS_OBTAINED > 80);' },
  { label: 'Select Attendance Shortages', query: 'SELECT * FROM ATTENDANCE_VIEW WHERE ATTENDANCE_PERCENTAGE < 75;' },
  { label: 'Select Teacher Details', query: 'SELECT NAME, EMP_ID, EMAIL, DESIGNATION FROM TEACHERS;' },
  { label: 'Find CSE Course List', query: 'SELECT * FROM COURSES WHERE DEPT_ID = 1;' }
];

export default function SQLWorkbench() {
  const { theme } = useContext(ThemeContext);
  const [query, setQuery] = useState('SELECT * FROM STUDENTS LIMIT 5;');
  const [history, setHistory] = useState([]);
  const [savedQueries, setSavedQueries] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('saved'); // 'saved', 'history'

  const terminalEndRef = useRef(null);

  const loadHistory = () => {
    axios.get('/api/sql/history')
      .then(res => setHistory(res.data))
      .catch(err => console.error('Error fetching query history', err));
  };

  useEffect(() => {
    loadHistory();
    // Load custom saved queries from localStorage
    const saved = localStorage.getItem('user_saved_queries');
    if (saved) {
      setSavedQueries(JSON.parse(saved));
    } else {
      setSavedQueries(DEFAULT_SAVED_QUERIES);
    }
  }, []);

  const runQuery = async (queryText = query) => {
    if (!queryText.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await axios.post('/api/sql/execute', { query: queryText });
      setResult(res.data);
      loadHistory();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      loadHistory();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveQuery = () => {
    if (!query.trim()) return;
    const label = prompt('Enter a label for this query:');
    if (!label) return;

    const newSaved = [...savedQueries, { label, query }];
    setSavedQueries(newSaved);
    localStorage.setItem('user_saved_queries', JSON.stringify(newSaved));
  };

  const handleDeleteSaved = (index, e) => {
    e.stopPropagation();
    const newSaved = savedQueries.filter((_, idx) => idx !== index);
    setSavedQueries(newSaved);
    localStorage.setItem('user_saved_queries', JSON.stringify(newSaved));
  };

  // CSV Exporter
  const exportToCSV = () => {
    if (!result || !result.rows || result.rows.length === 0) return;
    
    const headers = result.columns.join(',');
    const rows = result.rows.map(row => 
      result.columns.map(col => {
        let val = row[col] === null ? '' : row[col];
        if (typeof val === 'string' && val.includes(',')) val = `"${val}"`;
        return val;
      }).join(',')
    );
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `sql_result_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Report PDF Fallback
  const printReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in print:p-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <span className="text-oracle-brand font-bold text-xs uppercase tracking-widest">Database Lab Workbench</span>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
            <Terminal className="w-8 h-8 text-oracle-brand" />
            Oracle SQL Developer Console
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Sidebar panels */}
        <div className={`p-6 rounded-3xl lg:col-span-1 border transition-all print:hidden ${
          theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
        }`}>
          {/* Sidebar Tab switches */}
          <div className="flex p-0.5 bg-slate-900/10 dark:bg-white/5 rounded-xl mb-4 border border-slate-200 dark:border-oracle-borderDark">
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                activeTab === 'saved' ? 'bg-oracle-brand text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Saved Queries
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                activeTab === 'history' ? 'bg-oracle-brand text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Query Log
            </button>
          </div>

          <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
            {activeTab === 'saved' ? (
              savedQueries.map((q, idx) => (
                <div
                  key={idx}
                  onClick={() => setQuery(q.query)}
                  className={`p-3 rounded-xl border text-xs font-medium cursor-pointer transition-all flex items-start justify-between group ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border-oracle-borderDark hover:border-oracle-brand/40 text-slate-300' 
                      : 'bg-slate-50 border-slate-200 hover:border-oracle-brand/40 text-slate-700'
                  }`}
                >
                  <div className="space-y-1 overflow-hidden">
                    <p className="font-bold truncate text-slate-800 dark:text-slate-200">{q.label}</p>
                    <p className="font-mono text-[10px] text-slate-500 truncate">{q.query}</p>
                  </div>
                  <button 
                    onClick={(e) => handleDeleteSaved(idx, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-rose-500 hover:bg-rose-500/10 rounded transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            ) : (
              history.map((h) => (
                <div
                  key={h.ID}
                  onClick={() => setQuery(h.QUERY)}
                  className={`p-3 rounded-xl border text-xs font-mono cursor-pointer transition-all space-y-1.5 ${
                    h.STATUS === 'SUCCESS' 
                      ? 'border-emerald-500/10 bg-emerald-500/5 text-emerald-500' 
                      : 'border-rose-500/10 bg-rose-500/5 text-rose-500'
                  }`}
                >
                  <p className="line-clamp-2 leading-relaxed text-[11px] font-bold">{h.QUERY}</p>
                  <div className="flex items-center justify-between text-[9px] text-slate-500 font-sans">
                    <span>{h.DURATION_MS} ms</span>
                    <span>{h.EXECUTED_AT.split(' ')[1] || 'Just now'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Editor & Results Console */}
        <div className="lg:col-span-3 space-y-6">
          {/* Terminal Console */}
          <div className="rounded-3xl overflow-hidden bg-oracle-terminalBg border border-oracle-borderDark shadow-2xl transition-all print:hidden">
            {/* Terminal Header bar */}
            <div className="h-10 bg-slate-900 border-b border-oracle-borderDark px-5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-rose-500 rounded-full"></div>
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                <span className="text-xs text-slate-500 font-bold ml-2 font-mono">SQL*Plus - interactive_session</span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleSaveQuery}
                  className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-all uppercase"
                >
                  <Save className="w-3 h-3" />
                  <span>Save</span>
                </button>
                <button
                  onClick={() => runQuery()}
                  disabled={loading}
                  className="flex items-center gap-1 px-3 py-0.5 rounded bg-oracle-brand hover:bg-orange-600 text-white text-[10px] font-bold transition-all uppercase"
                >
                  <Play className="w-3 h-3" />
                  <span>{loading ? 'Running...' : 'Run [Ctrl+Enter]'}</span>
                </button>
              </div>
            </div>

            {/* Prompt Console Editor */}
            <div className="p-5 flex gap-3 text-slate-200">
              <span className="font-mono text-oracle-brand font-bold mt-1 select-none">SQL&gt;</span>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.ctrlKey) {
                    e.preventDefault();
                    runQuery();
                  }
                }}
                rows="4"
                className="w-full bg-transparent font-mono text-sm leading-relaxed border-none outline-none resize-y text-orange-400"
                placeholder="Write your SQL command here..."
              />
            </div>
          </div>

          {/* Results Block */}
          {(result || error) && (
            <div className={`p-6 rounded-3xl border transition-all ${
              theme === 'dark' ? 'glass-card' : 'glass-card-light'
            }`}>
              {/* Header metrics */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-oracle-borderDark pb-4 mb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-500">Execution Results</h3>
                  
                  {result && (
                    <>
                      <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-bold font-mono">
                        SUCCESS
                      </span>
                      <span className="text-xs text-slate-400 font-semibold font-mono">
                        Rows: {result.rowCount ?? result.affectedRows} &bull; Time: {result.durationMs}ms
                      </span>
                    </>
                  )}
                  {error && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-rose-500/10 text-rose-500 border border-rose-500/20 text-xs font-bold font-mono flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      ERROR
                    </span>
                  )}
                </div>

                {/* Exporter Controls */}
                {result && result.rows && result.rows.length > 0 && (
                  <div className="flex gap-2 print:hidden">
                    <button
                      onClick={exportToCSV}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-oracle-borderDark rounded-xl text-xs font-bold hover:bg-slate-500/5 transition-all text-emerald-500"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>CSV</span>
                    </button>
                    <button
                      onClick={printReport}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-oracle-borderDark rounded-xl text-xs font-bold hover:bg-slate-500/5 transition-all text-blue-500"
                    >
                      <Download className="w-4 h-4" />
                      <span>PDF Report</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Execution plan notice */}
              {result && result.executionPlan && (
                <div className="p-3 bg-slate-900/40 border border-oracle-borderDark rounded-xl text-[11px] font-mono text-slate-400 mb-4 flex items-center gap-1.5">
                  <span className="text-oracle-brand font-bold uppercase text-[9px] px-1.5 py-0.5 rounded bg-orange-500/15">Execution Plan</span>
                  <span>{result.executionPlan}</span>
                </div>
              )}

              {/* Data Table */}
              {result && result.rows && result.rows.length > 0 && (
                <div className="overflow-x-auto max-h-[350px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-oracle-borderDark bg-slate-900/10 dark:bg-white/5 uppercase tracking-wider text-slate-500">
                        {result.columns.map(col => (
                          <th key={col} className="p-2.5 font-bold">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-oracle-borderDark">
                      {result.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-500/5">
                          {result.columns.map(col => (
                            <td key={col} className="p-2.5 max-w-[200px] truncate text-slate-300">
                              {row[col] === null ? <span className="text-slate-600 font-bold font-sans">NULL</span> : row[col].toString()}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* DML Feedback Messages */}
              {result && !result.rows && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-mono flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{result.message}</span>
                </div>
              )}

              {/* Error Box */}
              {error && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-mono">
                  <p className="font-bold mb-1">ORA-00942: Table or View does not exist (SQLite Equivalent Error):</p>
                  <p className="bg-rose-950/20 p-2.5 rounded-lg border border-rose-500/10 select-all">{error}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
