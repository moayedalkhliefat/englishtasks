// ============================================
// ENGLISH TASK - Common Utilities
// ============================================

// ---------- Supabase Client ----------
let supabaseClient = null;

function getSupabase() {
  if (!supabaseClient) {
    if (typeof supabase === 'undefined') {
      console.error('Supabase JS library not loaded. Make sure to include the Supabase CDN script.');
      return null;
    }
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

// Load Supabase JS dynamically if not already loaded
function loadSupabase() {
  return new Promise((resolve, reject) => {
    if (typeof supabase !== 'undefined') {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Supabase JS'));
    document.head.appendChild(script);
  });
}

// ---------- Mobile Menu ----------
function toggleMenu() {
  const nav = document.getElementById('navLinks');
  if (nav) nav.classList.toggle('show');
}

// Close menu when clicking outside
document.addEventListener('click', (e) => {
  const nav = document.getElementById('navLinks');
  const toggle = document.querySelector('.menu-toggle');
  if (nav && toggle && !nav.contains(e.target) && !toggle.contains(e.target)) {
    nav.classList.remove('show');
  }
});

// ---------- Toast Notifications ----------
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-message">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentElement) {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }
  }, duration);
}

// ---------- Modal Helpers ----------
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('show');
    document.body.style.overflow = '';
  }
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay') && e.target.classList.contains('show')) {
    e.target.classList.remove('show');
    document.body.style.overflow = '';
  }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.show').forEach(m => {
      m.classList.remove('show');
    });
    document.body.style.overflow = '';
  }
});

// ---------- Date Formatting ----------
function formatDateTime(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;

  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  };
  return date.toLocaleDateString('en-US', options);
}

function formatDateShort(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;

  const options = {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  };
  return date.toLocaleDateString('en-US', options);
}

// ---------- File Size Formatting ----------
function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// ---------- Generate Submission ID ----------
function generateSubmissionId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = 'ET-';
  for (let i = 0; i < 6; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

// ---------- Status Badge HTML ----------
function getStatusBadge(status) {
  const classes = {
    'Submitted': 'status-submitted',
    'Under Review': 'status-reviewing',
    'Reviewed': 'status-reviewed',
    'Needs Resubmission': 'status-resubmit'
  };
  const icons = {
    'Submitted': '📥',
    'Under Review': '🔍',
    'Reviewed': '✅',
    'Needs Resubmission': '🔄'
  };
  return `<span class="status-badge ${classes[status] || 'status-submitted'}">${icons[status] || '📋'} ${status || 'Unknown'}</span>`;
}

// ---------- Deadline Functions ----------
async function getDeadline() {
  try {
    const db = getSupabase();
    if (!db) return null;

    const { data, error } = await db
      .from(TABLE_NAME)
      .select('deadline')
      .limit(1)
      .single();

    if (data && data.deadline) {
      return data.deadline;
    }

    // Try to get from settings table or return null
    return null;
  } catch (e) {
    return null;
  }
}

async function setDeadline(deadlineISO) {
  try {
    const db = getSupabase();
    if (!db) return false;

    // Update all existing rows' deadline field
    const { error } = await db
      .from(TABLE_NAME)
      .update({ deadline: deadlineISO })
      .neq('id', '00000000-0000-0000-0000-000000000000');

    // Also try to store in a settings row
    // We'll use a special row with id = '00000000-0000-0000-0000-000000000000' for settings
    const { data: existing } = await db
      .from(TABLE_NAME)
      .select('id')
      .eq('id', '00000000-0000-0000-0000-000000000000')
      .single();

    if (existing) {
      await db
        .from(TABLE_NAME)
        .update({ deadline: deadlineISO })
        .eq('id', '00000000-0000-0000-0000-000000000000');
    } else {
      // Insert a settings row
      await db
        .from(TABLE_NAME)
        .insert({
          id: '00000000-0000-0000-0000-000000000000',
          student_name: '__SETTINGS__',
          grade: '0',
          section: 'A',
          deadline: deadlineISO,
          status: 'Settings'
        });
    }

    return true;
  } catch (e) {
    console.error('Error setting deadline:', e);
    return false;
  }
}

// ---------- Check if deadline has passed ----------
async function isDeadlinePassed() {
  const deadline = await getDeadline();
  if (!deadline) return false;
  return new Date() > new Date(deadline);
}

// ---------- Get file type icon ----------
function getFileIcon(fileName) {
  if (!fileName) return '📄';
  const ext = fileName.split('.').pop().toLowerCase();
  const icons = {
    pdf: '📕',
    doc: '📘', docx: '📘',
    ppt: '📙', pptx: '📙',
    xls: '📗', xlsx: '📗',
    jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', bmp: '🖼️', webp: '🖼️',
    txt: '📝', rtf: '📝',
    zip: '📦', rar: '📦',
    csv: '📊'
  };
  return icons[ext] || '📄';
}

// ---------- Check if file is previewable ----------
function isPreviewable(fileName) {
  if (!fileName) return false;
  const ext = fileName.split('.').pop().toLowerCase();
  return ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'txt', 'csv'].includes(ext);
}

// ---------- Escape HTML ----------
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ---------- Loading Overlay ----------
function showLoading(message = 'Loading...') {
  let overlay = document.getElementById('loadingOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'loadingOverlay';
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
      <div class="loading-content">
        <div class="loading-spinner"></div>
        <p style="font-weight: 600; color: var(--text);">${message}</p>
      </div>
    `;
    document.body.appendChild(overlay);
  }
  overlay.style.display = 'flex';
}

function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) overlay.style.display = 'none';
}

// ---------- Teacher Profile ----------
function getTeacherName() {
  return localStorage.getItem('teacher_name') || 'Mr. Moayed Alkhliefat';
}

function setTeacherName(name) {
  localStorage.setItem('teacher_name', name);
}

// ---------- Initialize Supabase on page load ----------
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadSupabase();
    getSupabase();
  } catch (e) {
    console.warn('Supabase initialization deferred or failed:', e.message);
  }
});
