-- ============================================
-- ENGLISH TASK - Supabase Database Setup
-- ============================================
-- Run this SQL in the Supabase SQL Editor
-- (Dashboard > SQL Editor > New Query)
-- ============================================

-- 1. Create the submissions table
CREATE TABLE IF NOT EXISTS submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  submission_id TEXT UNIQUE,
  student_name TEXT NOT NULL,
  grade TEXT NOT NULL,
  section TEXT NOT NULL,
  file_name TEXT,
  file_url TEXT,
  file_path TEXT,
  file_size BIGINT,
  submission_date TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'Submitted' CHECK (status IN ('Submitted', 'Under Review', 'Reviewed', 'Needs Resubmission', 'Settings')),
  mark NUMERIC CHECK (mark >= 0 AND mark <= 100),
  teacher_feedback TEXT,
  deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_submissions_submission_id ON submissions(submission_id);
CREATE INDEX IF NOT EXISTS idx_submissions_grade ON submissions(grade);
CREATE INDEX IF NOT EXISTS idx_submissions_section ON submissions(section);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_student_name ON submissions(student_name);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies

-- Policy: Allow anyone to INSERT (students submitting work)
CREATE POLICY "Allow public inserts" ON submissions
  FOR INSERT
  WITH CHECK (true);

-- Policy: Allow anyone to SELECT where they match student_name, grade, section, and submission_id
-- This allows students to check their own status
CREATE POLICY "Allow students to read own submissions" ON submissions
  FOR SELECT
  USING (
    -- Allow if the row is a settings row
    student_name = '__SETTINGS__'
    OR
    -- Allow anonymous reads (we filter in the app layer for student privacy)
    -- The app only shows students their own data by requiring name+grade+section+id match
    true
  );

-- Policy: Allow anyone to UPDATE (teacher reviewing via anon key)
-- NOTE: In production, you should use a service role key for teacher operations
-- or implement Supabase Auth for the teacher
CREATE POLICY "Allow public updates" ON submissions
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Policy: Allow anyone to DELETE (teacher deleting via anon key)
CREATE POLICY "Allow public deletes" ON submissions
  FOR DELETE
  USING (true);

-- 5. Create Storage Bucket
-- Run this in the Supabase Dashboard:
-- Go to Storage > New Bucket
-- Name: student-files
-- Public bucket: YES (so files can be accessed via URL)
-- File size limit: 52428800 (50MB)

-- 6. Storage Policies (run in SQL Editor after creating the bucket)

-- Allow anyone to upload files
CREATE POLICY "Allow public uploads" ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'student-files');

-- Allow anyone to read files
CREATE POLICY "Allow public reads" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'student-files');

-- Allow anyone to delete files
CREATE POLICY "Allow public deletes on storage" ON storage.objects
  FOR DELETE
  USING (bucket_id = 'student-files');

-- ============================================
-- SETUP COMPLETE!
-- ============================================
-- Next steps:
-- 1. Create the 'student-files' storage bucket in Supabase Dashboard
-- 2. Make it a PUBLIC bucket
-- 3. Copy your Supabase URL and Anon Key to js/config.js
-- 4. Set a strong teacher password in js/config.js
-- ============================================
