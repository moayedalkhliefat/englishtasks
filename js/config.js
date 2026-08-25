// ============================================
// ENGLISH TASK - Configuration
// ============================================
// IMPORTANT: Replace these values with your actual Supabase credentials.
// The SUPABASE_ANON_KEY is safe to use in frontend code when combined
// with proper Row Level Security (RLS) policies.
//
// NEVER put your SERVICE_ROLE_KEY here!
// ============================================

const SUPABASE_URL = 'https://qhqudpgmgyfclecxwagr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFocXVkcGdtZ3lmY2xlY3h3YWdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc2NTA2OTksImV4cCI6MjEwMzIyNjY5OX0.WqtXpzI0jTpf_-mrWjFoP89sJXhTTQoHBLGRI0Z5RBg';

// Teacher dashboard password (change this to a strong password)
const TEACHER_PASSWORD = 'EEee11@@';

// Supabase table name
const TABLE_NAME = 'submissions';

// Supabase storage bucket name
const STORAGE_BUCKET = 'student-files';

// Maximum file size in bytes (50MB)
const MAX_FILE_SIZE = 50 * 1024 * 1024;
