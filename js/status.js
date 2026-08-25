// ============================================
// ENGLISH TASK - Status Check Page Logic
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadSupabase();
    getSupabase();

    // Check if student is logged in
    if (sessionStorage.getItem('student_logged_in') === 'true') {
      // Show student info bar
      const bar = document.getElementById('studentBar');
      bar.style.display = 'block';
      document.getElementById('studentBarName').textContent = sessionStorage.getItem('student_name');
      document.getElementById('studentBarGrade').textContent = 'Grade ' + sessionStorage.getItem('student_grade');
      document.getElementById('studentBarSection').textContent = 'Section ' + sessionStorage.getItem('student_section');

      // Load all submissions for this student
      await loadMySubmissions();
    }
  } catch (e) {
    console.error('Init error:', e);
  }
});

// ---------- Load My Submissions ----------
async function loadMySubmissions() {
  const username = sessionStorage.getItem('student_username');
  if (!username) return;

  try {
    const db = getSupabase();
    if (!db) return;

    const { data, error } = await db
      .from(TABLE_NAME)
      .select('*')
      .eq('student_username', username)
      .neq('status', 'Settings')
      .order('submission_date', { ascending: false });

    if (error) {
      console.error('Load submissions error:', error);
      return;
    }

    const section = document.getElementById('mySubmissionsSection');
    const list = document.getElementById('mySubmissionsList');

    if (!data || data.length === 0) {
      list.innerHTML = `
        <div class="empty-state" style="padding: 2rem 1rem;">
          <div class="empty-icon">📭</div>
          <h3>No submissions yet</h3>
          <p>You haven't submitted any work yet.</p>
          <a href="submit.html" class="btn btn-success" style="margin-top: 0.5rem;">📤 Submit Your First Task</a>
        </div>
      `;
      section.style.display = 'block';
      return;
    }

    list.innerHTML = data.map(s => `
      <div class="submission-mobile-card" style="cursor: pointer;" onclick="showSubmissionDetail('${s.submission_id}')">
        <div class="card-top">
          <div class="student-info">
            <h4>${getFileIcon(s.file_name)} ${escapeHtml(s.file_name || 'No file')}</h4>
            <p>Submitted: ${formatDateShort(s.submission_date)}</p>
          </div>
          ${getStatusBadge(s.status)}
        </div>
        <div class="card-details">
          <div class="detail-item">
            <div class="label">Submission ID</div>
            <div class="value" style="font-family: monospace; letter-spacing: 1px;">${escapeHtml(s.submission_id)}</div>
          </div>
          <div class="detail-item">
            <div class="label">Mark</div>
            <div class="value">${s.mark !== null && s.mark !== undefined ? s.mark + '/100' : '-'}</div>
          </div>
        </div>
        ${s.teacher_feedback ? `
          <div style="background: rgba(16,185,129,0.08); padding: 0.75rem; border-radius: var(--radius); margin-top: 0.5rem;">
            <p style="margin: 0; font-size: 0.8rem; color: var(--text-lighter); font-weight: 600;">Teacher Feedback:</p>
            <p style="margin: 0.25rem 0 0; font-size: 0.9rem; color: var(--text);">${escapeHtml(s.teacher_feedback)}</p>
          </div>
        ` : ''}
        ${s.status === 'Needs Resubmission' ? `
          <div class="alert alert-warning" style="margin-top: 0.75rem; margin-bottom: 0;">
            <span class="alert-icon">🔄</span>
            <div>Your teacher requested a resubmission. <a href="submit.html" style="color: inherit; font-weight: 700;">Submit Again →</a></div>
          </div>
        ` : ''}
      </div>
    `).join('');

    section.style.display = 'block';

  } catch (e) {
    console.error('Load my submissions error:', e);
  }
}

// ---------- Show Submission Detail (auto-fill the check form) ----------
function showSubmissionDetail(submissionId) {
  document.getElementById('checkId').value = submissionId;
  checkSubmission();
}

// ---------- Check Submission ----------
async function checkSubmission() {
  const submissionId = document.getElementById('checkId').value.trim().toUpperCase();
  const alertDiv = document.getElementById('statusAlert');
  const resultDiv = document.getElementById('statusResult');

  if (!submissionId) {
    showAlert(alertDiv, 'Please enter your Submission ID.', 'danger');
    return;
  }

  clearAlert(alertDiv);
  resultDiv.style.display = 'none';

  const btn = document.getElementById('checkBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner spinner-dark"></span> Checking...';

  try {
    const db = getSupabase();
    if (!db) {
      throw new Error('Database connection not available. Please check your internet connection.');
    }

    // If logged in, match by username + submission_id
    // If not logged in, match by name + grade + section + submission_id
    let query = db
      .from(TABLE_NAME)
      .select('*')
      .eq('submission_id', submissionId)
      .neq('status', 'Settings');

    if (sessionStorage.getItem('student_logged_in') === 'true') {
      // Logged in: match by username
      query = query.eq('student_username', sessionStorage.getItem('student_username'));
    } else {
      // Not logged in: match by name + grade + section
      const name = document.getElementById('checkName') ? document.getElementById('checkName').value.trim() : '';
      const grade = document.getElementById('checkGrade') ? document.getElementById('checkGrade').value : '';
      const section = document.getElementById('checkSection') ? document.getElementById('checkSection').value : '';

      if (!name || !grade || !section) {
        showAlert(alertDiv, 'Please log in to check your submission status.', 'danger');
        btn.disabled = false;
        btn.innerHTML = '🔍 Check Status';
        return;
      }

      query = query.eq('student_name', name).eq('grade', grade).eq('section', section);
    }

    const { data, error } = await query.single();

    if (error || !data) {
      showAlert(alertDiv, 'No submission found with that ID. Please check and try again.', 'danger');
      return;
    }

    // Display results
    document.getElementById('resultName').textContent = data.student_name;
    document.getElementById('resultGrade').textContent = 'Grade ' + data.grade;
    document.getElementById('resultSection').textContent = 'Section ' + data.section;
    document.getElementById('resultFile').textContent = data.file_name || '-';
    document.getElementById('resultDate').textContent = formatDateTime(data.submission_date);
    document.getElementById('resultStatus').innerHTML = getStatusBadge(data.status);

    // Show feedback section if reviewed
    const feedbackSection = document.getElementById('feedbackSection');
    const markDisplay = document.getElementById('markDisplay');
    const commentDisplay = document.getElementById('commentDisplay');
    const resubmitSection = document.getElementById('resubmitSection');

    feedbackSection.style.display = 'none';
    markDisplay.style.display = 'none';
    commentDisplay.style.display = 'none';
    resubmitSection.style.display = 'none';

    if (data.status === 'Reviewed') {
      feedbackSection.style.display = 'block';

      if (data.mark !== null && data.mark !== undefined) {
        markDisplay.style.display = 'block';
        document.getElementById('resultMark').textContent = data.mark + ' / 100';
      }

      if (data.teacher_feedback) {
        commentDisplay.style.display = 'block';
        document.getElementById('resultFeedback').textContent = data.teacher_feedback;
      }
    }

    if (data.status === 'Needs Resubmission') {
      resubmitSection.style.display = 'block';
      if (data.teacher_feedback) {
        document.getElementById('resubmitReason').textContent = 'Reason: ' + data.teacher_feedback;
      }
    }

    resultDiv.style.display = 'block';
    clearAlert(alertDiv);
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (error) {
    console.error('Status check error:', error);
    showAlert(alertDiv, error.message || 'Something went wrong. Please try again.', 'danger');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '🔍 Check Status';
  }
}

// ---------- Student Logout ----------
function studentLogout() {
  sessionStorage.removeItem('student_logged_in');
  sessionStorage.removeItem('student_username');
  sessionStorage.removeItem('student_name');
  sessionStorage.removeItem('student_grade');
  sessionStorage.removeItem('student_section');
  window.location.href = 'student-login.html';
}

function showAlert(container, message, type) {
  if (!container) return;
  const icons = { success: '✅', danger: '❌', warning: '⚠️', info: 'ℹ️' };
  container.innerHTML = `<div class="alert alert-${type}"><span class="alert-icon">${icons[type] || 'ℹ️'}</span><div>${message}</div></div>`;
}

function clearAlert(container) {
  if (container) container.innerHTML = '';
}
