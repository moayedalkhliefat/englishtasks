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
const SUPABASE_ANON_KEY = 'sb_publishable_jdIrbdoqoi-jrULiU3OokA_u2IB71_H';

// Teacher dashboard password (change this to a strong password)
const TEACHER_PASSWORD = 'EEee11@@';

// Supabase table name
const TABLE_NAME = 'submissions';

// Supabase storage bucket name
const STORAGE_BUCKET = 'student-files';

// Maximum file size in bytes (50MB)
const MAX_FILE_SIZE = 50 * 1024 * 1024;
