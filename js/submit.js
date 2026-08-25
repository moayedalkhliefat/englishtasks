// ============================================
// ENGLISH TASK - Submission Page Logic
// ============================================

let selectedFile = null;
let currentStep = 1;
let deadlinePassed = false;

// ---------- Initialize ----------
document.addEventListener('DOMContentLoaded', async () => {
  // Check if student is logged in
  if (sessionStorage.getItem('student_logged_in') !== 'true') {
    window.location.href = 'student-login.html';
    return;
  }

  // Load student info from session
  const studentName = sessionStorage.getItem('student_name') || '';
  const studentGrade = sessionStorage.getItem('student_grade') || '';
  const studentSection = sessionStorage.getItem('student_section') || '';
  const studentUsername = sessionStorage.getItem('student_username') || '';

  // Fill in the form (readonly)
  document.getElementById('studentName').value = studentName;
  document.getElementById('studentGrade').value = 'Grade ' + studentGrade;
  document.getElementById('studentSection').value = 'Section ' + studentSection;

  // Fill in the top bar
  document.getElementById('studentBarName').textContent = studentName;
  document.getElementById('studentBarGrade').textContent = 'Grade ' + studentGrade;
  document.getElementById('studentBarSection').textContent = 'Section ' + studentSection;
  document.getElementById('studentBarUser').textContent = '@' + studentUsername;

  try {
    await loadSupabase();
    getSupabase();
    await checkDeadline();
  } catch (e) {
    console.error('Init error:', e);
  }

  // Setup file input
  const fileInput = document.getElementById('fileInput');
  if (fileInput) {
    fileInput.addEventListener('change', handleFileSelect);
  }

  // Setup drag and drop
  const dropZone = document.getElementById('dropZone');
  if (dropZone) {
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('dragover');
    });
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer.files.length > 0) {
        const fileInput = document.getElementById('fileInput');
        fileInput.files = e.dataTransfer.files;
        handleFileSelect({ target: fileInput });
      }
    });
  }
});

// ---------- Student Logout ----------
function studentLogout() {
  sessionStorage.removeItem('student_logged_in');
  sessionStorage.removeItem('student_username');
  sessionStorage.removeItem('student_name');
  sessionStorage.removeItem('student_grade');
  sessionStorage.removeItem('student_section');
  window.location.href = 'student-login.html';
}

// ---------- Check Deadline ----------
async function checkDeadline() {
  try {
    const deadline = await getDeadline();
    const banner = document.getElementById('deadlineBanner');
    const text = document.getElementById('deadlineText');
    const passedMsg = document.getElementById('deadlinePassedMsg');
    const form = document.getElementById('submissionForm');

    if (deadline) {
      const deadlineDate = new Date(deadline);
      const now = new Date();

      if (now > deadlineDate) {
        deadlinePassed = true;
        banner.style.display = 'none';
        passedMsg.style.display = 'block';
        form.style.display = 'none';
      } else {
        text.textContent = 'Submission Deadline: ' + formatDateTime(deadline);
        banner.style.display = 'flex';
      }
    }
  } catch (e) {
    console.log('Could not check deadline:', e);
  }
}

// ---------- Step Navigation ----------
function goToStep(step) {
  // Validate current step before proceeding
  if (step > currentStep) {
    if (!validateStep(currentStep)) return;
  }

  // If going to step 3 (review), populate review data
  if (step === 3) {
    populateReview();
  }

  // Hide all steps
  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById('step' + i);
    if (el) el.style.display = 'none';
  }

  // Show target step
  const target = document.getElementById('step' + step);
  if (target) target.style.display = 'block';

  // Update step indicators
  document.querySelectorAll('.step').forEach(s => {
    const stepNum = parseInt(s.dataset.step);
    s.classList.remove('active', 'completed');
    if (stepNum === step) {
      s.classList.add('active');
    } else if (stepNum < step) {
      s.classList.add('completed');
    }
  });

  currentStep = step;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- Validation ----------
function validateStep(step) {
  const alertDiv = document.getElementById('step' + step + 'Alert');

  if (step === 1) {
    // Student info is auto-filled, always valid
    clearAlert(alertDiv);
    return true;
  }

  if (step === 2) {
    if (!selectedFile) {
      showAlert(alertDiv, 'Please select a file to upload.', 'danger');
      return false;
    }
    clearAlert(alertDiv);
    return true;
  }

  return true;
}

function showAlert(container, message, type) {
  if (!container) return;
  const icons = { success: '✅', danger: '❌', warning: '⚠️', info: 'ℹ️' };
  container.innerHTML = `<div class="alert alert-${type}"><span class="alert-icon">${icons[type] || 'ℹ️'}</span><div>${message}</div></div>`;
}

function clearAlert(container) {
  if (container) container.innerHTML = '';
}

// ---------- File Handling ----------
function handleFileSelect(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (file.size > MAX_FILE_SIZE) {
    showToast(`File is too large. Maximum size is ${formatFileSize(MAX_FILE_SIZE)}.`, 'error');
    e.target.value = '';
    return;
  }

  selectedFile = file;

  document.getElementById('fileName').textContent = file.name;
  document.getElementById('fileSize').textContent = formatFileSize(file.size);
  document.getElementById('fileInfo').classList.add('show');

  const dropZone = document.getElementById('dropZone');
  dropZone.querySelector('h4').textContent = 'File selected!';
  dropZone.querySelector('p').textContent = 'Click to change file';

  showToast('File selected: ' + file.name, 'success');
}

function removeFile() {
  selectedFile = null;
  document.getElementById('fileInput').value = '';
  document.getElementById('fileInfo').classList.remove('show');

  const dropZone = document.getElementById('dropZone');
  dropZone.querySelector('h4').textContent = 'Drag & Drop your file here';
  dropZone.querySelector('p').textContent = 'or click to browse your files';
}

// ---------- Populate Review ----------
function populateReview() {
  document.getElementById('reviewName').textContent = document.getElementById('studentName').value;
  document.getElementById('reviewGrade').textContent = document.getElementById('studentGrade').value;
  document.getElementById('reviewSection').textContent = document.getElementById('studentSection').value;
  document.getElementById('reviewFile').textContent = selectedFile ? selectedFile.name : '-';
  document.getElementById('reviewFileSize').textContent = selectedFile ? formatFileSize(selectedFile.size) : '-';
}

// ---------- Submit Task ----------
async function submitTask() {
  if (deadlinePassed) {
    showToast('The submission deadline has passed.', 'error');
    return;
  }

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Submitting...';

  try {
    const db = getSupabase();
    if (!db) {
      throw new Error('Database connection not available. Please check your internet connection.');
    }

    const studentName = sessionStorage.getItem('student_name');
    const grade = sessionStorage.getItem('student_grade');
    const section = sessionStorage.getItem('student_section');
    const username = sessionStorage.getItem('student_username');
    const submissionId = generateSubmissionId();

    // Upload file to Supabase Storage
    const filePath = `${submissionId}/${Date.now()}_${selectedFile.name}`;

    document.getElementById('progressContainer').classList.add('show');

    const { data: uploadData, error: uploadError } = await db.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, selectedFile, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      throw new Error('File upload failed: ' + uploadError.message);
    }

    document.getElementById('progressBar').style.width = '100%';
    document.getElementById('progressText').textContent = '100%';

    // Get public URL
    const { data: urlData } = db.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    const fileUrl = urlData ? urlData.publicUrl : '';

    // Get current deadline
    const deadline = await getDeadline();

    // Insert submission record
    const { data: insertData, error: insertError } = await db
      .from(TABLE_NAME)
      .insert({
        submission_id: submissionId,
        student_name: studentName,
        student_username: username,
        grade: grade,
        section: section,
        file_name: selectedFile.name,
        file_url: fileUrl,
        file_path: filePath,
        file_size: selectedFile.size,
        submission_date: new Date().toISOString(),
        status: 'Submitted',
        mark: null,
        teacher_feedback: null,
        deadline: deadline
      })
      .select()
      .single();

    if (insertError) {
      throw new Error('Failed to save submission: ' + insertError.message);
    }

    // Show success
    document.getElementById('submissionForm').style.display = 'none';
    document.getElementById('step4').style.display = 'block';

    document.getElementById('successName').textContent = studentName;
    document.getElementById('successGrade').textContent = 'Grade ' + grade;
    document.getElementById('successSection').textContent = 'Section ' + section;
    document.getElementById('successDate').textContent = formatDateTime(new Date().toISOString());
    document.getElementById('successId').textContent = submissionId;

    document.querySelectorAll('.step').forEach(s => s.classList.add('completed'));

    showToast('Your English Task has been submitted successfully!', 'success');

  } catch (error) {
    console.error('Submission error:', error);
    showToast(error.message || 'Something went wrong. Please try again.', 'error');
    document.getElementById('progressContainer').classList.remove('show');
    document.getElementById('progressBar').style.width = '0%';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '📤 Submit Task';
  }
}
