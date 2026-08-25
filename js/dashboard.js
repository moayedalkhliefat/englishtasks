// ============================================
// ENGLISH TASK - Teacher Dashboard Logic
// ============================================

let allSubmissions = [];
let currentReviewId = null;
let currentDeleteId = null;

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
