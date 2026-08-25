-- ============================================
-- ENGLISH TASK - Students Table Setup
-- ============================================
-- Run this SQL in Supabase SQL Editor
-- to add the students login table
-- ============================================

-- Create students table
CREATE TABLE IF NOT EXISTS students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  student_name TEXT NOT NULL,
  grade TEXT NOT NULL,
  section TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on username for fast login
CREATE INDEX IF NOT EXISTS idx_students_username ON students(username);

-- Enable RLS
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read students (needed for login verification)
CREATE POLICY "Allow public read students" ON students
  FOR SELECT USING (true);

-- Allow anyone to insert students (teacher uploading via Excel)
CREATE POLICY "Allow public insert students" ON students
  FOR INSERT WITH CHECK (true);

-- Allow anyone to update students
CREATE POLICY "Allow public update students" ON students
  FOR UPDATE USING (true) WITH CHECK (true);

-- Allow anyone to delete students
CREATE POLICY "Allow public delete students" ON students
  FOR DELETE USING (true);

-- Add student_username column to submissions table to link submissions to students
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS student_username TEXT;
CREATE INDEX IF NOT EXISTS idx_submissions_student_username ON submissions(student_username);
