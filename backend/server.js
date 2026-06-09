const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { db, dbRun, dbAll, dbGet, initializeSchema } = require('./db');
const { executeSQL, executePLSQL, runOracleFunction, runStoredProcedure, runTransaction } = require('./dbmsEngine');
const { generateDemoData } = require('./demoData');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'college_dashboard_super_secret_key';

// Middlewares
app.use(cors());
app.use(express.json());

// Initialize Database on Startup
(async () => {
  await initializeSchema();
  try {
    const student1 = await dbGet('SELECT EMAIL FROM STUDENTS WHERE STUDENT_ID = 1');
    if (!student1 || student1.EMAIL !== 'aarav.bhat1@student.college.edu') {
      console.log('Static student credentials not found. Regenerating database demo dataset...');
      await generateDemoData(true);
    } else {
      await generateDemoData(false);
    }
  } catch (err) {
    await generateDemoData(true);
  }
})();

// Token generation helper
const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
};

// Middleware to verify JWT Token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

// ==========================================
// AUTHENTICATION API
// ==========================================

// Register Route
app.post('/api/auth/register', async (req, res) => {
  const { role, email, password, name, phone, deptId, ...extra } = req.body;

  if (!email || !password || !name || !role) {
    return res.status(400).json({ error: 'Required fields missing: role, email, password, name' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 8);
    const status = 'Pending'; // All registrations need admin approval

    if (role.toLowerCase() === 'student') {
      const { usn, semester, section, address } = extra;
      if (!usn) return res.status(400).json({ error: 'USN is required for student registration' });

      // Check if student exists
      const existing = await dbGet('SELECT STUDENT_ID FROM STUDENTS WHERE EMAIL = ? OR USN = ?', [email, usn]);
      if (existing) return res.status(400).json({ error: 'Student with this Email or USN already registered' });

      await dbRun(
        `INSERT INTO STUDENTS (NAME, USN, EMAIL, PHONE, DEPT_ID, SEMESTER, SECTION, ADDRESS, STATUS, PASSWORD_HASH)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, usn, email, phone, deptId || null, semester || 1, section || 'A', address || '', status, passwordHash]
      );
    } else if (role.toLowerCase() === 'teacher') {
      const { empId, designation, qualification, experience } = extra;
      if (!empId) return res.status(400).json({ error: 'Employee ID is required for teacher registration' });

      // Check if teacher exists
      const existing = await dbGet('SELECT TEACHER_ID FROM TEACHERS WHERE EMAIL = ? OR EMP_ID = ?', [email, empId]);
      if (existing) return res.status(400).json({ error: 'Teacher with this Email or Employee ID already registered' });

      await dbRun(
        `INSERT INTO TEACHERS (NAME, EMP_ID, EMAIL, PHONE, DEPT_ID, DESIGNATION, QUALIFICATION, EXPERIENCE, STATUS, PASSWORD_HASH)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, empId, email, phone, deptId || null, designation || '', qualification || '', experience || 0, status, passwordHash]
      );
    } else {
      return res.status(400).json({ error: 'Invalid registration role (must be student or teacher)' });
    }

    res.status(201).json({ message: 'Registration submitted successfully. Waiting for Admin approval.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login Route
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  try {
    // 1. Check Admin credentials
    if (email === 'admin@college.edu' && password === 'admin123') {
      const token = generateToken({ email, role: 'admin', id: 0 });
      return res.json({
        token,
        user: { name: 'College Admin', email, role: 'admin', id: 0 }
      });
    }

    // 2. Check Student table
    let user = await dbGet('SELECT * FROM STUDENTS WHERE EMAIL = ?', [email]);
    let role = 'student';

    // 3. Check Teacher table if not student
    if (!user) {
      user = await dbGet('SELECT * FROM TEACHERS WHERE EMAIL = ?', [email]);
      role = 'teacher';
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.STATUS === 'Pending') {
      return res.status(403).json({ error: 'Account is pending administrator approval.' });
    }

    if (user.STATUS === 'Rejected') {
      return res.status(403).json({ error: 'Account registration was rejected.' });
    }

    const isValidPassword = await bcrypt.compare(password, user.PASSWORD_HASH);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const id = role === 'student' ? user.STUDENT_ID : user.TEACHER_ID;
    const token = generateToken({ email, role, id });

    // Log Activity
    await dbRun('INSERT INTO USER_ACTIVITY_LOGS (USER_EMAIL, ACTION, DETAILS) VALUES (?, ?, ?)', [
      email,
      'LOGIN',
      `Logged in as ${role}`
    ]);

    res.json({
      token,
      user: {
        id,
        name: user.NAME,
        email: user.EMAIL,
        role,
        usn: user.USN || null,
        empId: user.EMP_ID || null
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Profile Info
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  const { id, role, email } = req.user;

  try {
    if (role === 'admin') {
      return res.json({ name: 'System Admin', email, role });
    }

    let user;
    if (role === 'student') {
      user = await dbGet(
        `SELECT s.*, d.NAME as DEPT_NAME FROM STUDENTS s LEFT JOIN DEPARTMENTS d ON s.DEPT_ID = d.DEPT_ID WHERE s.STUDENT_ID = ?`,
        [id]
      );
    } else {
      user = await dbGet(
        `SELECT t.*, d.NAME as DEPT_NAME FROM TEACHERS t LEFT JOIN DEPARTMENTS d ON t.DEPT_ID = d.DEPT_ID WHERE t.TEACHER_ID = ?`,
        [id]
      );
    }

    if (!user) return res.status(404).json({ error: 'User profile not found' });
    res.json({ ...user, role });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// STUDENT ACTIONS API
// ==========================================

app.get('/api/student/dashboard/:id', async (req, res) => {
  const studentId = req.params.id;

  try {
    // 1. Profile Details
    const profile = await dbGet(
      `SELECT s.*, d.NAME AS DEPT_NAME FROM STUDENTS s LEFT JOIN DEPARTMENTS d ON s.DEPT_ID = d.DEPT_ID WHERE s.STUDENT_ID = ?`,
      [studentId]
    );

    if (!profile) return res.status(404).json({ error: 'Student not found' });

    // 2. Attendance Summary
    const attendance = await dbAll(
      `SELECT c.NAME as courseName, c.CODE as courseCode,
              COUNT(a.ATTENDANCE_ID) as totalClasses,
              COUNT(CASE WHEN a.STATUS = 'Present' THEN 1 END) as attendedClasses
       FROM COURSES c
       LEFT JOIN ATTENDANCE a ON a.COURSE_ID = c.COURSE_ID AND a.STUDENT_ID = ?
       WHERE c.DEPT_ID = ?
       GROUP BY c.COURSE_ID`,
      [studentId, profile.DEPT_ID]
    );

    // 3. Subject-wise Marks
    const marks = await dbAll(
      `SELECT c.NAME as courseName, c.CODE as courseCode, m.EXAM_TYPE as examType, m.MARKS_OBTAINED as marksObtained, m.MAX_MARKS as maxMarks
       FROM COURSES c
       JOIN MARKS m ON m.COURSE_ID = c.COURSE_ID AND m.STUDENT_ID = ?
       WHERE c.DEPT_ID = ?`,
      [studentId, profile.DEPT_ID]
    );

    // 4. Assignments
    const assignments = await dbAll(
      `SELECT a.*, c.NAME as courseName, sa.STATUS as submissionStatus, sa.MARKS_AWARDED as marksAwarded
       FROM ASSIGNMENTS a
       JOIN COURSES c ON a.COURSE_ID = c.COURSE_ID
       LEFT JOIN STUDENT_ASSIGNMENTS sa ON sa.ASSIGNMENT_ID = a.ASSIGNMENT_ID AND sa.STUDENT_ID = ?
       WHERE c.DEPT_ID = ?`,
      [studentId, profile.DEPT_ID]
    );

    // 5. Announcements (General mock)
    const announcements = [
      { id: 1, title: 'Semester End Exams Timetable', date: '2026-06-05', sender: 'Principal' },
      { id: 2, title: 'DBMS Practical Lab Demonstration Schedule', date: '2026-06-08', sender: 'HOD CSE' },
      { id: 3, title: 'Hackathon Registration Open', date: '2026-06-09', sender: 'AI Club Coordinator' }
    ];

    // 6. Timetable (Mock schedule)
    const timetable = [
      { day: 'Monday', slots: ['9:00 AM - CS501', '11:00 AM - CS502', '2:00 PM - CS503'] },
      { day: 'Tuesday', slots: ['9:00 AM - CS502', '11:00 AM - CS503', '2:00 PM - DBMS Lab'] },
      { day: 'Wednesday', slots: ['9:00 AM - CS501', '11:00 AM - CS502', '2:00 PM - Self Study'] },
      { day: 'Thursday', slots: ['9:00 AM - CS503', '11:00 AM - CS501', '2:00 PM - Seminar'] },
      { day: 'Friday', slots: ['9:00 AM - DBMS Lab', '11:00 AM - CS502', '2:00 PM - Placement Cell'] }
    ];

    res.json({
      profile,
      attendance,
      marks,
      assignments,
      announcements,
      timetable
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Submit assignment
app.post('/api/student/assignments/submit', async (req, res) => {
  const { studentId, assignmentId, fileUrl } = req.body;
  const dateStr = new Date().toISOString().split('T')[0];

  try {
    const existing = await dbGet(
      `SELECT SUBMISSION_ID FROM STUDENT_ASSIGNMENTS WHERE ASSIGNMENT_ID = ? AND STUDENT_ID = ?`,
      [assignmentId, studentId]
    );

    if (existing) {
      await dbRun(
        `UPDATE STUDENT_ASSIGNMENTS SET SUBMISSION_DATE = ?, FILE_URL = ?, STATUS = 'Submitted' WHERE SUBMISSION_ID = ?`,
        [dateStr, fileUrl || 'https://example.com/submission.pdf', existing.SUBMISSION_ID]
      );
    } else {
      await dbRun(
        `INSERT INTO STUDENT_ASSIGNMENTS (ASSIGNMENT_ID, STUDENT_ID, SUBMISSION_DATE, FILE_URL, STATUS)
         VALUES (?, ?, ?, ?, 'Submitted')`,
        [assignmentId, studentId, dateStr, fileUrl || 'https://example.com/submission.pdf']
      );
    }

    res.json({ success: true, message: 'Assignment submitted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// TEACHER ACTIONS API
// ==========================================

app.get('/api/teacher/dashboard/:id', async (req, res) => {
  const teacherId = req.params.id;

  try {
    const profile = await dbGet(
      `SELECT t.*, d.NAME AS DEPT_NAME FROM TEACHERS t LEFT JOIN DEPARTMENTS d ON t.DEPT_ID = d.DEPT_ID WHERE t.TEACHER_ID = ?`,
      [teacherId]
    );

    if (!profile) return res.status(404).json({ error: 'Teacher not found' });

    // Courses taught by this teacher's department
    const courses = await dbAll('SELECT * FROM COURSES WHERE DEPT_ID = ?', [profile.DEPT_ID]);

    // Student list under teacher's department
    const students = await dbAll('SELECT STUDENT_ID, NAME, USN, SEMESTER, SECTION, STATUS FROM STUDENTS WHERE DEPT_ID = ? AND STATUS = "Approved"', [profile.DEPT_ID]);

    // Assignments created by teacher
    const assignments = await dbAll(
      `SELECT a.*, c.NAME as courseName 
       FROM ASSIGNMENTS a 
       JOIN COURSES c ON a.COURSE_ID = c.COURSE_ID 
       WHERE a.TEACHER_ID = ?`,
      [teacherId]
    );

    // Assignment Submissions
    const submissions = await dbAll(
      `SELECT sa.*, s.NAME as studentName, s.USN as studentUsn, a.TITLE as assignmentTitle
       FROM STUDENT_ASSIGNMENTS sa
       JOIN STUDENTS s ON sa.STUDENT_ID = s.STUDENT_ID
       JOIN ASSIGNMENTS a ON sa.ASSIGNMENT_ID = a.ASSIGNMENT_ID
       WHERE a.TEACHER_ID = ?`,
      [teacherId]
    );

    res.json({
      profile,
      courses,
      students,
      assignments,
      submissions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Save Marks Entry
app.post('/api/teacher/marks/entry', async (req, res) => {
  const { studentId, courseId, examType, marksObtained, maxMarks } = req.body;

  try {
    const response = await runStoredProcedure('UPDATE_MARKS', {
      studentId: parseInt(studentId),
      courseId: parseInt(courseId),
      examType,
      marksObtained: parseFloat(marksObtained),
      maxMarks: parseFloat(maxMarks)
    });
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Save Attendance Entry
app.post('/api/teacher/attendance/entry', async (req, res) => {
  const { studentId, courseId, date, status } = req.body;

  try {
    await executeSQL(
      `INSERT INTO ATTENDANCE (STUDENT_ID, COURSE_ID, DATE, STATUS) VALUES (${studentId}, ${courseId}, '${date}', '${status}')`
    );
    res.json({ success: true, message: 'Attendance recorded' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create Assignment
app.post('/api/teacher/assignments/create', async (req, res) => {
  const { teacherId, courseId, title, description, dueDate } = req.body;

  try {
    await dbRun(
      `INSERT INTO ASSIGNMENTS (COURSE_ID, TEACHER_ID, TITLE, DESCRIPTION, DUE_DATE) VALUES (?, ?, ?, ?, ?)`,
      [courseId, teacherId, title, description, dueDate]
    );
    res.json({ success: true, message: 'Assignment created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Grade Assignment
app.post('/api/teacher/assignments/grade', async (req, res) => {
  const { submissionId, marksAwarded } = req.body;

  try {
    await dbRun(
      `UPDATE STUDENT_ASSIGNMENTS SET MARKS_AWARDED = ?, STATUS = 'Graded' WHERE SUBMISSION_ID = ?`,
      [marksAwarded, submissionId]
    );
    res.json({ success: true, message: 'Assignment graded successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ADMIN DASHBOARD API
// ==========================================

app.get('/api/admin/dashboard', async (req, res) => {
  try {
    const studentCount = await dbGet('SELECT COUNT(*) as count FROM STUDENTS WHERE STATUS = "Approved"');
    const teacherCount = await dbGet('SELECT COUNT(*) as count FROM TEACHERS WHERE STATUS = "Approved"');
    const deptCount = await dbGet('SELECT COUNT(*) as count FROM DEPARTMENTS');
    const pendingStudents = await dbAll('SELECT STUDENT_ID as id, NAME, EMAIL, USN, "Student" as role FROM STUDENTS WHERE STATUS = "Pending"');
    const pendingTeachers = await dbAll('SELECT TEACHER_ID as id, NAME, EMAIL, EMP_ID as usn, "Teacher" as role FROM TEACHERS WHERE STATUS = "Pending"');

    const pendingApprovals = [...pendingStudents, ...pendingTeachers];

    // Department Stats (Average budget & student count)
    const departmentStats = await dbAll(
      `SELECT d.NAME as deptName, d.CODE as deptCode, d.BUDGET as budget, COUNT(s.STUDENT_ID) as studentCount
       FROM DEPARTMENTS d
       LEFT JOIN STUDENTS s ON s.DEPT_ID = d.DEPT_ID AND s.STATUS = "Approved"
       GROUP BY d.DEPT_ID`
    );

    // List of Users
    const students = await dbAll(
      `SELECT s.STUDENT_ID, s.NAME, s.USN, s.EMAIL, s.SEMESTER, d.CODE as DEPT_CODE
       FROM STUDENTS s
       LEFT JOIN DEPARTMENTS d ON s.DEPT_ID = d.DEPT_ID
       WHERE s.STATUS = "Approved"`
    );
    const teachers = await dbAll(
      `SELECT t.TEACHER_ID, t.NAME, t.EMP_ID, t.EMAIL, t.DESIGNATION, d.CODE as DEPT_CODE
       FROM TEACHERS t
       LEFT JOIN DEPARTMENTS d ON t.DEPT_ID = d.DEPT_ID
       WHERE t.STATUS = "Approved"`
    );

    res.json({
      counts: {
        students: studentCount.count,
        teachers: teacherCount.count,
        departments: deptCount.count
      },
      pendingApprovals,
      departmentStats,
      users: { students, teachers }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Approve User Registration
app.put('/api/admin/approvals/:role/:id', async (req, res) => {
  const { role, id } = req.params;
  const { action } = req.body; // 'Approved' or 'Rejected'

  try {
    if (role.toLowerCase() === 'student') {
      await dbRun('UPDATE STUDENTS SET STATUS = ? WHERE STUDENT_ID = ?', [action, id]);
    } else {
      await dbRun('UPDATE TEACHERS SET STATUS = ? WHERE TEACHER_ID = ?', [action, id]);
    }
    res.json({ success: true, message: `Account request ${action.toLowerCase()} successfully.` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete User Account
app.delete('/api/admin/users/:role/:id', async (req, res) => {
  const { role, id } = req.params;

  try {
    if (role.toLowerCase() === 'student') {
      await dbRun('DELETE FROM STUDENTS WHERE STUDENT_ID = ?', [id]);
    } else {
      await dbRun('DELETE FROM TEACHERS WHERE TEACHER_ID = ?', [id]);
    }
    res.json({ success: true, message: 'User account deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reset Database to Initial Demo Data
app.post('/api/admin/reset-demo', async (req, res) => {
  try {
    await generateDemoData(true);
    res.json({ success: true, message: 'Database reset to default demo dataset successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// SQL WORKBENCH & DBMS SHOWCASE API
// ==========================================

// Execute general SQL queries
app.post('/api/sql/execute', async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'No SQL query supplied' });

  try {
    const result = await executeSQL(query);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Execute PL/SQL block
app.post('/api/sql/plsql', async (req, res) => {
  const { plsqlCode } = req.body;
  if (!plsqlCode) return res.status(400).json({ error: 'No PL/SQL block supplied' });

  try {
    const result = await executePLSQL(plsqlCode);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// SQL Execution History
app.get('/api/sql/history', async (req, res) => {
  try {
    const history = await dbAll('SELECT * FROM SQL_HISTORY ORDER BY ID DESC LIMIT 50');
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Database Trigger logs
app.get('/api/sql/trigger-logs', async (req, res) => {
  try {
    const logs = await dbAll('SELECT * FROM TRIGGER_LOGS ORDER BY LOG_ID DESC LIMIT 100');
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Database Transaction logs
app.get('/api/sql/transaction-logs', async (req, res) => {
  try {
    const logs = await dbAll('SELECT * FROM TRANSACTION_LOGS ORDER BY LOG_ID DESC LIMIT 100');
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Execute Stored Procedures
app.post('/api/sql/procedure', async (req, res) => {
  const { procName, params } = req.body;
  try {
    const result = await runStoredProcedure(procName, params);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Execute SQL Functions
app.post('/api/sql/function', async (req, res) => {
  const { funcName, params } = req.body;
  try {
    const result = await runOracleFunction(funcName, params);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Run Transaction control (BEGIN / COMMIT / ROLLBACK)
app.post('/api/sql/transaction', async (req, res) => {
  const { action, transactionId } = req.body;
  try {
    const result = await runTransaction(action, transactionId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Fetch ER Database Schema information
app.get('/api/sql/schema', async (req, res) => {
  try {
    // Define the logical ER schema metadata
    const schema = {
      tables: [
        {
          name: 'DEPARTMENTS',
          columns: [
            { name: 'DEPT_ID', type: 'INTEGER', key: 'PK' },
            { name: 'NAME', type: 'TEXT', key: '' },
            { name: 'CODE', type: 'TEXT', key: 'UK' },
            { name: 'BUDGET', type: 'REAL', key: '' }
          ]
        },
        {
          name: 'STUDENTS',
          columns: [
            { name: 'STUDENT_ID', type: 'INTEGER', key: 'PK' },
            { name: 'NAME', type: 'TEXT', key: '' },
            { name: 'USN', type: 'TEXT', key: 'UK' },
            { name: 'EMAIL', type: 'TEXT', key: 'UK' },
            { name: 'PHONE', type: 'TEXT', key: '' },
            { name: 'DEPT_ID', type: 'INTEGER', key: 'FK' },
            { name: 'SEMESTER', type: 'INTEGER', key: '' },
            { name: 'SECTION', type: 'TEXT', key: '' },
            { name: 'ADDRESS', type: 'TEXT', key: '' },
            { name: 'PHOTO_URL', type: 'TEXT', key: '' },
            { name: 'STATUS', type: 'TEXT', key: '' }
          ]
        },
        {
          name: 'TEACHERS',
          columns: [
            { name: 'TEACHER_ID', type: 'INTEGER', key: 'PK' },
            { name: 'NAME', type: 'TEXT', key: '' },
            { name: 'EMP_ID', type: 'TEXT', key: 'UK' },
            { name: 'EMAIL', type: 'TEXT', key: 'UK' },
            { name: 'PHONE', type: 'TEXT', key: '' },
            { name: 'DEPT_ID', type: 'INTEGER', key: 'FK' },
            { name: 'DESIGNATION', type: 'TEXT', key: '' },
            { name: 'QUALIFICATION', type: 'TEXT', key: '' },
            { name: 'EXPERIENCE', type: 'INTEGER', key: '' },
            { name: 'STATUS', type: 'TEXT', key: '' }
          ]
        },
        {
          name: 'COURSES',
          columns: [
            { name: 'COURSE_ID', type: 'INTEGER', key: 'PK' },
            { name: 'NAME', type: 'TEXT', key: '' },
            { name: 'CODE', type: 'TEXT', key: 'UK' },
            { name: 'CREDITS', type: 'INTEGER', key: '' },
            { name: 'DEPT_ID', type: 'INTEGER', key: 'FK' }
          ]
        },
        {
          name: 'ATTENDANCE',
          columns: [
            { name: 'ATTENDANCE_ID', type: 'INTEGER', key: 'PK' },
            { name: 'STUDENT_ID', type: 'INTEGER', key: 'FK' },
            { name: 'COURSE_ID', type: 'INTEGER', key: 'FK' },
            { name: 'DATE', type: 'TEXT', key: '' },
            { name: 'STATUS', type: 'TEXT', key: '' }
          ]
        },
        {
          name: 'MARKS',
          columns: [
            { name: 'MARK_ID', type: 'INTEGER', key: 'PK' },
            { name: 'STUDENT_ID', type: 'INTEGER', key: 'FK' },
            { name: 'COURSE_ID', type: 'INTEGER', key: 'FK' },
            { name: 'EXAM_TYPE', type: 'TEXT', key: '' },
            { name: 'MARKS_OBTAINED', type: 'REAL', key: '' },
            { name: 'MAX_MARKS', type: 'REAL', key: '' }
          ]
        },
        {
          name: 'ASSIGNMENTS',
          columns: [
            { name: 'ASSIGNMENT_ID', type: 'INTEGER', key: 'PK' },
            { name: 'COURSE_ID', type: 'INTEGER', key: 'FK' },
            { name: 'TEACHER_ID', type: 'INTEGER', key: 'FK' },
            { name: 'TITLE', type: 'TEXT', key: '' },
            { name: 'DESCRIPTION', type: 'TEXT', key: '' },
            { name: 'DUE_DATE', type: 'TEXT', key: '' }
          ]
        }
      ],
      relationships: [
        { from: 'STUDENTS', to: 'DEPARTMENTS', fromKey: 'DEPT_ID', toKey: 'DEPT_ID' },
        { from: 'TEACHERS', to: 'DEPARTMENTS', fromKey: 'DEPT_ID', toKey: 'DEPT_ID' },
        { from: 'COURSES', to: 'DEPARTMENTS', fromKey: 'DEPT_ID', toKey: 'DEPT_ID' },
        { from: 'ATTENDANCE', to: 'STUDENTS', fromKey: 'STUDENT_ID', toKey: 'STUDENT_ID' },
        { from: 'ATTENDANCE', to: 'COURSES', fromKey: 'COURSE_ID', toKey: 'COURSE_ID' },
        { from: 'MARKS', to: 'STUDENTS', fromKey: 'STUDENT_ID', toKey: 'STUDENT_ID' },
        { from: 'MARKS', to: 'COURSES', fromKey: 'COURSE_ID', toKey: 'COURSE_ID' },
        { from: 'ASSIGNMENTS', to: 'COURSES', fromKey: 'COURSE_ID', toKey: 'COURSE_ID' },
        { from: 'ASSIGNMENTS', to: 'TEACHERS', fromKey: 'TEACHER_ID', toKey: 'TEACHER_ID' }
      ]
    };
    res.json(schema);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Fetch Department List for dropdowns
app.get('/api/departments', async (req, res) => {
  try {
    const list = await dbAll('SELECT DEPT_ID, NAME, CODE FROM DEPARTMENTS');
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// App health check / Oracle Script exporter
app.get('/api/oracle-schema-script', (req, res) => {
  // Oracle SQL*Plus script for reference download
  const scriptContent = `
-- =========================================================
-- ORACLE COMPATIBLE SCHEMA FOR COLLEGE ERP SHOWCASE
-- =========================================================

-- 1. DEPARTMENTS TABLE
CREATE TABLE DEPARTMENTS (
    DEPT_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    NAME VARCHAR2(100) NOT NULL,
    CODE VARCHAR2(10) UNIQUE NOT NULL,
    BUDGET NUMBER(12,2)
);

-- 2. STUDENTS TABLE
CREATE TABLE STUDENTS (
    STUDENT_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    NAME VARCHAR2(100) NOT NULL,
    USN VARCHAR2(20) UNIQUE NOT NULL,
    EMAIL VARCHAR2(100) UNIQUE NOT NULL,
    PHONE VARCHAR2(15),
    DEPT_ID NUMBER REFERENCES DEPARTMENTS(DEPT_ID) ON DELETE SET NULL,
    SEMESTER NUMBER(1) CHECK (SEMESTER BETWEEN 1 AND 8),
    SECTION CHAR(1),
    ADDRESS VARCHAR2(200),
    PHOTO_URL VARCHAR2(500),
    STATUS VARCHAR2(20) DEFAULT 'Pending' CHECK (STATUS IN ('Pending', 'Approved', 'Rejected')),
    PASSWORD_HASH VARCHAR2(256) NOT NULL
);

-- 3. TEACHERS TABLE
CREATE TABLE TEACHERS (
    TEACHER_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    NAME VARCHAR2(100) NOT NULL,
    EMP_ID VARCHAR2(20) UNIQUE NOT NULL,
    EMAIL VARCHAR2(100) UNIQUE NOT NULL,
    PHONE VARCHAR2(15),
    DEPT_ID NUMBER REFERENCES DEPARTMENTS(DEPT_ID) ON DELETE SET NULL,
    DESIGNATION VARCHAR2(50),
    QUALIFICATION VARCHAR2(100),
    EXPERIENCE NUMBER(2),
    STATUS VARCHAR2(20) DEFAULT 'Pending' CHECK (STATUS IN ('Pending', 'Approved')),
    PASSWORD_HASH VARCHAR2(256) NOT NULL
);

-- 4. COURSES TABLE
CREATE TABLE COURSES (
    COURSE_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    NAME VARCHAR2(100) NOT NULL,
    CODE VARCHAR2(20) UNIQUE NOT NULL,
    CREDITS NUMBER(1) CHECK (CREDITS BETWEEN 1 AND 5),
    DEPT_ID NUMBER REFERENCES DEPARTMENTS(DEPT_ID) ON DELETE CASCADE
);

-- 5. ATTENDANCE TABLE
CREATE TABLE ATTENDANCE (
    ATTENDANCE_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    STUDENT_ID NUMBER REFERENCES STUDENTS(STUDENT_ID) ON DELETE CASCADE,
    COURSE_ID NUMBER REFERENCES COURSES(COURSE_ID) ON DELETE CASCADE,
    ATTENDANCE_DATE DATE NOT NULL,
    STATUS VARCHAR2(10) CHECK (STATUS IN ('Present', 'Absent'))
);

-- 6. MARKS TABLE
CREATE TABLE MARKS (
    MARK_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    STUDENT_ID NUMBER REFERENCES STUDENTS(STUDENT_ID) ON DELETE CASCADE,
    COURSE_ID NUMBER REFERENCES COURSES(COURSE_ID) ON DELETE CASCADE,
    EXAM_TYPE VARCHAR2(30) CHECK (EXAM_TYPE IN ('Internal 1', 'Internal 2', 'Semester End')),
    MARKS_OBTAINED NUMBER(5,2) NOT NULL,
    MAX_MARKS NUMBER(5,2) NOT NULL
);

-- 7. ASSIGNMENTS TABLE
CREATE TABLE ASSIGNMENTS (
    ASSIGNMENT_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    COURSE_ID NUMBER REFERENCES COURSES(COURSE_ID) ON DELETE CASCADE,
    TEACHER_ID NUMBER REFERENCES TEACHERS(TEACHER_ID) ON DELETE CASCADE,
    TITLE VARCHAR2(150) NOT NULL,
    DESCRIPTION VARCHAR2(1000),
    DUE_DATE DATE
);

-- 8. STUDENT_ASSIGNMENTS (SUBMISSIONS)
CREATE TABLE STUDENT_ASSIGNMENTS (
    SUBMISSION_ID NUMBER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    ASSIGNMENT_ID NUMBER REFERENCES ASSIGNMENTS(ASSIGNMENT_ID) ON DELETE CASCADE,
    STUDENT_ID NUMBER REFERENCES STUDENTS(STUDENT_ID) ON DELETE CASCADE,
    SUBMISSION_DATE DATE,
    FILE_URL VARCHAR2(500),
    STATUS VARCHAR2(20) DEFAULT 'Submitted' CHECK (STATUS IN ('Submitted', 'Graded')),
    MARKS_AWARDED NUMBER(5,2)
);

-- 9. TRIGGERS
CREATE OR REPLACE TRIGGER LOG_STUDENT_INSERT
AFTER INSERT ON STUDENTS
FOR EACH ROW
BEGIN
    INSERT INTO TRIGGER_LOGS (TRIGGER_NAME, EVENT_TYPE, TABLE_NAME, LOG_MESSAGE)
    VALUES ('LOG_STUDENT_INSERT', 'AFTER INSERT', 'STUDENTS', 'Student Registered: ' || :NEW.NAME);
END;
/

CREATE OR REPLACE TRIGGER MARKS_UPDATE_LOG
AFTER UPDATE ON MARKS
FOR EACH ROW
BEGIN
    INSERT INTO TRIGGER_LOGS (TRIGGER_NAME, EVENT_TYPE, TABLE_NAME, LOG_MESSAGE)
    VALUES ('MARKS_UPDATE_LOG', 'AFTER UPDATE', 'MARKS', 'Score changed from ' || :OLD.MARKS_OBTAINED || ' to ' || :NEW.MARKS_OBTAINED);
END;
/

-- 10. INDEXES
CREATE INDEX IDX_STUDENT_USN ON STUDENTS(USN);
CREATE INDEX IDX_STUDENT_DEPT ON STUDENTS(DEPT_ID);
CREATE INDEX IDX_TEACHER_DEPT ON TEACHERS(DEPT_ID);

-- 11. VIEWS
CREATE OR REPLACE VIEW STUDENT_SUMMARY_VIEW AS
SELECT s.STUDENT_ID, s.NAME AS STUDENT_NAME, s.USN, s.EMAIL, s.SEMESTER, s.SECTION, d.NAME AS DEPARTMENT_NAME
FROM STUDENTS s
LEFT JOIN DEPARTMENTS d ON s.DEPT_ID = d.DEPT_ID;

-- 12. FUNCTIONS
CREATE OR REPLACE FUNCTION CALCULATE_GPA(p_student_id IN NUMBER) RETURN NUMBER IS
    v_gpa NUMBER;
BEGIN
    SELECT AVG(MARKS_OBTAINED / MAX_MARKS) * 10 INTO v_gpa
    FROM MARKS
    WHERE STUDENT_ID = p_student_id;
    RETURN ROUND(v_gpa, 2);
END;
/
`;
  res.setHeader('Content-Type', 'text/plain');
  res.attachment('oracle_schema.sql');
  res.send(scriptContent);
});

// Root server status check
app.get('/', (req, res) => {
  res.json({ message: 'Oracle Academia API Server is online!', status: 'Healthy' });
});

// Run server
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
