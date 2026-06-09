const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const dbExists = fs.existsSync(dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
  }
});

// Helper functions for promisified DB operations
const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

const dbAll = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const dbGet = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Initialize schema
const initializeSchema = async () => {
  try {
    // Enable Foreign Keys
    await dbRun('PRAGMA foreign_keys = ON');

    // 1. DEPARTMENTS
    await dbRun(`
      CREATE TABLE IF NOT EXISTS DEPARTMENTS (
        DEPT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        NAME TEXT NOT NULL,
        CODE TEXT UNIQUE NOT NULL,
        BUDGET REAL
      )
    `);

    // 2. STUDENTS
    await dbRun(`
      CREATE TABLE IF NOT EXISTS STUDENTS (
        STUDENT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        NAME TEXT NOT NULL,
        USN TEXT UNIQUE NOT NULL,
        EMAIL TEXT UNIQUE NOT NULL,
        PHONE TEXT,
        DEPT_ID INTEGER,
        SEMESTER INTEGER,
        SECTION TEXT,
        ADDRESS TEXT,
        PHOTO_URL TEXT,
        STATUS TEXT DEFAULT 'Pending', -- 'Pending', 'Approved', 'Rejected'
        PASSWORD_HASH TEXT NOT NULL,
        FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENTS(DEPT_ID) ON DELETE SET NULL
      )
    `);

    // 3. TEACHERS
    await dbRun(`
      CREATE TABLE IF NOT EXISTS TEACHERS (
        TEACHER_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        NAME TEXT NOT NULL,
        EMP_ID TEXT UNIQUE NOT NULL,
        EMAIL TEXT UNIQUE NOT NULL,
        PHONE TEXT,
        DEPT_ID INTEGER,
        DESIGNATION TEXT,
        QUALIFICATION TEXT,
        EXPERIENCE INTEGER,
        STATUS TEXT DEFAULT 'Pending', -- 'Pending', 'Approved'
        PASSWORD_HASH TEXT NOT NULL,
        FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENTS(DEPT_ID) ON DELETE SET NULL
      )
    `);

    // 4. COURSES
    await dbRun(`
      CREATE TABLE IF NOT EXISTS COURSES (
        COURSE_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        NAME TEXT NOT NULL,
        CODE TEXT UNIQUE NOT NULL,
        CREDITS INTEGER,
        DEPT_ID INTEGER,
        FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENTS(DEPT_ID) ON DELETE CASCADE
      )
    `);

    // 5. ATTENDANCE
    await dbRun(`
      CREATE TABLE IF NOT EXISTS ATTENDANCE (
        ATTENDANCE_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER,
        COURSE_ID INTEGER,
        DATE TEXT NOT NULL,
        STATUS TEXT NOT NULL, -- 'Present', 'Absent'
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID) ON DELETE CASCADE,
        FOREIGN KEY (COURSE_ID) REFERENCES COURSES(COURSE_ID) ON DELETE CASCADE
      )
    `);

    // 6. MARKS
    await dbRun(`
      CREATE TABLE IF NOT EXISTS MARKS (
        MARK_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER,
        COURSE_ID INTEGER,
        EXAM_TYPE TEXT NOT NULL, -- 'Internal 1', 'Internal 2', 'Semester End'
        MARKS_OBTAINED REAL NOT NULL,
        MAX_MARKS REAL NOT NULL,
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID) ON DELETE CASCADE,
        FOREIGN KEY (COURSE_ID) REFERENCES COURSES(COURSE_ID) ON DELETE CASCADE
      )
    `);

    // 7. ASSIGNMENTS
    await dbRun(`
      CREATE TABLE IF NOT EXISTS ASSIGNMENTS (
        ASSIGNMENT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        COURSE_ID INTEGER,
        TEACHER_ID INTEGER,
        TITLE TEXT NOT NULL,
        DESCRIPTION TEXT,
        DUE_DATE TEXT,
        FOREIGN KEY (COURSE_ID) REFERENCES COURSES(COURSE_ID) ON DELETE CASCADE,
        FOREIGN KEY (TEACHER_ID) REFERENCES TEACHERS(TEACHER_ID) ON DELETE CASCADE
      )
    `);

    // 8. STUDENT_ASSIGNMENTS (Submissions)
    await dbRun(`
      CREATE TABLE IF NOT EXISTS STUDENT_ASSIGNMENTS (
        SUBMISSION_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        ASSIGNMENT_ID INTEGER,
        STUDENT_ID INTEGER,
        SUBMISSION_DATE TEXT,
        FILE_URL TEXT,
        STATUS TEXT DEFAULT 'Submitted', -- 'Submitted', 'Graded'
        MARKS_AWARDED REAL,
        FOREIGN KEY (ASSIGNMENT_ID) REFERENCES ASSIGNMENTS(ASSIGNMENT_ID) ON DELETE CASCADE,
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID) ON DELETE CASCADE
      )
    `);

    // 9. LOGS AND AUDITS
    await dbRun(`
      CREATE TABLE IF NOT EXISTS SQL_HISTORY (
        ID INTEGER PRIMARY KEY AUTOINCREMENT,
        QUERY TEXT NOT NULL,
        EXECUTED_AT TEXT DEFAULT CURRENT_TIMESTAMP,
        STATUS TEXT,
        DURATION_MS INTEGER
      )
    `);

    await dbRun(`
      CREATE TABLE IF NOT EXISTS TRIGGER_LOGS (
        LOG_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        TRIGGER_NAME TEXT NOT NULL,
        EVENT_TYPE TEXT NOT NULL, -- 'BEFORE INSERT', 'AFTER INSERT', etc.
        TABLE_NAME TEXT NOT NULL,
        LOG_MESSAGE TEXT NOT NULL,
        CREATED_AT TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await dbRun(`
      CREATE TABLE IF NOT EXISTS TRANSACTION_LOGS (
        LOG_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        TRANSACTION_ID TEXT NOT NULL,
        STEP_NAME TEXT NOT NULL,
        DETAILS TEXT,
        CREATED_AT TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await dbRun(`
      CREATE TABLE IF NOT EXISTS USER_ACTIVITY_LOGS (
        LOG_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        USER_EMAIL TEXT,
        ACTION TEXT NOT NULL,
        DETAILS TEXT,
        CREATED_AT TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 10. SYSTEM VIEWS
    // SQLite allows CREATE VIEW IF NOT EXISTS
    await dbRun(`
      CREATE VIEW IF NOT EXISTS STUDENT_SUMMARY_VIEW AS
      SELECT 
        s.STUDENT_ID, 
        s.NAME AS STUDENT_NAME, 
        s.USN, 
        s.EMAIL, 
        s.SEMESTER, 
        s.SECTION,
        d.NAME AS DEPARTMENT_NAME
      FROM STUDENTS s
      LEFT JOIN DEPARTMENTS d ON s.DEPT_ID = d.DEPT_ID
    `);

    await dbRun(`
      CREATE VIEW IF NOT EXISTS ATTENDANCE_VIEW AS
      SELECT 
        a.STUDENT_ID,
        s.NAME AS STUDENT_NAME,
        c.NAME AS COURSE_NAME,
        COUNT(CASE WHEN a.STATUS = 'Present' THEN 1 END) AS CLASSES_ATTENDED,
        COUNT(a.ATTENDANCE_ID) AS TOTAL_CLASSES,
        ROUND((CAST(COUNT(CASE WHEN a.STATUS = 'Present' THEN 1 END) AS REAL) / COUNT(a.ATTENDANCE_ID)) * 100, 2) AS ATTENDANCE_PERCENTAGE
      FROM ATTENDANCE a
      JOIN STUDENTS s ON a.STUDENT_ID = s.STUDENT_ID
      JOIN COURSES c ON a.COURSE_ID = c.COURSE_ID
      GROUP BY a.STUDENT_ID, a.COURSE_ID
    `);

    console.log('Database tables and views verified successfully.');
  } catch (error) {
    console.error('Error initializing schema:', error);
  }
};

module.exports = {
  db,
  dbRun,
  dbAll,
  dbGet,
  initializeSchema
};
