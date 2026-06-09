const bcrypt = require('bcryptjs');
const { db, dbRun, dbAll, dbGet } = require('./db');

const DEPARTMENTS = [
  { name: 'Computer Science & Engineering', code: 'CSE', budget: 1200000 },
  { name: 'Information Science & Engineering', code: 'ISE', budget: 950000 },
  { name: 'Electronics & Communication Engineering', code: 'ECE', budget: 850000 },
  { name: 'Electrical & Electronics Engineering', code: 'EEE', budget: 700000 },
  { name: 'Mechanical Engineering', code: 'ME', budget: 750000 },
  { name: 'Civil Engineering', code: 'CE', budget: 600000 },
  { name: 'Biotechnology', code: 'BT', budget: 500000 },
  { name: 'Artificial Intelligence & Machine Learning', code: 'AIML', budget: 1100000 },
  { name: 'Data Science', code: 'DS', budget: 1000000 },
  { name: 'Cyber Security', code: 'CS', budget: 1050000 }
];

const TEACHER_NAMES = [
  'Dr. Ananya Rao', 'Dr. Ramesh Kumar', 'Prof. Sunita Deshpande', 'Dr. Vikram Hegde',
  'Prof. Rajesh Nair', 'Dr. Kavitha Reddy', 'Prof. Amit Sharma', 'Dr. Meera Joshi',
  'Prof. Harish Bhat', 'Dr. Preethi Shenoy', 'Prof. Sandeep Patil', 'Dr. Shalini Murthy',
  'Prof. Raghavan S.', 'Dr. Divya Kamath', 'Prof. Murali Krishna', 'Dr. Archana Pai',
  'Prof. Gireesh G.', 'Dr. Swati Kulkarni', 'Prof. Nitin Roy', 'Dr. Chetan Gowda'
];

const FIRST_NAMES = [
  'Aarav', 'Aditya', 'Akash', 'Amit', 'Anil', 'Arjun', 'Ashwin', 'Bhaskar', 'Chetan', 'Deepak',
  'Ganesh', 'Girish', 'Hari', 'Harish', 'Karthik', 'Kiran', 'Krishna', 'Lokesh', 'Madhav', 'Manoj',
  'Naveen', 'Nikhil', 'Pavan', 'Pranav', 'Rahul', 'Rajesh', 'Rohan', 'Rohit', 'Sanjay', 'Santhosh',
  'Shashi', 'Shiva', 'Suresh', 'Umesh', 'Varun', 'Vijay', 'Vikram', 'Vinay', 'Vivek', 'Yash',
  'Aishwarya', 'Amrita', 'Anjali', 'Anusha', 'Archana', 'Asha', 'Bindu', 'Chaithra', 'Deepa', 'Divya',
  'Geetha', 'Harshitha', 'Indu', 'Jyothi', 'Kavya', 'Kusuma', 'Latha', 'Madhavi', 'Meghana', 'Meera',
  'Nandini', 'Neha', 'Nisha', 'Pavitra', 'Pooja', 'Priya', 'Priyanka', 'Radha', 'Ragini', 'Rakshitha',
  'Rashmi', 'Rupa', 'Sandhya', 'Shalini', 'Shilpa', 'Shruthi', 'Sneha', 'Sudha', 'Sujatha', 'Sunitha',
  'Swathi', 'Tejaswini', 'Uma', 'Usha', 'Vani', 'Varshini', 'Vidya', 'Vijayalaxmi', 'Yashaswini', 'Yashodha'
];

const LAST_NAMES = [
  'Bhat', 'Rao', 'Kumar', 'Sharma', 'Patil', 'Gowda', 'Hegde', 'Nair', 'Reddy', 'Shenoy',
  'Joshi', 'Murthy', 'Kamath', 'Deshpande', 'Kulkarni', 'Pai', 'Babu', 'Prasad', 'Naidu', 'Shetty'
];

const SUBJECTS = {
  CSE: [
    { name: 'Database Management Systems', code: 'CS501', credits: 4 },
    { name: 'Computer Networks', code: 'CS502', credits: 4 },
    { name: 'Software Engineering', code: 'CS503', credits: 3 }
  ],
  ISE: [
    { name: 'Operating Systems', code: 'IS501', credits: 4 },
    { name: 'System Software', code: 'IS502', credits: 4 },
    { name: 'Web Technology', code: 'IS503', credits: 3 }
  ],
  ECE: [
    { name: 'Microcontrollers', code: 'EC501', credits: 4 },
    { name: 'Digital Signal Processing', code: 'EC502', credits: 4 },
    { name: 'Information Theory & Coding', code: 'EC503', credits: 3 }
  ],
  EEE: [
    { name: 'Power System Analysis', code: 'EE501', credits: 4 },
    { name: 'Control Systems', code: 'EE502', credits: 4 },
    { name: 'Electrical Machine Design', code: 'EE503', credits: 3 }
  ],
  ME: [
    { name: 'Design of Machine Elements', code: 'ME501', credits: 4 },
    { name: 'Dynamics of Machinery', code: 'ME502', credits: 4 },
    { name: 'Fluid Mechanics', code: 'ME503', credits: 3 }
  ],
  CE: [
    { name: 'Design of RC Structures', code: 'CV501', credits: 4 },
    { name: 'Geotechnical Engineering', code: 'CV502', credits: 4 },
    { name: 'Hydrology & Irrigation', code: 'CV503', credits: 3 }
  ],
  BT: [
    { name: 'Cell Biology & Genetics', code: 'BT501', credits: 4 },
    { name: 'Bioinformatics', code: 'BT502', credits: 4 },
    { name: 'Bioprocess Control', code: 'BT503', credits: 3 }
  ],
  AIML: [
    { name: 'Machine Learning', code: 'AM501', credits: 4 },
    { name: 'Artificial Intelligence', code: 'AM502', credits: 4 },
    { name: 'Neural Networks & Deep Learning', code: 'AM503', credits: 3 }
  ],
  DS: [
    { name: 'Data Mining & Warehousing', code: 'DS501', credits: 4 },
    { name: 'Applied Statistics', code: 'DS502', credits: 4 },
    { name: 'Big Data Analytics', code: 'DS503', credits: 3 }
  ],
  CS: [
    { name: 'Cryptography & Network Security', code: 'CY501', credits: 4 },
    { name: 'Ethical Hacking', code: 'CY502', credits: 4 },
    { name: 'Cyber Forensics', code: 'CY503', credits: 3 }
  ]
};

const generateDemoData = async (forceReset = false) => {
  // Check if database is already populated
  const studentCheck = await dbGet('SELECT COUNT(*) AS count FROM STUDENTS');
  if (studentCheck.count > 0 && !forceReset) {
    console.log('Database already contains records. Skipping initial demo seed.');
    return;
  }

  console.log('Generating database demo dataset...');

  // Start wrapping in SQLite block
  try {
    await dbRun('BEGIN TRANSACTION');
    await dbRun('PRAGMA foreign_keys = OFF');
    await dbRun('DELETE FROM STUDENTS');
    await dbRun('DELETE FROM TEACHERS');
    await dbRun('DELETE FROM DEPARTMENTS');
    await dbRun('DELETE FROM COURSES');
    await dbRun('DELETE FROM ATTENDANCE');
    await dbRun('DELETE FROM MARKS');
    await dbRun('DELETE FROM ASSIGNMENTS');
    await dbRun('DELETE FROM STUDENT_ASSIGNMENTS');
    await dbRun('DELETE FROM SQL_HISTORY');
    await dbRun('DELETE FROM TRIGGER_LOGS');
    await dbRun('DELETE FROM TRANSACTION_LOGS');
    await dbRun('PRAGMA foreign_keys = ON');

    const passwordHash = await bcrypt.hash('password123', 8);

    // 1. Seed Departments
    const deptIds = {};
    for (let dept of DEPARTMENTS) {
      await dbRun(
        'INSERT INTO DEPARTMENTS (NAME, CODE, BUDGET) VALUES (?, ?, ?)',
        [dept.name, dept.code, dept.budget]
      );
      const row = await dbGet('SELECT last_insert_rowid() as id');
      deptIds[dept.code] = row.id;
    }

    // 2. Seed Courses
    const courseIds = [];
    const courseByDept = {};
    for (let deptCode of Object.keys(SUBJECTS)) {
      const deptId = deptIds[deptCode];
      courseByDept[deptId] = [];
      for (let sub of SUBJECTS[deptCode]) {
        await dbRun(
          'INSERT INTO COURSES (NAME, CODE, CREDITS, DEPT_ID) VALUES (?, ?, ?, ?)',
          [sub.name, sub.code, sub.credits, deptId]
        );
        const row = await dbGet('SELECT last_insert_rowid() as id');
        courseIds.push(row.id);
        courseByDept[deptId].push(row.id);
      }
    }

    // 3. Seed Teachers
    const teacherIds = [];
    const designations = ['Professor', 'Associate Professor', 'Assistant Professor'];
    const qualifications = ['Ph.D in CSE', 'M.Tech', 'Ph.D in Electronics', 'Ph.D in Mechanical', 'M.Sc (Engg)'];

    for (let i = 0; i < TEACHER_NAMES.length; i++) {
      const name = TEACHER_NAMES[i];
      const empId = `EMP${1000 + i}`;
      const email = `${name.toLowerCase().replace(/[^a-z]/g, '')}@college.edu`;
      const phone = `9845${Math.floor(100000 + Math.random() * 900000)}`;
      const deptCodes = Object.keys(deptIds);
      const deptCode = deptCodes[i % deptCodes.length];
      const deptId = deptIds[deptCode];
      const desig = designations[i % designations.length];
      const qual = qualifications[i % qualifications.length];
      const exp = 5 + Math.floor(Math.random() * 20);

      await dbRun(
        `INSERT INTO TEACHERS (NAME, EMP_ID, EMAIL, PHONE, DEPT_ID, DESIGNATION, QUALIFICATION, EXPERIENCE, STATUS, PASSWORD_HASH)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Approved', ?)`,
        [name, empId, email, phone, deptId, desig, qual, exp, passwordHash]
      );
      const row = await dbGet('SELECT last_insert_rowid() as id');
      teacherIds.push(row.id);
    }

    // 4. Seed Students
    const studentIds = [];
    const sections = ['A', 'B'];
    const semesters = [1, 3, 5, 7];

    for (let i = 1; i <= 100; i++) {
      let firstName, lastName, name, deptCode, deptId, usn, email;
      if (i === 1) {
        firstName = 'Aarav';
        lastName = 'Bhat';
        name = 'Aarav Bhat';
        deptCode = 'CSE';
        deptId = deptIds['CSE'];
        usn = '1MS22CS101';
        email = 'aarav.bhat1@student.college.edu';
      } else {
        firstName = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
        lastName = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
        name = `${firstName} ${lastName}`;
        const deptCodes = Object.keys(deptIds);
        deptCode = deptCodes[i % deptCodes.length];
        deptId = deptIds[deptCode];
        usn = `1MS${22 + (i % 3)}${deptCode}${String(100 + i).slice(-3)}`;
        email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@student.college.edu`;
      }
      const phone = `9980${Math.floor(100000 + Math.random() * 900000)}`;
      const semester = semesters[i % semesters.length];
      const section = sections[i % sections.length];
      const address = `${Math.floor(Math.random() * 500) + 1}, ${Math.random() > 0.5 ? 'Indiranagar' : 'Jayanagar'}, Bangalore`;
      const photoUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${firstName}`;

      await dbRun(
        `INSERT INTO STUDENTS (NAME, USN, EMAIL, PHONE, DEPT_ID, SEMESTER, SECTION, ADDRESS, PHOTO_URL, STATUS, PASSWORD_HASH)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Approved', ?)`,
        [name, usn, email, phone, deptId, semester, section, address, photoUrl, passwordHash]
      );
      const row = await dbGet('SELECT last_insert_rowid() as id');
      studentIds.push(row.id);

      // Seed Student Grades/Marks and Attendance (approx 10 entries of attendance per student)
      const studentCourses = courseByDept[deptId] || [];
      for (let courseId of studentCourses) {
        // A. Add Marks for Exam Types
        // Internal 1
        await dbRun(
          `INSERT INTO MARKS (STUDENT_ID, COURSE_ID, EXAM_TYPE, MARKS_OBTAINED, MAX_MARKS) VALUES (?, ?, 'Internal 1', ?, 50)`,
          [row.id, courseId, 25 + Math.floor(Math.random() * 25)]
        );
        // Internal 2
        await dbRun(
          `INSERT INTO MARKS (STUDENT_ID, COURSE_ID, EXAM_TYPE, MARKS_OBTAINED, MAX_MARKS) VALUES (?, ?, 'Internal 2', ?, 50)`,
          [row.id, courseId, 25 + Math.floor(Math.random() * 25)]
        );
        // Semester End
        await dbRun(
          `INSERT INTO MARKS (STUDENT_ID, COURSE_ID, EXAM_TYPE, MARKS_OBTAINED, MAX_MARKS) VALUES (?, ?, 'Semester End', ?, 100)`,
          [row.id, courseId, 40 + Math.floor(Math.random() * 55)]
        );

        // B. Add 10 Attendance entries
        for (let day = 1; day <= 10; day++) {
          const dateStr = `2026-05-${String(day).padStart(2, '0')}`;
          const status = Math.random() > 0.15 ? 'Present' : 'Absent';
          await dbRun(
            `INSERT INTO ATTENDANCE (STUDENT_ID, COURSE_ID, DATE, STATUS) VALUES (?, ?, ?, ?)`,
            [row.id, courseId, dateStr, status]
          );
        }
      }
    }

    // 5. Seed some assignments
    for (let tId of teacherIds) {
      // Find course details for teacher's department
      const teacher = await dbGet(`SELECT DEPT_ID FROM TEACHERS WHERE TEACHER_ID = ?`, [tId]);
      if (teacher) {
        const deptCourses = courseByDept[teacher.DEPT_ID] || [];
        if (deptCourses.length > 0) {
          const courseId = deptCourses[0];
          await dbRun(
            `INSERT INTO ASSIGNMENTS (COURSE_ID, TEACHER_ID, TITLE, DESCRIPTION, DUE_DATE)
             VALUES (?, ?, 'Database Design Assignment', 'Draw the ER diagram and write SQL commands to build the schemas.', '2026-06-25')`,
            [courseId, tId]
          );
          const row = await dbGet('SELECT last_insert_rowid() as id');
          const assignId = row.id;

          // Seed some submissions from students of the same department
          const students = await dbAll(`SELECT STUDENT_ID FROM STUDENTS WHERE DEPT_ID = ? LIMIT 5`, [teacher.DEPT_ID]);
          for (let student of students) {
            await dbRun(
              `INSERT INTO STUDENT_ASSIGNMENTS (ASSIGNMENT_ID, STUDENT_ID, SUBMISSION_DATE, FILE_URL, STATUS, MARKS_AWARDED)
               VALUES (?, ?, '2026-06-15', 'https://example.com/submission.pdf', 'Graded', ?)`,
              [assignId, student.STUDENT_ID, 8 + Math.floor(Math.random() * 3)]
            );
          }
        }
      }
    }

    // Write a trigger log indicating that the initial seeding completed and database triggers were initialized
    await dbRun(
      `INSERT INTO TRIGGER_LOGS (TRIGGER_NAME, EVENT_TYPE, TABLE_NAME, LOG_MESSAGE) VALUES (?, ?, ?, ?)`,
      ['INITIAL_SEED', 'SYSTEM', 'ALL', 'Demo data seeded successfully: 10 Departments, 20 Teachers, 100 Students, Marks, and Attendance. Trigger monitors active.']
    );

    await dbRun('COMMIT');
    console.log(`Demo data successfully seeded in database.sqlite!`);
  } catch (err) {
    await dbRun('ROLLBACK');
    console.error('Error seeding demo data:', err);
  }
};

module.exports = {
  generateDemoData
};
