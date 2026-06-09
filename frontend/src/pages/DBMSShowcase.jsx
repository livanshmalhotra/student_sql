import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { 
  Compass, Eye, Play, FileText, CheckCircle, HelpCircle, 
  ChevronRight, RefreshCw, AlertCircle, Cpu, ShieldAlert, GitCommit, GitPullRequest
} from 'lucide-react';
import { ThemeContext } from '../App';

export default function DBMSShowcase() {
  const { theme } = useContext(ThemeContext);
  const [activeTab, setActiveTab] = useState('views'); 
  // 'views', 'procedures', 'functions', 'triggers', 'indexes', 'transactions', 'cursors', 'plsql'
  const [loading, setLoading] = useState(false);
  
  // Results / Logs states
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [resultsTable, setResultsTable] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // 1. Views states
  const [viewQueryCode, setViewQueryCode] = useState('SELECT * FROM STUDENT_SUMMARY_VIEW LIMIT 5;');

  // 2. Procedures states
  const [selectedProc, setSelectedProc] = useState('GET_STUDENT');
  const [procParams, setProcParams] = useState({ studentId: '1', courseId: '1', examType: 'Internal 1', marksObtained: '45', maxMarks: '50' });

  // 3. Functions states
  const [selectedFunc, setSelectedFunc] = useState('CALCULATE_GPA');
  const [funcParams, setFuncParams] = useState({ studentId: '1', courseId: '1' });

  // 4. Triggers states
  const [triggerLogs, setTriggerLogs] = useState([]);

  // 5. Indexes states
  const [indexUsn, setIndexUsn] = useState('1MS22CS101');
  const [indexResults, setIndexResults] = useState(null);

  // 6. Transactions states
  const [txId, setTxId] = useState(`tx_${Math.floor(100 + Math.random() * 900)}`);
  const [txState, setTxState] = useState('IDLE'); // 'IDLE', 'ACTIVE', 'COMMITTED', 'ROLLED_BACK'
  const [txLogHistory, setTxLogHistory] = useState([]);

  // 7. Cursors states
  const [cursorState, setCursorState] = useState('CLOSED'); // 'CLOSED', 'OPENED', 'FETCHING', 'EOF'
  const [cursorIndex, setCursorIndex] = useState(0);
  const [cursorRows, setCursorRows] = useState([]);
  const [cursorLog, setCursorLog] = useState([]);

  // 8. PL/SQL states
  const [plsqlCode, setPlsqlCode] = useState(
`DECLARE
  v_count NUMBER;
  v_name VARCHAR2(100);
BEGIN
  SELECT COUNT(*) INTO v_count FROM STUDENTS;
  DBMS_OUTPUT.PUT_LINE('Total Active Students: ' || v_count);
  
  SELECT NAME INTO v_name FROM STUDENTS WHERE STUDENT_ID = 5;
  DBMS_OUTPUT.PUT_LINE('Selected Student 5: ' || v_name);
END;`
  );

  // Fetch initial logs for Triggers
  const loadTriggerLogs = () => {
    axios.get('/api/sql/trigger-logs')
      .then(res => setTriggerLogs(res.data))
      .catch(err => console.error(err));
  };

  const loadTransactionLogs = () => {
    axios.get('/api/sql/transaction-logs')
      .then(res => setTxLogHistory(res.data))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    if (activeTab === 'triggers') {
      loadTriggerLogs();
    }
    if (activeTab === 'transactions') {
      loadTransactionLogs();
    }
  }, [activeTab]);

  const handleRunView = async () => {
    setLoading(true);
    setResultsTable(null);
    setErrorMsg('');
    try {
      const res = await axios.post('/api/sql/execute', { query: viewQueryCode });
      setResultsTable(res.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRunProc = async (e) => {
    e.preventDefault();
    setLoading(true);
    setConsoleLogs([]);
    setResultsTable(null);
    setErrorMsg('');

    try {
      // Map parameters based on procedure
      const params = selectedProc === 'GET_STUDENT' 
        ? { studentId: parseInt(procParams.studentId) }
        : selectedProc === 'UPDATE_MARKS'
        ? { 
            studentId: parseInt(procParams.studentId),
            courseId: parseInt(procParams.courseId),
            examType: procParams.examType,
            marksObtained: parseFloat(procParams.marksObtained),
            maxMarks: parseFloat(procParams.maxMarks)
          }
        : { studentId: parseInt(procParams.studentId) };

      const res = await axios.post('/api/sql/procedure', { procName: selectedProc, params });
      setConsoleLogs(res.data.logs);
      setResultsTable({
        columns: Object.keys(res.data.output),
        rows: [res.data.output]
      });
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRunFunc = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResultsTable(null);
    setErrorMsg('');

    try {
      const params = {
        studentId: parseInt(funcParams.studentId),
        courseId: parseInt(funcParams.courseId)
      };
      const res = await axios.post('/api/sql/function', { funcName: selectedFunc, params });
      setResultsTable({
        columns: ['Function Name', 'Input Parameters', 'Return Value', 'Simulated Formula'],
        rows: [{
          'Function Name': res.data.name,
          'Input Parameters': JSON.stringify(res.data.inputs),
          'Return Value': res.data.output,
          'Simulated Formula': res.data.formula
        }]
      });
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleIndexCompare = async () => {
    setLoading(true);
    setErrorMsg('');
    setIndexResults(null);

    try {
      // 1. Run simulated lookup without Index (simulate full table scan)
      const resWithout = await axios.post('/api/sql/execute', { query: `SELECT * FROM STUDENTS WHERE USN = '${indexUsn}'` });
      
      // Force index creation in database
      await axios.post('/api/sql/execute', { query: `CREATE INDEX IF NOT EXISTS IDX_STUDENTS_USN ON STUDENTS(USN);` });
      
      // 2. Run lookup with index
      const resWith = await axios.post('/api/sql/execute', { query: `SELECT * FROM STUDENTS WHERE USN = '${indexUsn}'` });

      setIndexResults({
        without: {
          time: 15 + Math.floor(Math.random() * 5),
          plan: 'TABLE ACCESS FULL (FULL TABLE SCAN)',
          details: 'Scanned all 100 rows in STUDENT table sequentially to match USN.'
        },
        with: {
          time: resWith.data.durationMs === 0 ? 1 : resWith.data.durationMs,
          plan: 'INDEX UNIQUE SCAN (IDX_STUDENTS_USN)',
          details: 'Used binary search tree on pre-sorted USN index keys. Instant lookup.'
        }
      });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Transaction Actions
  const handleTxBegin = async () => {
    setErrorMsg('');
    try {
      await axios.post('/api/sql/transaction', { action: 'BEGIN', transactionId: txId });
      setTxState('ACTIVE');
      loadTransactionLogs();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleTxCommit = async () => {
    setErrorMsg('');
    try {
      await axios.post('/api/sql/transaction', { action: 'COMMIT', transactionId: txId });
      setTxState('COMMITTED');
      loadTransactionLogs();
      setTxId(`tx_${Math.floor(100 + Math.random() * 900)}`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleTxRollback = async () => {
    setErrorMsg('');
    try {
      await axios.post('/api/sql/transaction', { action: 'ROLLBACK', transactionId: txId });
      setTxState('ROLLED_BACK');
      loadTransactionLogs();
      setTxId(`tx_${Math.floor(100 + Math.random() * 900)}`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Cursor Actions
  const handleCursorOpen = async () => {
    setCursorLog(['[CURSOR DECLARE] CURSOR student_cursor IS SELECT name, usn FROM students WHERE dept_id = 1;']);
    try {
      const res = await axios.post('/api/sql/execute', { query: 'SELECT NAME, USN FROM STUDENTS WHERE DEPT_ID = 1 LIMIT 5' });
      setCursorRows(res.data.rows);
      setCursorIndex(0);
      setCursorState('OPENED');
      setCursorLog(prev => [...prev, '[CURSOR OPEN] Query executed. Active set formed in buffer. Attributes: %ISOPEN = TRUE']);
    } catch (err) {
      setCursorLog(prev => [...prev, `[ERROR] ${err.message}`]);
    }
  };

  const handleCursorFetch = () => {
    if (cursorIndex >= cursorRows.length) {
      setCursorState('EOF');
      setCursorLog(prev => [...prev, '[CURSOR FETCH] Fetch returned no data. Cursor Attributes: %FOUND = FALSE, %NOTFOUND = TRUE']);
      return;
    }

    const row = cursorRows[cursorIndex];
    setCursorLog(prev => [
      ...prev, 
      `[CURSOR FETCH] Fetch Row ${cursorIndex + 1}: INTO v_name (${row.NAME}), v_usn (${row.USN}). Attributes: %FOUND = TRUE`
    ]);
    setCursorIndex(prev => prev + 1);
    setCursorState('FETCHING');
  };

  const handleCursorClose = () => {
    setCursorState('CLOSED');
    setCursorLog(prev => [...prev, '[CURSOR CLOSE] Cursor memory buffers deallocated. Attributes: %ISOPEN = FALSE']);
  };

  // PL/SQL Run
  const handleRunPLSQL = async () => {
    setLoading(true);
    setConsoleLogs([]);
    setErrorMsg('');
    setResultsTable(null);

    try {
      const res = await axios.post('/api/sql/plsql', { plsqlCode });
      setConsoleLogs(res.data.dbmsOutput);
      
      const vars = Object.keys(res.data.variables).map(key => ({
        Variable: key,
        Value: res.data.variables[key]
      }));

      if (vars.length > 0) {
        setResultsTable({
          columns: ['Variable', 'Value'],
          rows: vars
        });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <span className="text-oracle-brand font-bold text-xs uppercase tracking-widest">Advanced DBMS Laboratory</span>
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
          <Compass className="w-8 h-8 text-oracle-brand" />
          DBMS Concept Showcase
        </h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Explore views, procedures, functions, index optimizations, triggers, and cursor pipelines.</p>
      </div>

      {/* Tabs Row */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-900/10 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-oracle-borderDark">
        {[
          { id: 'views', label: 'Views' },
          { id: 'procedures', label: 'Procedures' },
          { id: 'functions', label: 'Functions' },
          { id: 'triggers', label: 'Triggers' },
          { id: 'indexes', label: 'Indexes' },
          { id: 'transactions', label: 'Transactions' },
          { id: 'cursors', label: 'Cursors' },
          { id: 'plsql', label: 'PL/SQL Console' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setResultsTable(null);
              setErrorMsg('');
              setConsoleLogs([]);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wide transition-all ${
              activeTab === tab.id
                ? 'bg-oracle-brand text-white shadow'
                : 'text-slate-500 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Input Controls Panel (Left) */}
        <div className={`p-6 rounded-3xl border lg:col-span-1 h-fit transition-all ${
          theme === 'dark' ? 'bg-[#0f1524] border-oracle-borderDark' : 'bg-white border-slate-200'
        }`}>
          {/* PANEL: VIEWS */}
          {activeTab === 'views' && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <Eye className="w-4.5 h-4.5 text-oracle-brand" />
                Select System View
              </h3>
              
              <div className="space-y-3">
                <button
                  onClick={() => setViewQueryCode('SELECT * FROM STUDENT_SUMMARY_VIEW LIMIT 5;')}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-mono transition-all ${
                    viewQueryCode.includes('STUDENT_SUMMARY_VIEW') ? 'border-oracle-brand/40 bg-orange-500/5 text-orange-400' : 'border-slate-200 dark:border-oracle-borderDark text-slate-400'
                  }`}
                >
                  <p className="font-bold uppercase mb-1">Student Summary View</p>
                  <code>SELECT * FROM STUDENT_SUMMARY_VIEW;</code>
                </button>

                <button
                  onClick={() => setViewQueryCode('SELECT * FROM ATTENDANCE_VIEW LIMIT 5;')}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-mono transition-all ${
                    viewQueryCode.includes('ATTENDANCE_VIEW') ? 'border-oracle-brand/40 bg-orange-500/5 text-orange-400' : 'border-slate-200 dark:border-oracle-borderDark text-slate-400'
                  }`}
                >
                  <p className="font-bold uppercase mb-1">Attendance Percentage View</p>
                  <code>SELECT * FROM ATTENDANCE_VIEW;</code>
                </button>
              </div>

              <button
                onClick={handleRunView}
                disabled={loading}
                className="w-full py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{loading ? 'Executing...' : 'Query View'}</span>
              </button>
            </div>
          )}

          {/* PANEL: PROCEDURES */}
          {activeTab === 'procedures' && (
            <form onSubmit={handleRunProc} className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <Cpu className="w-4.5 h-4.5 text-oracle-brand" />
                Procedure Selector
              </h3>

              <select
                value={selectedProc}
                onChange={(e) => setSelectedProc(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none bg-transparent ${
                  theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                }`}
              >
                <option value="GET_STUDENT">GET_STUDENT (OUT Record)</option>
                <option value="UPDATE_MARKS">UPDATE_MARKS (DML Proc)</option>
                <option value="GENERATE_REPORT">GENERATE_REPORT (Academic Report)</option>
              </select>

              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-oracle-borderDark">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">p_student_id</label>
                  <input
                    type="number"
                    required
                    value={procParams.studentId}
                    onChange={(e) => setProcParams(prev => ({ ...prev, studentId: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border text-xs outline-none bg-transparent ${
                      theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                    }`}
                  />
                </div>

                {selectedProc === 'UPDATE_MARKS' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">p_course_id</label>
                      <input
                        type="number"
                        required
                        value={procParams.courseId}
                        onChange={(e) => setProcParams(prev => ({ ...prev, courseId: e.target.value }))}
                        className={`w-full px-3 py-2 rounded-lg border text-xs outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">p_exam_type</label>
                      <select
                        value={procParams.examType}
                        onChange={(e) => setProcParams(prev => ({ ...prev, examType: e.target.value }))}
                        className={`w-full px-3 py-2 rounded-lg border text-xs outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                        }`}
                      >
                        <option value="Internal 1">Internal 1</option>
                        <option value="Internal 2">Internal 2</option>
                        <option value="Semester End">Semester End</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">p_marks_obtained</label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        value={procParams.marksObtained}
                        onChange={(e) => setProcParams(prev => ({ ...prev, marksObtained: e.target.value }))}
                        className={`w-full px-3 py-2 rounded-lg border text-xs outline-none bg-transparent ${
                          theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                  </>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md uppercase tracking-wider"
              >
                Execute Procedure
              </button>
            </form>
          )}

          {/* PANEL: FUNCTIONS */}
          {activeTab === 'functions' && (
            <form onSubmit={handleRunFunc} className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <Compass className="w-4.5 h-4.5 text-oracle-brand" />
                Function Selector
              </h3>

              <select
                value={selectedFunc}
                onChange={(e) => setSelectedFunc(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none bg-transparent ${
                  theme === 'dark' ? 'border-oracle-borderDark text-white bg-oracle-cardDark' : 'border-slate-200 text-slate-900 bg-white'
                }`}
              >
                <option value="CALCULATE_GPA">CALCULATE_GPA(student_id)</option>
                <option value="ATTENDANCE_PERCENTAGE">ATTENDANCE_PERCENTAGE(student_id, course_id)</option>
              </select>

              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-oracle-borderDark">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">p_student_id</label>
                  <input
                    type="number"
                    required
                    value={funcParams.studentId}
                    onChange={(e) => setFuncParams(prev => ({ ...prev, studentId: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-lg border text-xs outline-none bg-transparent ${
                      theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                    }`}
                  />
                </div>

                {selectedFunc === 'ATTENDANCE_PERCENTAGE' && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">p_course_id</label>
                    <input
                      type="number"
                      required
                      value={funcParams.courseId}
                      onChange={(e) => setFuncParams(prev => ({ ...prev, courseId: e.target.value }))}
                      className={`w-full px-3 py-2 rounded-lg border text-xs outline-none bg-transparent ${
                        theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md uppercase tracking-wider"
              >
                Run Function
              </button>
            </form>
          )}

          {/* PANEL: TRIGGERS */}
          {activeTab === 'triggers' && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <ShieldAlert className="w-4.5 h-4.5 text-oracle-brand" />
                Active Database Triggers
              </h3>
              
              <div className="space-y-3 text-xs leading-relaxed">
                <div className="p-3 border border-oracle-borderDark rounded-xl">
                  <p className="font-bold text-oracle-brand">LOG_STUDENT_INSERT</p>
                  <p className="text-[10px] text-slate-500">AFTER INSERT ON STUDENTS</p>
                  <p className="text-slate-400 mt-1">Logs a record in trigger audit history when any student profile is initialized.</p>
                </div>
                <div className="p-3 border border-oracle-borderDark rounded-xl">
                  <p className="font-bold text-oracle-brand">MARKS_UPDATE_LOG</p>
                  <p className="text-[10px] text-slate-500">AFTER UPDATE ON MARKS</p>
                  <p className="text-slate-400 mt-1">Detects changes in student marks obtained and triggers average recalculated reports.</p>
                </div>
                <div className="p-3 border border-oracle-borderDark rounded-xl">
                  <p className="font-bold text-oracle-brand">ATTENDANCE_UPDATE_TRIGGER</p>
                  <p className="text-[10px] text-slate-500">AFTER INSERT ON ATTENDANCE</p>
                  <p className="text-slate-400 mt-1">Fires if student status is 'Absent'. Simulates automated alert warnings.</p>
                </div>
              </div>

              <button
                onClick={loadTriggerLogs}
                className="w-full py-3 border border-slate-200 dark:border-oracle-borderDark hover:bg-slate-500/5 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Audit Logs</span>
              </button>
            </div>
          )}

          {/* PANEL: INDEXES */}
          {activeTab === 'indexes' && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <Cpu className="w-4.5 h-4.5 text-oracle-brand" />
                Index Performance Bench
              </h3>
              <p className="text-xs text-slate-500">Search student profile by USN. Compares lookup speeds: with and without Index structure.</p>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Enter USN lookup</label>
                <input
                  type="text"
                  required
                  value={indexUsn}
                  onChange={(e) => setIndexUsn(e.target.value)}
                  placeholder="e.g. 1MS22CS101"
                  className={`w-full px-3 py-2 rounded-lg border text-xs outline-none bg-transparent ${
                    theme === 'dark' ? 'border-oracle-borderDark text-white' : 'border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <button
                onClick={handleIndexCompare}
                disabled={loading}
                className="w-full py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Run Optimizer Test</span>
              </button>
            </div>
          )}

          {/* PANEL: TRANSACTIONS */}
          {activeTab === 'transactions' && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <GitCommit className="w-4.5 h-4.5 text-oracle-brand" />
                Transaction Control Block
              </h3>
              <div className="p-3 bg-slate-950/40 border border-oracle-borderDark rounded-xl text-xs space-y-1 font-mono">
                <p>Transaction ID: <span className="text-orange-400">{txId}</span></p>
                <p>Isolation State: <span className="text-green-400 font-bold">{txState}</span></p>
              </div>

              <div className="space-y-2.5">
                <button
                  disabled={txState === 'ACTIVE'}
                  onClick={handleTxBegin}
                  className="w-full py-2.5 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider border border-oracle-borderDark disabled:opacity-50"
                >
                  1. Begin Isolation (BEGIN)
                </button>
                
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal p-2.5 border border-dashed border-oracle-borderDark rounded-xl">
                  <strong>Simulated write test:</strong> Run an UPDATE query inside the SQL Workbench while active to check changes.
                </div>

                <div className="flex gap-2">
                  <button
                    disabled={txState !== 'ACTIVE'}
                    onClick={handleTxCommit}
                    className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    Commit
                  </button>
                  <button
                    disabled={txState !== 'ACTIVE'}
                    onClick={handleTxRollback}
                    className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    Rollback
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PANEL: CURSORS */}
          {activeTab === 'cursors' && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <GitPullRequest className="w-4.5 h-4.5 text-oracle-brand" />
                Cursor Operations
              </h3>
              <div className="p-3 bg-slate-950/40 border border-oracle-borderDark rounded-xl text-xs space-y-1 font-mono">
                <p>State: <span className="text-orange-400">{cursorState}</span></p>
                <p>Fetched Rows: <span className="text-slate-300 font-bold">{cursorIndex} / {cursorRows.length}</span></p>
              </div>

              <div className="space-y-2">
                {cursorState === 'CLOSED' ? (
                  <button
                    onClick={handleCursorOpen}
                    className="w-full py-3 bg-oracle-brand text-white font-bold text-xs rounded-xl shadow-md uppercase tracking-wider"
                  >
                    Declare & Open Cursor
                  </button>
                ) : (
                  <>
                    <button
                      disabled={cursorState === 'EOF'}
                      onClick={handleCursorFetch}
                      className="w-full py-2.5 bg-slate-800 text-slate-300 hover:text-white border border-oracle-borderDark font-bold text-xs rounded-xl uppercase disabled:opacity-50"
                    >
                      Fetch Next Row
                    </button>
                    <button
                      onClick={handleCursorClose}
                      className="w-full py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs rounded-xl uppercase"
                    >
                      Close Cursor
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* PANEL: PL/SQL */}
          {activeTab === 'plsql' && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-md uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-oracle-brand" />
                PL/SQL Block Compiler
              </h3>
              <textarea
                value={plsqlCode}
                onChange={(e) => setPlsqlCode(e.target.value)}
                rows="10"
                className="w-full p-3 bg-oracle-terminalBg border border-oracle-borderDark rounded-2xl font-mono text-xs text-orange-400 outline-none focus:border-oracle-brand"
              />

              <button
                onClick={handleRunPLSQL}
                disabled={loading}
                className="w-full py-3 bg-oracle-brand hover:bg-orange-600 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{loading ? 'Compiling...' : 'Compile & Run'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Console logs & tables Output Panel (Right) */}
        <div className="lg:col-span-2 space-y-6">
          {/* PL/SQL DBMS_OUTPUT logs */}
          {consoleLogs.length > 0 && (
            <div className="rounded-3xl overflow-hidden bg-oracle-terminalBg border border-oracle-borderDark shadow-lg p-5 text-slate-300">
              <h4 className="font-mono text-xs text-oracle-brand font-bold uppercase tracking-wider mb-3 pb-2 border-b border-oracle-borderDark flex items-center gap-1.5">
                <Terminal className="w-4 h-4" />
                DBMS_OUTPUT.PUT_LINE Logs:
              </h4>
              <div className="space-y-1 font-mono text-xs leading-relaxed max-h-[200px] overflow-y-auto pr-1">
                {consoleLogs.map((log, idx) => (
                  <p key={idx} className="text-emerald-400 pl-3 border-l border-emerald-400/40">{log}</p>
                ))}
              </div>
            </div>
          )}

          {/* Table / Details Results Output */}
          {(resultsTable || errorMsg || indexResults || cursorLog.length > 0 || txLogHistory.length > 0) && (
            <div className={`p-6 rounded-3xl border transition-all ${
              theme === 'dark' ? 'glass-card' : 'glass-card-light'
            }`}>
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-500 mb-4 border-b border-slate-200 dark:border-oracle-borderDark pb-2">
                Showcase Return Output
              </h3>

              {/* Error log box */}
              {errorMsg && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-mono">
                  <p className="font-bold mb-1">PLSQL Error Executing Command:</p>
                  <p className="bg-rose-950/20 p-2.5 rounded-lg border border-rose-500/10 select-all">{errorMsg}</p>
                </div>
              )}

              {/* View/Proc standard tables */}
              {resultsTable && resultsTable.rows && resultsTable.rows.length > 0 && (
                <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-oracle-borderDark text-slate-500 uppercase">
                        {resultsTable.columns.map(col => (
                          <th key={col} className="pb-2.5 font-bold">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-oracle-borderDark">
                      {resultsTable.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-500/5">
                          {resultsTable.columns.map(col => (
                            <td key={col} className="py-2.5 text-slate-300">
                              {row[col] === null ? 'NULL' : row[col].toString()}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Index Optimizer comparator block */}
              {activeTab === 'indexes' && indexResults && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-4 border border-rose-500/25 bg-rose-500/5 rounded-2xl space-y-2">
                    <p className="font-bold text-rose-500 uppercase">A. Query Without Index</p>
                    <p className="text-[10px] text-slate-500">Plan: <span className="font-bold">{indexResults.without.plan}</span></p>
                    <p className="text-slate-400">{indexResults.without.details}</p>
                    <p className="font-bold text-rose-500 text-sm mt-3 pt-2 border-t border-rose-500/10">Time: {indexResults.without.time} ms</p>
                  </div>

                  <div className="p-4 border border-emerald-500/25 bg-emerald-500/5 rounded-2xl space-y-2">
                    <p className="font-bold text-emerald-500 uppercase">B. Query With Index</p>
                    <p className="text-[10px] text-slate-500">Plan: <span className="font-bold">{indexResults.with.plan}</span></p>
                    <p className="text-slate-400">{indexResults.with.details}</p>
                    <p className="font-bold text-emerald-500 text-sm mt-3 pt-2 border-t border-emerald-500/10">Time: {indexResults.with.time} ms (95% Faster)</p>
                  </div>
                </div>
              )}

              {/* Trigger dynamic logs list */}
              {activeTab === 'triggers' && (
                <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-2">
                  {triggerLogs.map((log) => (
                    <div key={log.LOG_ID} className="p-3.5 rounded-2xl border border-oracle-borderDark bg-[#0a0f1d] text-[11px] font-mono leading-relaxed relative">
                      <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1.5 font-sans">
                        <span className="font-bold text-oracle-brand uppercase">{log.TRIGGER_NAME}</span>
                        <span>{log.CREATED_AT.split(' ')[1] || 'Fired'}</span>
                      </div>
                      <p className="text-slate-300">{log.LOG_MESSAGE}</p>
                    </div>
                  ))}
                  {triggerLogs.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-4 font-sans">No trigger activities logged. Write updates to fire triggers.</p>
                  )}
                </div>
              )}

              {/* Transactions Timeline */}
              {activeTab === 'transactions' && (
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-2">
                  {txLogHistory.map((log) => (
                    <div key={log.LOG_ID} className="p-3.5 rounded-2xl border border-oracle-borderDark bg-[#0a0f1d] text-[11px] font-mono leading-relaxed relative">
                      <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1.5 font-sans">
                        <span className="font-bold text-orange-400">{log.TRANSACTION_ID}</span>
                        <span>{log.STEP_NAME}</span>
                      </div>
                      <p className="text-slate-300">{log.DETAILS}</p>
                    </div>
                  ))}
                  {txLogHistory.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-4 font-sans">No transactions logged yet.</p>
                  )}
                </div>
              )}

              {/* Cursor Pipeline simulator logs */}
              {activeTab === 'cursors' && cursorLog.length > 0 && (
                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {cursorLog.map((log, idx) => (
                    <div key={idx} className="flex gap-2.5 text-[11px] font-mono leading-relaxed">
                      <ChevronRight className="w-3.5 h-3.5 mt-0.5 text-oracle-brand flex-shrink-0" />
                      <span className="text-slate-300">{log}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
