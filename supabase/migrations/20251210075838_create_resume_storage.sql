/*
  # Create Resume Storage Bucket

  1. Storage Setup
    - Create 'resumes' storage bucket for CV files
    - Set up proper storage policies for authenticated users
  
  2. Security Policies
    - Candidates can upload their own resumes
    - Candidates can view their own resumes
    - Candidates can delete their own resumes
    - Recruiters can view resumes of applicants
*/

-- Create the resumes bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', false)
ON CONFLICT (id) DO NOTHING;

-- Policy: Users can upload their own resumes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can upload own resumes'
  ) THEN
    CREATE POLICY "Users can upload own resumes"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'resumes' 
      AND auth.uid()::text = (storage.foldername(name))[1]
    );
  END IF;
END $$;

-- Policy: Users can view their own resumes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can view own resumes'
  ) THEN
    CREATE POLICY "Users can view own resumes"
    ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
      bucket_id = 'resumes'
      AND auth.uid()::text = (storage.foldername(name))[1]
    );
  END IF;
END $$;

-- Policy: Recruiters can view resumes of applicants
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Recruiters can view applicant resumes'
  ) THEN
    CREATE POLICY "Recruiters can view applicant resumes"
    ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
      bucket_id = 'resumes'
      AND EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'recruiter'
      )
    );
  END IF;
END $$;

-- Policy: Users can delete their own resumes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can delete own resumes'
  ) THEN
    CREATE POLICY "Users can delete own resumes"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
      bucket_id = 'resumes'
      AND auth.uid()::text = (storage.foldername(name))[1]
    );
  END IF;
END $$;

-- Policy: Users can update their own resumes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can update own resumes'
  ) THEN
    CREATE POLICY "Users can update own resumes"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
      bucket_id = 'resumes'
      AND auth.uid()::text = (storage.foldername(name))[1]
    )
    WITH CHECK (
      bucket_id = 'resumes'
      AND auth.uid()::text = (storage.foldername(name))[1]
    );
  END IF;
END $$;