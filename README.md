# 🎓 Oracle Academia: Full-Stack College ERP & SQL Workbench

A production-ready, full-stack College Management System designed for academic administration and advanced database management laboratory demonstrations. 

This project incorporates a **Node.js + Express backend** running on a local **SQLite Database** (`database.sqlite`) which simulates an **Oracle Database Engine** (supporting Transactions, Views, Indexes, Stored Procedures, Functions, Cursors, Triggers, and PL/SQL block execution), coupled with a **React + Tailwind CSS frontend**.

---

## ⚡ Key Highlights: Inbuilt SQL Workbench Console

One of the core features of this application is the **Interactive SQL Workbench Console** designed to resemble Oracle's **`SQL*Plus`** interface. 

### 🖥️ Inbuilt SQL Terminal Console Features:
* **Live Command Execution**: A terminal-like command line prompt (`SQL> `) where you can write and execute raw SQL statements (such as `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `CREATE INDEX`, etc.).
* **Dynamic Table Renderer**: Results are mapped dynamically in real-time in a professional database developer tabular grid.
* **Execution Plan Visualizer**: Shows the optimizer logic of the execution plan (e.g., indicating whether a lookup performed a `TABLE ACCESS FULL (FULL TABLE SCAN)` or an `INDEX UNIQUE SCAN`).
* **Performance Timing Metrics**: Displays query execution times in milliseconds, demonstrating query optimization efficiency in real-time.
* **Oracle ORA Error Simulator**: If a command has syntax errors or references non-existent columns/tables, the console displays structured error details (mimicking Oracle database errors).
* **Saved & Logged Queries**:
  * **Saved Query Library**: Clickable sidebar containing standard templates (e.g., retrieving students with grades > 80, identifying attendance shortages < 75%, retrieving course schedules).
  * **Query Log History**: Keeps a chronological record of executed queries, their durations, and execution status.
* **Export Utilities**: Allows exporting query tables as raw **CSV spreadsheets** or printing formatted **PDF Database Reports**.

---

## 🚀 Portals & Role-Based Access Control

The application implements three distinct role-based views using **JWT Authentication**:

1. **System Administrator Portal**:
   * Dashboard statistics showing registered students, teachers, and departments.
   * Account approval pipeline (moderates newly registered student/teacher requests).
   * Budgeting charts and registered account lists (with options to delete users).
   * **Database Maintenance**: A one-click button to reset the database to a fresh 100 students + 20 teachers demo dataset.
2. **Teacher / Faculty Portal**:
   * **Attendance Marker**: Select course and date to mark daily attendance. Adding an absent status fires an automatic alert trigger.
   * **Grades Marker**: Executes a stored procedure to record exam marks (Internal 1, Internal 2, and Semester End exams).
   * **Assignments Portal**: Publish new assignments, download student uploads, and submit grading scores.
3. **Student Portal**:
   * Profile card displaying USN, department, semester, and home address.
   * **Academic Graphs**: Bar charts tracking subject grades, and line/pie gauges tracking attendance percentage.
   * **Submission Portal**: View due assignments, submit document URLs, and track marks.
   * Personal timetable scheduler and notice board.

---

## 🎓 DBMS Advanced Concepts Showcase

A dedicated page is provided to visually demonstrate advanced database concepts:

* **Views**: Query `STUDENT_SUMMARY_VIEW` or `ATTENDANCE_VIEW` structures natively.
* **Stored Procedures**: Input parameters and run procedures like `UPDATE_MARKS`, `GET_STUDENT`, or `GENERATE_REPORT` and view live step execution trace logs.
* **Functions**: Math engines displaying return values and formula structures for functions such as `CALCULATE_GPA(student_id)`.
* **Triggers**: A real-time audit logger displaying trigger logs firing in the background when table writes occur (e.g., `LOG_STUDENT_INSERT` after registering or `ATTENDANCE_UPDATE_TRIGGER` when recording an absence).
* **Indexes**: Compare query execution speed. Search a USN and watch the speed difference: unindexed (~15ms Full Table Scan) vs. indexed (~1ms Index Seek).
* **Transactions**: Begin a transaction block, perform database changes, inspect logs, and choose to `COMMIT` or `ROLLBACK` database states.
* **Cursors**: Step-by-step fetch loop animation displaying record variables and `%FOUND` / `%NOTFOUND` cursor attributes.
* **PL/SQL runner**: Text box compiler that parses `DECLARE BEGIN END;` blocks and returns standard `DBMS_OUTPUT.PUT_LINE` logs.

---

## 🛠️ Technology Stack

* **Frontend**: React (Vite-based), Tailwind CSS, Recharts (Analytical graphs), Lucide Icons, Axios.
* **Backend**: Node.js + Express.js, JWT, Bcrypt.js.
* **Database**: SQLite3 (Local file `database.sqlite` with custom Oracle PL/SQL emulation layer).

---

## 💻 Installation & Setup

Ensure you have **Node.js** installed on your computer.

### Step 1: Start the Backend Server
Open a terminal in the `/backend` folder:
```bash
cd backend
npm install
npm start
```
*Expected terminal output:*
```text
Backend server running on http://localhost:5000
Connected to SQLite database at: C:\student_sqldashboard\backend\database.sqlite
Database tables and views verified successfully.
Demo data successfully seeded in database.sqlite!
```

### Step 2: Start the Frontend Client
Open a second terminal in the `/frontend` folder:
```bash
cd frontend
npm install
npm run dev
```
*Expected terminal output:*
```text
  VITE v5.4.21  ready in 1002 ms

  ➜  Local:   http://localhost:3000/
```

Open your browser and navigate to **`http://localhost:3000`** to view the application!

---

## 🔑 Evaluator Login Credentials

| Role Portal | Email Address | Password |
| :--- | :--- | :--- |
| **System Admin** | `admin@college.edu` | `admin123` |
| **Teacher / Faculty** | `drananyarao@college.edu` | `password123` |
| **Student** | `aarav.bhat1@student.college.edu` | `password123` |

*Alternatively, register a new account on the login page, then log in as the Admin to approve the request.*
