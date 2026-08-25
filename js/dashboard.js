// ============================================
// ENGLISH TASK - Teacher Dashboard Logic
// ============================================

let allSubmissions = [];
let allStudents = [];
let currentReviewId = null;
let currentDeleteId = null;
let progressChart = null;

// ---------- Initialize ----------
document.addEventListener('DOMContentLoaded', async () => {
  // Check if logged in
  if (sessionStorage.getItem('teacher_logged_in') !== 'true') {
    window.location.href = 'login.html';
    return;
  }

  try {
    await loadSupabase();
    getSupabase();

    // Load teacher name
    const teacherName = getTeacherName();
    document.getElementById('teacherDisplayName').textContent = teacherName;
    document.getElementById('teacherAvatar').textContent = teacherName.charAt(0).toUpperCase();

    // Load data
    await loadSubmissions();
    await loadDeadline();

    // Initialize chart
    initChart();
    updateChartStudentList();
    updateChart();
  } catch (e) {
    console.error('Dashboard init error:', e);
    showToast('Error loading dashboard. Please refresh.', 'error');
  }
});

// ---------- Logout ----------
function logoutTeacher() {
  sessionStorage.removeItem('teacher_logged_in');
  window.location.href = 'login.html';
}

// ---------- Load Submissions ----------
async function loadSubmissions() {
  try {
    const db = getSupabase();
    if (!db) {
      showToast('Database connection not available.', 'error');
      return;
    }

    const { data, error } = await db
      .from(TABLE_NAME)
      .select('*')
      .neq('status', 'Settings')
      .neq('student_name', '__SETTINGS__')
      .order('submission_date', { ascending: false });

    if (error) {
      console.error('Load error:', error);
      showToast('Error loading submissions: ' + error.message, 'error');
      return;
    }

    allSubmissions = data || [];
    updateStats();
    applyFilters();
    updateChartStudentList();
    updateChart();
  } catch (e) {
    console.error('Load submissions error:', e);
    showToast('Error loading submissions.', 'error');
  }
}

// ---------- Update Statistics ----------
function updateStats() {
  const total = allSubmissions.length;
  const reviewed = allSubmissions.filter(s => s.status === 'Reviewed').length;
  const pending = allSubmissions.filter(s => s.status === 'Submitted' || s.status === 'Under Review').length;
  const resubmit = allSubmissions.filter(s => s.status === 'Needs Resubmission').length;

  const marks = allSubmissions.filter(s => s.mark !== null && s.mark !== undefined).map(s => parseFloat(s.mark));
  const average = marks.length > 0 ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : '-';

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statReviewed').textContent = reviewed;
  document.getElementById('statPending').textContent = pending;
  document.getElementById('statResubmit').textContent = resubmit;
  document.getElementById('statAverage').textContent = average !== '-' ? average + '%' : '-';

  // Quick stats
  const highest = marks.length > 0 ? Math.max(...marks) : '-';
  const lowest = marks.length > 0 ? Math.min(...marks) : '-';
  const passCount = marks.filter(m => m >= 50).length;
  const passRate = marks.length > 0 ? Math.round((passCount / marks.length) * 100) + '%' : '-';
  const uniqueStudents = new Set(allSubmissions.map(s => s.student_username || s.student_name)).size;

  document.getElementById('statHighest').textContent = highest !== '-' ? highest + '/100' : '-';
  document.getElementById('statLowest').textContent = lowest !== '-' ? lowest + '/100' : '-';
  document.getElementById('statPassRate').textContent = passRate;
  document.getElementById('statTotalStudents').textContent = uniqueStudents || '-';
}

// ---------- Apply Filters ----------
function applyFilters() {
  const search = document.getElementById('filterSearch').value.toLowerCase().trim();
  const grade = document.getElementById('filterGrade').value;
  const section = document.getElementById('filterSection').value;
  const status = document.getElementById('filterStatus').value;
  const sort = document.getElementById('filterSort').value;

  let filtered = [...allSubmissions];

  // Filter by search
  if (search) {
    filtered = filtered.filter(s =>
      s.student_name && s.student_name.toLowerCase().includes(search)
    );
  }

  // Filter by grade
  if (grade) {
    filtered = filtered.filter(s => s.grade === grade);
  }

  // Filter by section
  if (section) {
    filtered = filtered.filter(s => s.section === section);
  }

  // Filter by status
  if (status) {
    filtered = filtered.filter(s => s.status === status);
  }

  // Sort
  switch (sort) {
    case 'newest':
      filtered.sort((a, b) => new Date(b.submission_date) - new Date(a.submission_date));
      break;
    case 'oldest':
      filtered.sort((a, b) => new Date(a.submission_date) - new Date(b.submission_date));
      break;
    case 'name':
      filtered.sort((a, b) => (a.student_name || '').localeCompare(b.student_name || ''));
      break;
    case 'grade':
      filtered.sort((a, b) => (a.grade || '').localeCompare(b.grade || ''));
      break;
  }

  renderTable(filtered);
  renderMobileCards(filtered);
}

// ---------- Render Table ----------
function renderTable(submissions) {
  const tbody = document.getElementById('submissionsBody');

  if (submissions.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9">
          <div class="empty-state">
            <div class="empty-icon">📭</div>
            <h3>No submissions found</h3>
            <p>Try adjusting your filters or wait for students to submit their work.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = submissions.map(s => `
    <tr>
      <td><strong>${escapeHtml(s.student_name)}</strong></td>
      <td>Grade ${escapeHtml(s.grade)}</td>
      <td>Section ${escapeHtml(s.section)}</td>
      <td>
        <span style="display: flex; align-items: center; gap: 0.4rem;">
          ${getFileIcon(s.file_name)} ${escapeHtml(s.file_name || '-')}
        </span>
      </td>
      <td>${formatDateShort(s.submission_date)}</td>
      <td>${getStatusBadge(s.status)}</td>
      <td><strong>${s.mark !== null && s.mark !== undefined ? s.mark + '/100' : '-'}</strong></td>
      <td style="max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(s.teacher_feedback || '')}">${escapeHtml(s.teacher_feedback || '-')}</td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-sm btn-outline btn-icon" onclick="previewFile('${s.id}')" title="Preview">👁️</button>
          <button class="btn btn-sm btn-outline btn-icon" onclick="downloadFile('${s.id}')" title="Download">⬇️</button>
          <button class="btn btn-sm btn-primary btn-icon" onclick="openReview('${s.id}')" title="Review">📝</button>
          <button class="btn btn-sm btn-danger btn-icon" onclick="openDelete('${s.id}')" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ---------- Render Mobile Cards ----------
function renderMobileCards(submissions) {
  const container = document.getElementById('mobileCards');
  const emptyState = document.getElementById('mobileEmpty');

  if (submissions.length === 0) {
    emptyState.style.display = 'block';
    // Remove any existing cards
    container.querySelectorAll('.submission-mobile-card').forEach(c => c.remove());
    return;
  }

  emptyState.style.display = 'none';

  // Remove existing cards
  container.querySelectorAll('.submission-mobile-card').forEach(c => c.remove());

  submissions.forEach(s => {
    const card = document.createElement('div');
    card.className = 'submission-mobile-card';
    card.innerHTML = `
      <div class="card-top">
        <div class="student-info">
          <h4>${getFileIcon(s.file_name)} ${escapeHtml(s.student_name)}</h4>
          <p>Grade ${escapeHtml(s.grade)} · Section ${escapeHtml(s.section)}</p>
        </div>
        ${getStatusBadge(s.status)}
      </div>
      <div class="card-details">
        <div class="detail-item">
          <div class="label">File</div>
          <div class="value">${escapeHtml(s.file_name || '-')}</div>
        </div>
        <div class="detail-item">
          <div class="label">Submitted</div>
          <div class="value">${formatDateShort(s.submission_date)}</div>
        </div>
        <div class="detail-item">
          <div class="label">Mark</div>
          <div class="value">${s.mark !== null && s.mark !== undefined ? s.mark + '/100' : '-'}</div>
        </div>
        <div class="detail-item">
          <div class="label">Feedback</div>
          <div class="value" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(s.teacher_feedback || '-')}</div>
        </div>
      </div>
      <div class="card-actions">
        <button class="btn btn-sm btn-outline" onclick="previewFile('${s.id}')">👁️ Preview</button>
        <button class="btn btn-sm btn-outline" onclick="downloadFile('${s.id}')">⬇️ Download</button>
        <button class="btn btn-sm btn-primary" onclick="openReview('${s.id}')">📝 Review</button>
        <button class="btn btn-sm btn-danger" onclick="openDelete('${s.id}')">🗑️ Delete</button>
      </div>
    `;
    container.appendChild(card);
  });
}

// ---------- File Preview ----------
function previewFile(id) {
  const submission = allSubmissions.find(s => s.id === id);
  if (!submission) {
    showToast('Submission not found.', 'error');
    return;
  }

  const content = document.getElementById('previewContent');
  const downloadBtn = document.getElementById('previewDownloadBtn');

  downloadBtn.href = submission.file_url || '#';

  const ext = submission.file_name ? submission.file_name.split('.').pop().toLowerCase() : '';

  if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext)) {
    content.innerHTML = `<img src="${submission.file_url}" alt="${escapeHtml(submission.file_name)}" style="max-width:100%; max-height:500px;">`;
  } else if (ext === 'pdf') {
    content.innerHTML = `<iframe src="${submission.file_url}" title="PDF Preview"></iframe>`;
  } else if (['txt', 'csv'].includes(ext)) {
    content.innerHTML = `<div style="padding: 1rem; text-align: center;">
      <p>Text preview requires downloading the file.</p>
      <a href="${submission.file_url}" target="_blank" class="btn btn-primary">⬇️ Download to View</a>
    </div>`;
  } else {
    content.innerHTML = `<div style="padding: 2rem; text-align: center;">
      <div style="font-size: 3rem; margin-bottom: 1rem;">${getFileIcon(submission.file_name)}</div>
      <h4>${escapeHtml(submission.file_name)}</h4>
      <p>Preview is not available for this file type.</p>
      <a href="${submission.file_url}" target="_blank" class="btn btn-primary" style="margin-top: 0.5rem;">⬇️ Download File</a>
    </div>`;
  }

  openModal('previewModal');
}

// ---------- Download File ----------
function downloadFile(id) {
  const submission = allSubmissions.find(s => s.id === id);
  if (!submission) {
    showToast('Submission not found.', 'error');
    return;
  }

  if (submission.file_url) {
    window.open(submission.file_url, '_blank');
  } else {
    showToast('File URL not available.', 'error');
  }
}

// ---------- Review Modal ----------
function openReview(id) {
  const submission = allSubmissions.find(s => s.id === id);
  if (!submission) {
    showToast('Submission not found.', 'error');
    return;
  }

  currentReviewId = id;

  document.getElementById('reviewStudentName').textContent = submission.student_name;
  document.getElementById('reviewGradeSection').textContent = 'Grade ' + submission.grade + ' · Section ' + submission.section;
  document.getElementById('reviewFileName').textContent = submission.file_name || '-';
  document.getElementById('reviewMark').value = submission.mark !== null && submission.mark !== undefined ? submission.mark : '';
  document.getElementById('reviewStatus').value = submission.status || 'Under Review';
  document.getElementById('reviewFeedback').value = submission.teacher_feedback || '';
  document.getElementById('reviewAlert').innerHTML = '';

  openModal('reviewModal');
}

async function saveReview() {
  if (!currentReviewId) return;

  const markVal = document.getElementById('reviewMark').value;
  const status = document.getElementById('reviewStatus').value;
  const feedback = document.getElementById('reviewFeedback').value.trim();
  const alertDiv = document.getElementById('reviewAlert');

  // Validate mark
  if (markVal !== '') {
    const mark = parseFloat(markVal);
    if (isNaN(mark) || mark < 0 || mark > 100) {
      alertDiv.innerHTML = '<div class="alert alert-danger"><span class="alert-icon">⚠️</span><div>Mark must be between 0 and 100.</div></div>';
      return;
    }
  }

  const btn = document.getElementById('saveReviewBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Saving...';

  try {
    const db = getSupabase();
    if (!db) throw new Error('Database connection not available.');

    const updateData = {
      status: status,
      teacher_feedback: feedback || null,
      mark: markVal !== '' ? parseFloat(markVal) : null,
      updated_at: new Date().toISOString()
    };

    // Auto-set status to Reviewed if mark is given and status is still Under Review
    if (markVal !== '' && status === 'Under Review') {
      updateData.status = 'Reviewed';
    }

    const { error } = await db
      .from(TABLE_NAME)
      .update(updateData)
      .eq('id', currentReviewId);

    if (error) throw new Error(error.message);

    showToast('Review saved successfully!', 'success');
    closeModal('reviewModal');

    // Reload data
    await loadSubmissions();

  } catch (error) {
    console.error('Save review error:', error);
    alertDiv.innerHTML = `<div class="alert alert-danger"><span class="alert-icon">❌</span><div>${error.message}</div></div>`;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '💾 Save Review';
  }
}

// ---------- Delete ----------
function openDelete(id) {
  currentDeleteId = id;
  openModal('deleteModal');
}

async function confirmDelete() {
  if (!currentDeleteId) return;

  const btn = document.getElementById('confirmDeleteBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Deleting...';

  try {
    const db = getSupabase();
    if (!db) throw new Error('Database connection not available.');

    const submission = allSubmissions.find(s => s.id === currentDeleteId);

    // Delete file from storage if path exists
    if (submission && submission.file_path) {
      await db.storage.from(STORAGE_BUCKET).remove([submission.file_path]);
    }

    // Delete record
    const { error } = await db
      .from(TABLE_NAME)
      .delete()
      .eq('id', currentDeleteId);

    if (error) throw new Error(error.message);

    showToast('Submission deleted successfully.', 'success');
    closeModal('deleteModal');

    // Reload data
    await loadSubmissions();

  } catch (error) {
    console.error('Delete error:', error);
    showToast('Error deleting submission: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '🗑️ Delete';
  }
}

// ---------- Deadline Management ----------
async function loadDeadline() {
  try {
    const deadline = await getDeadline();
    const display = document.getElementById('currentDeadline');

    if (deadline) {
      const deadlineDate = new Date(deadline);
      const now = new Date();
      if (now > deadlineDate) {
        display.innerHTML = `<span style="color: var(--accent-red); font-weight: 600;">⚠️ Deadline passed:</span> ${formatDateTime(deadline)}`;
      } else {
        display.textContent = formatDateTime(deadline);
      }
    } else {
      display.textContent = 'No deadline set';
    }
  } catch (e) {
    console.error('Load deadline error:', e);
  }
}

function openDeadlineModal() {
  const input = document.getElementById('newDeadline');
  // Set default to current deadline or 7 days from now
  const current = allSubmissions.length > 0 && allSubmissions[0].deadline ? new Date(allSubmissions[0].deadline) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  input.value = current.toISOString().slice(0, 16);
  openModal('deadlineModal');
}

async function saveDeadline() {
  const input = document.getElementById('newDeadline');
  const deadlineVal = input.value;

  if (!deadlineVal) {
    showToast('Please select a deadline date and time.', 'error');
    return;
  }

  const deadlineISO = new Date(deadlineVal).toISOString();

  try {
    const success = await setDeadline(deadlineISO);
    if (success) {
      showToast('Deadline updated successfully!', 'success');
      closeModal('deadlineModal');
      await loadDeadline();
      await loadSubmissions();
    } else {
      showToast('Error updating deadline.', 'error');
    }
  } catch (e) {
    showToast('Error updating deadline.', 'error');
  }
}

// ---------- Teacher Profile ----------
function openTeacherProfile() {
  document.getElementById('editTeacherName').value = getTeacherName();
  openModal('profileModal');
}

function saveTeacherName() {
  const name = document.getElementById('editTeacherName').value.trim();
  if (!name) {
    showToast('Please enter a teacher name.', 'error');
    return;
  }

  setTeacherName(name);
  document.getElementById('teacherDisplayName').textContent = name;
  document.getElementById('teacherAvatar').textContent = name.charAt(0).toUpperCase();
  closeModal('profileModal');
  showToast('Teacher name updated!', 'success');
}

// ============================================
// STUDENT MANAGEMENT
// ============================================

// ---------- Open Students Modal ----------
async function openStudentsModal() {
  openModal('studentsModal');
  await loadStudents();
}

// ---------- Load Students ----------
async function loadStudents() {
  try {
    const db = getSupabase();
    if (!db) return;

    const { data, error } = await db
      .from('students')
      .select('*')
      .order('grade', { ascending: true })
      .order('section', { ascending: true })
      .order('student_name', { ascending: true });

    if (error) {
      console.error('Load students error:', error);
      return;
    }

    allStudents = data || [];
    renderStudentsList();
  } catch (e) {
    console.error('Load students error:', e);
  }
}

// ---------- Render Students List ----------
function renderStudentsList() {
  const list = document.getElementById('studentsList');
  const count = document.getElementById('studentCount');
  count.textContent = allStudents.length;

  if (allStudents.length === 0) {
    list.innerHTML = `
      <div class="empty-state" style="padding: 1.5rem;">
        <div class="empty-icon" style="font-size: 2.5rem;">👥</div>
        <h3 style="font-size: 1rem;">No students yet</h3>
        <p style="font-size: 0.85rem;">Upload an Excel file or add students manually.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = `
    <table style="width: 100%; font-size: 0.85rem;">
      <thead>
        <tr>
          <th style="padding: 0.5rem;">Username</th>
          <th style="padding: 0.5rem;">Name</th>
          <th style="padding: 0.5rem;">Grade</th>
          <th style="padding: 0.5rem;">Section</th>
          <th style="padding: 0.5rem;">Password</th>
          <th style="padding: 0.5rem;">Action</th>
        </tr>
      </thead>
      <tbody>
        ${allStudents.map(s => `
          <tr>
            <td style="padding: 0.5rem; font-weight: 600;">${escapeHtml(s.username)}</td>
            <td style="padding: 0.5rem;">${escapeHtml(s.student_name)}</td>
            <td style="padding: 0.5rem;">${escapeHtml(s.grade)}</td>
            <td style="padding: 0.5rem;">${escapeHtml(s.section)}</td>
            <td style="padding: 0.5rem; font-family: monospace; color: var(--text-light);">${escapeHtml(s.password)}</td>
            <td style="padding: 0.5rem;">
              <button class="btn btn-sm btn-danger btn-icon" onclick="deleteStudent('${s.id}')" title="Delete" style="width: 28px; height: 28px; font-size: 0.8rem;">🗑️</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ---------- Add Single Student ----------
async function addSingleStudent() {
  const username = document.getElementById('newUsername').value.trim().toLowerCase();
  const password = document.getElementById('newPassword').value.trim();
  const studentName = document.getElementById('newStudentName').value.trim();
  const grade = document.getElementById('newGrade').value;
  const section = document.getElementById('newSection').value;
  const alertDiv = document.getElementById('studentsAlert');

  if (!username || !password || !studentName) {
    alertDiv.innerHTML = '<div class="alert alert-danger"><span class="alert-icon">⚠️</span><div>Please fill in all fields (username, password, name).</div></div>';
    return;
  }

  try {
    const db = getSupabase();
    if (!db) throw new Error('Database connection not available.');

    const { error } = await db
      .from('students')
      .insert({
        username: username,
        password: password,
        student_name: studentName,
        grade: grade,
        section: section
      });

    if (error) {
      if (error.message.includes('unique')) {
        throw new Error('Username "' + username + '" already exists. Choose a different username.');
      }
      throw new Error(error.message);
    }

    showToast('Student "' + studentName + '" added successfully!', 'success');
    alertDiv.innerHTML = '';

    // Clear form
    document.getElementById('newUsername').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('newStudentName').value = '';

    await loadStudents();
  } catch (error) {
    console.error('Add student error:', error);
    alertDiv.innerHTML = `<div class="alert alert-danger"><span class="alert-icon">❌</span><div>${error.message}</div></div>`;
  }
}

// ---------- Excel Upload ----------
async function handleExcelUpload(input) {
  const file = input.files[0];
  if (!file) return;

  const alertDiv = document.getElementById('studentsAlert');

  try {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    if (rows.length === 0) {
      alertDiv.innerHTML = '<div class="alert alert-warning"><span class="alert-icon">⚠️</span><div>The Excel file is empty.</div></div>';
      return;
    }

    // Validate columns
    const firstRow = rows[0];
    const hasUsername = 'username' in firstRow || 'Username' in firstRow;
    const hasPassword = 'password' in firstRow || 'Password' in firstRow;
    const hasName = 'name' in firstRow || 'Name' in firstRow || 'student_name' in firstRow || 'Student Name' in firstRow;
    const hasGrade = 'grade' in firstRow || 'Grade' in firstRow;
    const hasSection = 'section' in firstRow || 'Section' in firstRow;

    if (!hasUsername || !hasPassword || !hasName || !hasGrade || !hasSection) {
      alertDiv.innerHTML = `
        <div class="alert alert-danger">
          <span class="alert-icon">❌</span>
          <div>
            <strong>Invalid Excel format.</strong>
            <p style="margin: 0.5rem 0 0; font-size: 0.85rem;">Your Excel file must have these column headers: <strong>username, password, name, grade, section</strong></p>
            <p style="margin: 0.25rem 0 0; font-size: 0.85rem;">Found columns: ${Object.keys(firstRow).join(', ')}</p>
          </div>
        </div>`;
      return;
    }

    // Normalize column names
    const students = rows.map(row => ({
      username: String(row.username || row.Username || '').trim().toLowerCase(),
      password: String(row.password || row.Password || '').trim(),
      student_name: String(row.name || row.Name || row.student_name || row['Student Name'] || '').trim(),
      grade: String(row.grade || row.Grade || '').trim(),
      section: String(row.section || row.Section || '').trim()
    })).filter(s => s.username && s.password && s.student_name);

    if (students.length === 0) {
      alertDiv.innerHTML = '<div class="alert alert-warning"><span class="alert-icon">⚠️</span><div>No valid student rows found. Make sure all required fields are filled.</div></div>';
      return;
    }

    // Insert students
    const db = getSupabase();
    if (!db) throw new Error('Database connection not available.');

    let inserted = 0;
    let skipped = 0;
    let errors = [];

    for (const student of students) {
      const { error } = await db
        .from('students')
        .insert(student);

      if (error) {
        if (error.message.includes('unique')) {
          skipped++;
        } else {
          errors.push(student.username + ': ' + error.message);
        }
      } else {
        inserted++;
      }
    }

    let msg = `✅ ${inserted} student(s) added successfully!`;
    if (skipped > 0) msg += ` ⚠️ ${skipped} skipped (duplicate username).`;
    if (errors.length > 0) msg += ` ❌ ${errors.length} errors.`;

    alertDiv.innerHTML = `<div class="alert alert-success"><span class="alert-icon">✅</span><div>${msg}</div></div>`;
    showToast(`${inserted} student(s) imported!`, 'success');

    input.value = '';
    await loadStudents();

  } catch (error) {
    console.error('Excel upload error:', error);
    alertDiv.innerHTML = `<div class="alert alert-danger"><span class="alert-icon">❌</span><div>Error reading Excel file: ${error.message}</div></div>`;
    input.value = '';
  }
}

// ---------- Download Template ----------
function downloadTemplate() {
  const template = [
    { username: 'ahmed123', password: 'pass1234', name: 'Ahmed Ali', grade: '6', section: 'A' },
    { username: 'sara456', password: 'pass5678', name: 'Sara Mohammed', grade: '6', section: 'B' },
    { username: 'omar789', password: 'pass9012', name: 'Omar Hassan', grade: '7', section: 'A' }
  ];

  const ws = XLSX.utils.json_to_sheet(template);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  XLSX.writeFile(wb, 'students-template.xlsx');
  showToast('Template downloaded!', 'success');
}

// ---------- Delete Student ----------
async function deleteStudent(id) {
  if (!confirm('Are you sure you want to delete this student?')) return;

  try {
    const db = getSupabase();
    if (!db) throw new Error('Database connection not available.');

    const { error } = await db
      .from('students')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    showToast('Student deleted.', 'success');
    await loadStudents();
  } catch (error) {
    showToast('Error deleting student: ' + error.message, 'error');
  }
}

// ---------- Clear All Students ----------
async function clearAllStudents() {
  if (!confirm('Are you sure you want to delete ALL students? This cannot be undone.')) return;
  if (!confirm('This will remove all student accounts. Students will not be able to log in. Continue?')) return;

  try {
    const db = getSupabase();
    if (!db) throw new Error('Database connection not available.');

    const { error } = await db
      .from('students')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (error) throw new Error(error.message);

    showToast('All students deleted.', 'success');
    await loadStudents();
  } catch (error) {
    showToast('Error clearing students: ' + error.message, 'error');
  }
}

// ============================================
// PROGRESS CHART
// ============================================

// ---------- Initialize Chart ----------
function initChart() {
  const ctx = document.getElementById('progressChart');
  if (!ctx) return;

  progressChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: []
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            padding: 15,
            font: { family: 'Poppins', size: 12 }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(30, 41, 59, 0.9)',
          titleFont: { family: 'Poppins', size: 13 },
          bodyFont: { family: 'Poppins', size: 12 },
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ' + context.parsed.y + '/100';
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: 'Mark',
            font: { family: 'Poppins', weight: '600', size: 13 }
          },
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { font: { family: 'Poppins', size: 11 } }
        },
        x: {
          title: {
            display: true,
            text: 'Submission Date',
            font: { family: 'Poppins', weight: '600', size: 13 }
          },
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { font: { family: 'Poppins', size: 11 }, maxRotation: 45 }
        }
      }
    }
  });
}

// ---------- Update Chart Student List ----------
function updateChartStudentList() {
  const select = document.getElementById('chartStudent');
  const gradeFilter = document.getElementById('chartGrade').value;
  const sectionFilter = document.getElementById('chartSection').value;

  // Get unique students from submissions that have marks
  const reviewedSubs = allSubmissions.filter(s =>
    s.status === 'Reviewed' && s.mark !== null && s.mark !== undefined
  );

  let students = [...new Set(reviewedSubs.map(s => s.student_name))];

  // Apply grade/section filter
  if (gradeFilter || sectionFilter) {
    students = students.filter(name => {
      const sub = reviewedSubs.find(s => s.student_name === name);
      if (!sub) return false;
      if (gradeFilter && sub.grade !== gradeFilter) return false;
      if (sectionFilter && sub.section !== sectionFilter) return false;
      return true;
    });
  }

  students.sort();

  // Save current value
  const current = select.value;

  // Rebuild options
  select.innerHTML = '<option value="all">All Students (Average)</option>';
  students.forEach(name => {
    select.innerHTML += `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`;
  });

  // Restore selection if still available
  if (students.includes(current) || current === 'all') {
    select.value = current;
  }
}

// ---------- Update Chart ----------
function updateChart() {
  if (!progressChart) return;

  const selectedStudent = document.getElementById('chartStudent').value;
  const gradeFilter = document.getElementById('chartGrade').value;
  const sectionFilter = document.getElementById('chartSection').value;
  const noData = document.getElementById('chartNoData');

  // Get reviewed submissions with marks
  let subs = allSubmissions.filter(s =>
    s.status === 'Reviewed' && s.mark !== null && s.mark !== undefined
  );

  // Apply grade/section filter
  if (gradeFilter) subs = subs.filter(s => s.grade === gradeFilter);
  if (sectionFilter) subs = subs.filter(s => s.section === sectionFilter);

  if (subs.length === 0) {
    progressChart.data.labels = [];
    progressChart.data.datasets = [];
    progressChart.update();
    noData.style.display = 'block';
    document.getElementById('progressChart').style.display = 'none';
    return;
  }

  noData.style.display = 'none';
  document.getElementById('progressChart').style.display = 'block';

  // Sort by date
  subs.sort((a, b) => new Date(a.submission_date) - new Date(b.submission_date));

  // Color palette for multiple students
  const colors = [
    { border: '#4F46E5', bg: 'rgba(79,70,229,0.1)' },
    { border: '#10B981', bg: 'rgba(16,185,129,0.1)' },
    { border: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
    { border: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
    { border: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
    { border: '#EC4899', bg: 'rgba(236,72,153,0.1)' },
    { border: '#06B6D4', bg: 'rgba(6,182,212,0.1)' },
    { border: '#F97316', bg: 'rgba(249,115,22,0.1)' }
  ];

  if (selectedStudent === 'all') {
    // Group by date and calculate average
    const dateMap = {};
    subs.forEach(s => {
      const dateKey = new Date(s.submission_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (!dateMap[dateKey]) dateMap[dateKey] = [];
      dateMap[dateKey].push(parseFloat(s.mark));
    });

    const labels = Object.keys(dateMap);
    const avgData = labels.map(d => Math.round(dateMap[d].reduce((a, b) => a + b, 0) / dateMap[d].length));

    progressChart.data.labels = labels;
    progressChart.data.datasets = [{
      label: 'Class Average',
      data: avgData,
      borderColor: colors[0].border,
      backgroundColor: colors[0].bg,
      borderWidth: 3,
      fill: true,
      tension: 0.3,
      pointRadius: 5,
      pointHoverRadius: 8,
      pointBackgroundColor: colors[0].border
    }];
  } else {
    // Show selected student's progress
    const studentSubs = subs.filter(s => s.student_name === selectedStudent);

    const labels = studentSubs.map(s =>
      new Date(s.submission_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    );
    const marks = studentSubs.map(s => parseFloat(s.mark));

    progressChart.data.labels = labels;
    progressChart.data.datasets = [{
      label: selectedStudent,
      data: marks,
      borderColor: colors[0].border,
      backgroundColor: colors[0].bg,
      borderWidth: 3,
      fill: true,
      tension: 0.3,
      pointRadius: 6,
      pointHoverRadius: 9,
      pointBackgroundColor: colors[0].border
    }];
  }

  progressChart.update();
}

// ============================================
// EXCEL EXPORT
// ============================================

// ---------- Export All Results ----------
function exportAllResults() {
  if (allSubmissions.length === 0) {
    showToast('No submissions to export.', 'warning');
    return;
  }

  const data = allSubmissions
    .filter(s => s.status !== 'Settings')
    .map(s => ({
      'Student Name': s.student_name,
      'Username': s.student_username || '',
      'Grade': s.grade,
      'Section': s.section,
      'File Name': s.file_name || '',
      'Submission Date': s.submission_date ? formatDateTime(s.submission_date) : '',
      'Status': s.status,
      'Mark': s.mark !== null && s.mark !== undefined ? s.mark : '',
      'Teacher Feedback': s.teacher_feedback || '',
      'Submission ID': s.submission_id || ''
    }));

  downloadExcel(data, 'English_Task_All_Results');
  showToast('Excel file downloaded!', 'success');
}

// ---------- Export Filtered Results ----------
function exportFilteredResults() {
  const search = document.getElementById('filterSearch').value.toLowerCase().trim();
  const grade = document.getElementById('filterGrade').value;
  const section = document.getElementById('filterSection').value;
  const status = document.getElementById('filterStatus').value;

  let filtered = [...allSubmissions].filter(s => s.status !== 'Settings');

  if (search) filtered = filtered.filter(s => s.student_name && s.student_name.toLowerCase().includes(search));
  if (grade) filtered = filtered.filter(s => s.grade === grade);
  if (section) filtered = filtered.filter(s => s.section === section);
  if (status) filtered = filtered.filter(s => s.status === status);

  if (filtered.length === 0) {
    showToast('No submissions match your current filters.', 'warning');
    return;
  }

  const data = filtered.map(s => ({
    'Student Name': s.student_name,
    'Username': s.student_username || '',
    'Grade': s.grade,
    'Section': s.section,
    'File Name': s.file_name || '',
    'Submission Date': s.submission_date ? formatDateTime(s.submission_date) : '',
    'Status': s.status,
    'Mark': s.mark !== null && s.mark !== undefined ? s.mark : '',
    'Teacher Feedback': s.teacher_feedback || '',
    'Submission ID': s.submission_id || ''
  }));

  let filterLabel = 'Filtered';
  if (grade) filterLabel += '_Grade' + grade;
  if (section) filterLabel += '_Sec' + section;
  if (status) filterLabel += '_' + status.replace(/ /g, '');

  downloadExcel(data, 'English_Task_' + filterLabel);
  showToast('Filtered Excel file downloaded!', 'success');
}

// ---------- Export Student List ----------
function exportStudentList() {
  if (allStudents.length === 0) {
    showToast('No students to export.', 'warning');
    return;
  }

  const data = allStudents.map(s => ({
    'Username': s.username,
    'Password': s.password,
    'Student Name': s.student_name,
    'Grade': s.grade,
    'Section': s.section
  }));

  downloadExcel(data, 'English_Task_Student_List');
  showToast('Student list downloaded!', 'success');
}

// ---------- Download Excel Helper ----------
function downloadExcel(data, filename) {
  const ws = XLSX.utils.json_to_sheet(data);

  // Auto-size columns
  const colWidths = Object.keys(data[0] || {}).map(key => ({
    wch: Math.max(key.length, ...data.map(row => String(row[key] || '').length)) + 2
  }));
  ws['!cols'] = colWidths;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Results');

  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filename}_${dateStr}.xlsx`);
}
