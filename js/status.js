// ============================================
// ENGLISH TASK - Status Check Page Logic
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadSupabase();
    getSupabase();
  } catch (e) {
    console.error('Init error:', e);
  }
});

async function checkSubmission() {
  const name = document.getElementById('checkName').value.trim();
  const grade = document.getElementById('checkGrade').value;
  const section = document.getElementById('checkSection').value;
  const submissionId = document.getElementById('checkId').value.trim().toUpperCase();
  const alertDiv = document.getElementById('statusAlert');
  const resultDiv = document.getElementById('statusResult');

  // Validate
  if (!name) {
    showAlert(alertDiv, 'Please enter your name.', 'danger');
    return;
  }
  if (!grade) {
    showAlert(alertDiv, 'Please select your grade.', 'danger');
    return;
  }
  if (!section) {
    showAlert(alertDiv, 'Please select your section.', 'danger');
    return;
  }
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

    // Query for the submission
    // Match by submission_id, student_name, grade, and section for security
    const { data, error } = await db
      .from(TABLE_NAME)
      .select('*')
      .eq('submission_id', submissionId)
      .eq('student_name', name)
      .eq('grade', grade)
      .eq('section', section)
      .neq('status', 'Settings')
      .single();

    if (error || !data) {
      showAlert(alertDiv, 'No submission found with the provided details. Please check your information and Submission ID.', 'danger');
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

    // Scroll to result
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (error) {
    console.error('Status check error:', error);
    showAlert(alertDiv, error.message || 'Something went wrong. Please try again.', 'danger');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '🔍 Check Status';
  }
}

function showAlert(container, message, type) {
  if (!container) return;
  const icons = { success: '✅', danger: '❌', warning: '⚠️', info: 'ℹ️' };
  container.innerHTML = `<div class="alert alert-${type}"><span class="alert-icon">${icons[type] || 'ℹ️'}</span><div>${message}</div></div>`;
}

function clearAlert(container) {
  if (container) container.innerHTML = '';
}
