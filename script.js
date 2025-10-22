/* script.js - offline SMS app using localStorage
   Keep it in same folder as index.html and style.css.
*/

(() => {
    // --- Storage keys
    const KEY = {
      STUDENTS: 'sms_students_v1',
      COURSES:  'sms_courses_v1',
      ENROLL:   'sms_enroll_v1',
      ATT:      'sms_att_v1',
      GRADES:   'sms_grades_v1'
    };
  
    // --- In-memory arrays
    let students = [];
    let courses = [];
    let enrollments = []; // {studentId, courseId}
    let attendance = [];  // {studentId, courseId, date, present}
    let grades = [];      // {studentId, courseId, grade}
  
    // --- Utils
    const $ = sel => document.querySelector(sel);
    const $$ = sel => Array.from(document.querySelectorAll(sel));
    const byId = id => document.getElementById(id);
    const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    const load = (k) => JSON.parse(localStorage.getItem(k) || '[]');
    const uid = (arr) => (arr.length ? Math.max(...arr.map(x=>x.id||0)) + 1 : 1);
  
    // --- Load all from storage
    function loadAll() {
      students = load(KEY.STUDENTS);
      courses  = load(KEY.COURSES);
      enrollments = load(KEY.ENROLL);
      attendance = load(KEY.ATT);
      grades = load(KEY.GRADES);
    }
    function saveAll() {
      save(KEY.STUDENTS, students);
      save(KEY.COURSES, courses);
      save(KEY.ENROLL, enrollments);
      save(KEY.ATT, attendance);
      save(KEY.GRADES, grades);
      refreshCounts();
    }
  
    // --- Render helpers
    function refreshCounts() {
      byId('cardStudents').textContent = students.length;
      byId('cardCourses').textContent = courses.length;
      byId('cardEnroll').textContent = enrollments.length;
      byId('cardAttendance').textContent = attendance.length;
    }
  
    // Students table
    function renderStudents(filter='') {
      const tbody = byId('studentsTable').querySelector('tbody');
      tbody.innerHTML = '';
      const f = filter.trim().toLowerCase();
      students.forEach(s => {
        if (f && !(`${s.id} ${s.name}`.toLowerCase().includes(f))) return;
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${s.id}</td>
          <td>${escapeHtml(s.name)}</td>
          <td>${escapeHtml(s.email||'')}</td>
          <td>${escapeHtml(s.dob||'')}</td>
          <td class="actions">
            <button data-id="${s.id}" class="edit-student">Edit</button>
            <button data-id="${s.id}" class="delete-student danger">Delete</button>
          </td>`;
        tbody.appendChild(tr);
      });
      // attach handlers
      $$('.edit-student').forEach(btn => btn.onclick = e => editStudentForm(+e.target.dataset.id));
      $$('.delete-student').forEach(btn => btn.onclick = e => deleteStudent(+e.target.dataset.id));
    }
  
    // Courses table
    function renderCourses(filter='') {
      const tbody = byId('coursesTable').querySelector('tbody');
      tbody.innerHTML = '';
      const f = filter.trim().toLowerCase();
      courses.forEach(c => {
        if (f && !(`${c.id} ${c.code} ${c.title}`.toLowerCase().includes(f))) return;
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${c.id}</td>
          <td>${escapeHtml(c.code)}</td>
          <td>${escapeHtml(c.title)}</td>
          <td>${c.credit||0}</td>
          <td class="actions">
            <button data-id="${c.id}" class="edit-course">Edit</button>
            <button data-id="${c.id}" class="delete-course danger">Delete</button>
          </td>`;
        tbody.appendChild(tr);
      });
      $$('.edit-course').forEach(btn => btn.onclick = e => editCourseForm(+e.target.dataset.id));
      $$('.delete-course').forEach(btn => btn.onclick = e => deleteCourse(+e.target.dataset.id));
    }
  
    // Enrollments
    function renderEnrollments() {
      const tbody = byId('enrollTable').querySelector('tbody');
      tbody.innerHTML = '';
      enrollments.forEach(en => {
        const s = students.find(x=>x.id===en.studentId);
        const c = courses.find(x=>x.id===en.courseId);
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${en.studentId}</td>
          <td>${escapeHtml(s? s.name : '(deleted)')}</td>
          <td>${en.courseId}</td>
          <td>${escapeHtml(c? c.title : '(deleted)')}</td>
          <td class="actions"><button data-s="${en.studentId}" data-c="${en.courseId}" class="unenroll danger">Unenroll</button></td>`;
        tbody.appendChild(tr);
      });
      $$('.unenroll').forEach(b => b.onclick = e => {
        const sid = +e.target.dataset.s, cid = +e.target.dataset.c;
        if (!confirm('Remove enrollment?')) return;
        enrollments = enrollments.filter(x => !(x.studentId===sid && x.courseId===cid));
        saveAll(); renderEnrollments(); refreshSelects();
      });
    }
  
    // Attendance table
    function renderAttendance() {
      const tbody = byId('attTable').querySelector('tbody');
      tbody.innerHTML = '';
      attendance.forEach(a => {
        const s = students.find(x=>x.id===a.studentId);
        const c = courses.find(x=>x.id===a.courseId);
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${escapeHtml(s? s.name:'(deleted)')}</td>
          <td>${escapeHtml(c? c.title:'(deleted)')}</td>
          <td>${escapeHtml(a.date)}</td>
          <td>${a.present? 'Yes' : 'No'}</td>
          <td class="actions"><button data-i="${a.studentId}" data-c="${a.courseId}" data-d="${a.date}" class="del-att danger">Delete</button></td>`;
        tbody.appendChild(tr);
      });
      $$('.del-att').forEach(b => b.onclick = e => {
        const sid = +e.target.dataset.i, cid = +e.target.dataset.c, d = e.target.dataset.d;
        if (!confirm('Delete this attendance record?')) return;
        attendance = attendance.filter(x=>!(x.studentId===sid && x.courseId===cid && x.date===d));
        saveAll(); renderAttendance();
      });
    }
  
    // Grades table
    function renderGrades() {
      const tbody = byId('gradesTable').querySelector('tbody');
      tbody.innerHTML = '';
      grades.forEach(g => {
        const s = students.find(x=>x.id===g.studentId);
        const c = courses.find(x=>x.id===g.courseId);
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${escapeHtml(s? s.name:'(deleted)')}</td>
          <td>${escapeHtml(c? c.title:'(deleted)')}</td>
          <td>${Number(g.grade).toFixed(2)}</td>
          <td class="actions"><button data-s="${g.studentId}" data-c="${g.courseId}" class="del-grade danger">Delete</button></td>`;
        tbody.appendChild(tr);
      });
      $$('.del-grade').forEach(b => b.onclick = e => {
        const sid = +e.target.dataset.s, cid = +e.target.dataset.c;
        if (!confirm('Delete this grade?')) return;
        grades = grades.filter(x=>!(x.studentId===sid && x.courseId===cid));
        saveAll(); renderGrades();
      });
    }
  
    // --- Forms and operations
  
    function addStudent(data) {
      const id = uid(students);
      students.push({id, name: data.name, email: data.email, dob: data.dob});
      saveAll();
      renderStudents(); refreshSelects();
      showToast('Student added');
    }
    function editStudentForm(id) {
      const s = students.find(x=>x.id===id);
      if(!s) return alert('Student not found');
      const newName = prompt('Name', s.name);
      if (newName===null) return;
      s.name = newName.trim() || s.name;
      const newEmail = prompt('Email', s.email);
      if (newEmail!==null) s.email = newEmail.trim();
      const newDob = prompt('DOB (YYYY-MM-DD)', s.dob);
      if (newDob!==null) s.dob = newDob.trim();
      saveAll(); renderStudents(); refreshSelects();
      showToast('Student updated');
    }
    function deleteStudent(id) {
      if (!confirm('Delete student and all related records?')) return;
      students = students.filter(s=>s.id!==id);
      enrollments = enrollments.filter(e=>e.studentId!==id);
      attendance = attendance.filter(a=>a.studentId!==id);
      grades = grades.filter(g=>g.studentId!==id);
      saveAll(); renderStudents(); renderEnrollments(); renderAttendance(); renderGrades(); refreshSelects();
      showToast('Student removed');
    }
  
    function addCourse(data) {
      const id = uid(courses);
      courses.push({id, code: data.code, title: data.title, credit: Number(data.credit||0)});
      saveAll();
      renderCourses(); refreshSelects();
      showToast('Course added');
    }
    function editCourseForm(id) {
      const c = courses.find(x=>x.id===id);
      if(!c) return alert('Course not found');
      const newCode = prompt('Code', c.code);
      if (newCode===null) return;
      c.code = newCode.trim() || c.code;
      const newTitle = prompt('Title', c.title);
      if (newTitle!==null) c.title = newTitle.trim();
      const newCredit = prompt('Credits', c.credit);
      if (newCredit!==null) c.credit = Number(newCredit) || c.credit;
      saveAll(); renderCourses(); refreshSelects();
      showToast('Course updated');
    }
    function deleteCourse(id) {
      if (!confirm('Delete course and all related records?')) return;
      courses = courses.filter(c=>c.id!==id);
      enrollments = enrollments.filter(e=>e.courseId!==id);
      attendance = attendance.filter(a=>a.courseId!==id);
      grades = grades.filter(g=>g.courseId!==id);
      saveAll(); renderCourses(); renderEnrollments(); renderAttendance(); renderGrades(); refreshSelects();
      showToast('Course removed');
    }
  
    function enrollStudent(sid, cid) {
      if (!students.find(s=>s.id===sid)) return alert('Student not found');
      if (!courses.find(c=>c.id===cid)) return alert('Course not found');
      if (enrollments.find(e=>e.studentId===sid && e.courseId===cid)) return alert('Already enrolled');
      enrollments.push({studentId: sid, courseId: cid});
      saveAll(); renderEnrollments(); showToast('Enrolled');
    }
  
    // Attendance: load roster -> render checkboxes
    function loadRosterForCourse(cid) {
      const roster = enrollments.filter(e=>e.courseId===cid).map(e=>students.find(s=>s.id===e.studentId)).filter(Boolean);
      const container = byId('attendanceList');
      container.innerHTML = '';
      if (!roster.length) { container.innerHTML = '<div class="muted">No students enrolled</div>'; return; }
      roster.forEach(s => {
        const div = document.createElement('div');
        div.style.display='flex';
        div.style.gap='8px';
        div.style.alignItems='center';
        div.style.marginBottom='8px';
        div.innerHTML = `<label style="flex:1">${escapeHtml(s.name)} <small class="muted">(#${s.id})</small></label>
          <label><input type="checkbox" data-s="${s.id}" class="att-check" checked /> Present</label>`;
        container.appendChild(div);
      });
    }
  
    function saveAttendanceForCourse(cid, dateStr) {
      const checks = Array.from(document.querySelectorAll('.att-check'));
      if (!checks.length) return alert('Load roster first');
      checks.forEach(cb => {
        const sid = +cb.dataset.s;
        // Prevent duplicate same date - we'll append but we can also remove existing for same student/course/date
        attendance = attendance.filter(a => !(a.studentId===sid && a.courseId===cid && a.date===dateStr));
        attendance.push({studentId: sid, courseId: cid, date: dateStr, present: cb.checked});
      });
      saveAll(); renderAttendance(); showToast('Attendance saved');
    }
  
    function addOrUpdateGrade(sid, cid, gval) {
      if (!students.find(x=>x.id===sid) || !courses.find(x=>x.id===cid)) return alert('Invalid student or course');
      // update if exists
      const existing = grades.find(x=>x.studentId===sid && x.courseId===cid);
      if (existing) existing.grade = Number(gval);
      else grades.push({studentId: sid, courseId: cid, grade: Number(gval)});
      saveAll(); renderGrades(); showToast('Grade saved');
    }
  
    // Reports
    function renderTranscript(sid) {
      const s = students.find(x=>x.id===sid);
      const area = byId('transcriptArea');
      area.innerHTML = '';
      if (!s) { area.innerHTML = '<div class="muted">Select student</div>'; return; }
      const list = grades.filter(g=>g.studentId===sid);
      if (!list.length) { area.innerHTML = '<div class="muted">No grades recorded</div>'; return; }
      const tbl = document.createElement('table');
      tbl.style.width='100%';
      const h = '<tr><th>Course</th><th>Code</th><th>Grade</th></tr>';
      const rows = list.map(g => {
        const c = courses.find(x=>x.id===g.courseId) || {};
        return `<tr><td>${escapeHtml(c.title||'(deleted)')}</td><td>${escapeHtml(c.code||'')}</td><td>${Number(g.grade).toFixed(2)}</td></tr>`;
      }).join('');
      area.innerHTML = `<table style="width:100%">${h}${rows}</table>`;
    }
  
    function renderCourseReport(cid) {
      const c = courses.find(x=>x.id===cid);
      const area = byId('courseReport');
      area.innerHTML = '';
      if (!c) { area.innerHTML = '<div class="muted">Select course</div>'; return; }
      // roster
      const roster = enrollments.filter(e=>e.courseId===cid).map(e=>students.find(s=>s.id===e.studentId)).filter(Boolean);
      // attendance per student
      const attSummary = {};
      attendance.filter(a=>a.courseId===cid).forEach(a=>{
        attSummary[a.studentId] = attSummary[a.studentId]||{present:0,total:0};
        attSummary[a.studentId].total++;
        if (a.present) attSummary[a.studentId].present++;
      });
      const rows = roster.map(s => {
        const att = attSummary[s.id] || {present:0,total:0};
        const perc = att.total? ((att.present/att.total)*100).toFixed(2) : 'N/A';
        return `<tr><td>${escapeHtml(s.name)}</td><td>${s.id}</td><td>${att.present}/${att.total}</td><td>${perc}</td></tr>`;
      }).join('');
      area.innerHTML = `<h4>${escapeHtml(c.title)} (${escapeHtml(c.code)})</h4>
        <div style="overflow:auto">
        <table style="width:100%"><thead><tr><th>Name</th><th>ID</th><th>Present/Total</th><th>%</th></tr></thead><tbody>${rows}</tbody></table>
        </div>`;
    }
  
    // --- Helpers for selects and UI
    function refreshSelects() {
      // student selects
      const studentSelects = ['en_slist','g_student','r_student'];
      studentSelects.forEach(id=>{
        const el = byId(id);
        if (!el) return;
        el.innerHTML = '<option value="">-- Select Student --</option>';
        students.forEach(s => {
          const opt = document.createElement('option'); opt.value = s.id; opt.text = `#${s.id} ${s.name}`;
          el.appendChild(opt);
        });
      });
      // course selects
      const courseSelects = ['en_clist','att_course','g_course','r_course'];
      courseSelects.forEach(id=>{
        const el = byId(id);
        if (!el) return;
        el.innerHTML = '<option value="">-- Select Course --</option>';
        courses.forEach(c => {
          const opt = document.createElement('option'); opt.value = c.id; opt.text = `#${c.id} ${c.code} — ${c.title}`;
          el.appendChild(opt);
        });
      });
    }
  
    // --- UI wiring
    function bindUI() {
      // navigation
      $$('.nav-btn').forEach(btn => {
        btn.onclick = e => {
          $$('.nav-btn').forEach(b=>b.classList.remove('active'));
          btn.classList.add('active');
          const tgt = btn.dataset.target;
          byId('pageTitle').textContent = btn.textContent;
          $$('.view').forEach(v=>v.classList.remove('active'));
          byId(tgt).classList.add('active');
        };
      });
  
      // Quick actions
      byId('qaAddStudent').onclick = () => { document.querySelector('[data-target="students"]').click(); };
      byId('qaAddCourse').onclick  = () => { document.querySelector('[data-target="courses"]').click(); };
      byId('qaEnroll').onclick     = () => { document.querySelector('[data-target="enroll"]').click(); };
      byId('qaAttendance').onclick = () => { document.querySelector('[data-target="attendance"]').click(); };
  
      // Student form
      byId('studentForm').onsubmit = (e) => {
        e.preventDefault();
        const name = byId('s_name').value.trim();
        if (!name) return alert('Name required');
        addStudent({name, email: byId('s_email').value.trim(), dob: byId('s_dob').value.trim()});
        byId('studentForm').reset();
        renderStudents();
      };
      byId('clearStudentForm').onclick = ()=> byId('studentForm').reset();
      byId('studentSearch').oninput = (e)=> renderStudents(e.target.value);
  
      // Course form
      byId('courseForm').onsubmit = (e) => {
        e.preventDefault();
        const code = byId('c_code').value.trim();
        const title = byId('c_title').value.trim();
        if (!code || !title) return alert('Code and Title required');
        addCourse({code, title, credit: byId('c_credit').value});
        byId('courseForm').reset();
        renderCourses();
      };
      byId('clearCourseForm').onclick = ()=> byId('courseForm').reset();
      byId('courseSearch').oninput = (e)=> renderCourses(e.target.value);
  
      // Enroll form
      byId('enrollForm').onsubmit = (e)=>{
        e.preventDefault();
        const sid = Number(byId('en_slist').value);
        const cid = Number(byId('en_clist').value);
        if (!sid || !cid) return alert('Select student and course');
        enrollStudent(sid, cid);
        renderEnrollments();
      };
  
      // Attendance
      byId('loadRoster').onclick = ()=>{
        const cid = Number(byId('att_course').value);
        if (!cid) return alert('Select course');
        loadRosterForCourse(cid);
      };
      byId('attForm').onsubmit = (e)=>{
        e.preventDefault();
        const cid = Number(byId('att_course').value);
        const date = byId('att_date').value.trim() || new Date().toISOString().slice(0,10);
        if (!cid) return alert('Select course');
        saveAttendanceForCourse(cid, date);
        byId('attForm').reset();
      };
  
      // Grades
      byId('gradeForm').onsubmit = (e)=>{
        e.preventDefault();
        const sid = Number(byId('g_student').value);
        const cid = Number(byId('g_course').value);
        const gval = Number(byId('g_value').value);
        if (!sid || !cid || isNaN(gval)) return alert('Select student, course and enter grade');
        if (gval < 0 || gval > 100) return alert('Grade must be 0-100');
        addOrUpdateGrade(sid, cid, gval);
        byId('gradeForm').reset();
      };
  
      // Reports selects
      byId('r_student').onchange = (e)=> renderTranscript(Number(e.target.value));
      byId('r_course').onchange  = (e)=> renderCourseReport(Number(e.target.value));
  
      // Export / Import
      byId('exportData').onclick = () => {
        const dump = {
          students, courses, enrollments, attendance, grades
        };
        const blob = new Blob([JSON.stringify(dump, null, 2)], {type:'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'sms-data.json'; a.click();
        URL.revokeObjectURL(url);
      };
      byId('importBtn').onclick = () => byId('importFile').click();
      byId('importFile').onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = ev => {
          try {
            const data = JSON.parse(ev.target.result);
            if (confirm('Importing will replace current data. Continue?')) {
              students = data.students || []; courses = data.courses || [];
              enrollments = data.enrollments || []; attendance = data.attendance || []; grades = data.grades || [];
              saveAll(); renderAll(); refreshSelects(); showToast('Data imported');
            }
          } catch (err) { alert('Invalid file'); }
        };
        reader.readAsText(f);
        e.target.value = '';
      };
  
      // Clear storage
      byId('clearStorage').onclick = () => {
        if (!confirm('Remove ALL data permanently?')) return;
        localStorage.removeItem(KEY.STUDENTS);
        localStorage.removeItem(KEY.COURSES);
        localStorage.removeItem(KEY.ENROLL);
        localStorage.removeItem(KEY.ATT);
        localStorage.removeItem(KEY.GRADES);
        loadAll(); renderAll(); refreshSelects(); showToast('All data cleared');
      };
  
      // Quick nav: when creating, update selects
      ['s_name','s_email','s_dob','c_code','c_title','c_credit'].forEach(x => {
        const el = byId(x); if (el) el.onkeydown = () => {};
      });
    } // bindUI
  
    function renderAll() {
      renderStudents();
      renderCourses();
      renderEnrollments();
      renderAttendance();
      renderGrades();
      refreshCounts();
    }
  
    // small helpers
    function escapeHtml(s){ if(!s && s!==0) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  
    // Toast (very small)
    let toastTimer = null;
    function showToast(msg) {
      let el = document.getElementById('__sms_toast');
      if (!el) {
        el = document.createElement('div'); el.id='__sms_toast';
        el.style.position='fixed'; el.style.right='16px'; el.style.bottom='16px';
        el.style.background='rgba(15,23,42,0.9)'; el.style.color='#fff'; el.style.padding='10px 14px'; el.style.borderRadius='10px';
        el.style.boxShadow='0 6px 18px rgba(15,23,42,0.18)'; el.style.zIndex='9999';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.style.display = 'block';
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(()=> el.style.display='none', 2200);
    }
  
    // init
    function init() {
      loadAll();
      bindUI();
      refreshSelects();
      renderAll();
      // attach quick button behaviors
      byId('qaAddStudent').onclick = ()=> document.querySelector('[data-target="students"]').click();
      // initial counts
      refreshCounts();
    }
  
    // Start
    init();
  
  })();
  