/*
  # Job Portal Database Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, references auth.users)
      - `email` (text)
      - `full_name` (text)
      - `role` (text: 'candidate', 'recruiter', 'admin')
      - `avatar_url` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `companies`
      - `id` (uuid, primary key)
      - `name` (text)
      - `description` (text)
      - `logo_url` (text)
      - `website` (text)
      - `location` (text)
      - `size` (text)
      - `recruiter_id` (uuid, references profiles)
      - `created_at` (timestamptz)
    
    - `candidate_profiles`
      - `id` (uuid, references profiles)
      - `title` (text, e.g., "Senior Developer")
      - `bio` (text)
      - `skills` (text array)
      - `experience_years` (integer)
      - `location` (text)
      - `resume_url` (text)
      - `linkedin_url` (text)
      - `portfolio_url` (text)
      - `salary_expectation_min` (integer)
      - `salary_expectation_max` (integer)
      - `remote_preference` (text: 'remote', 'hybrid', 'onsite', 'any')
      - `updated_at` (timestamptz)
    
    - `jobs`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `description` (text)
      - `requirements` (text array)
      - `location` (text)
      - `work_type` (text: 'remote', 'hybrid', 'onsite')
      - `employment_type` (text: 'full-time', 'part-time', 'contract', 'internship')
      - `salary_min` (integer)
      - `salary_max` (integer)
      - `experience_level` (text: 'entry', 'mid', 'senior', 'lead')
      - `category` (text)
      - `skills_required` (text array)
      - `status` (text: 'active', 'closed', 'draft')
      - `posted_by` (uuid, references profiles)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `applications`
      - `id` (uuid, primary key)
      - `job_id` (uuid, references jobs)
      - `candidate_id` (uuid, references profiles)
      - `status` (text: 'applied', 'screening', 'interviewing', 'offered', 'hired', 'rejected')
      - `cover_letter` (text)
      - `resume_url` (text)
      - `match_score` (integer, 0-100)
      - `notes` (text, for recruiter notes)
      - `applied_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Profiles: Users can read all profiles but only update their own
    - Companies: Anyone can read, only recruiters can create/update their own
    - Candidate Profiles: Recruiters can read all, candidates can only manage their own
    - Jobs: Anyone can read active jobs, only recruiters can manage their company's jobs
    - Applications: Candidates can read their own, recruiters can read applications for their jobs
*/

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('candidate', 'recruiter', 'admin')),
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Companies table
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  logo_url text,
  website text,
  location text,
  size text,
  recruiter_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view companies"
  ON companies FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Recruiters can create companies"
  ON companies FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'recruiter'
    )
  );

CREATE POLICY "Recruiters can update own companies"
  ON companies FOR UPDATE
  TO authenticated
  USING (recruiter_id = auth.uid())
  WITH CHECK (recruiter_id = auth.uid());

-- Candidate profiles table
CREATE TABLE IF NOT EXISTS candidate_profiles (
  id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  title text,
  bio text,
  skills text[] DEFAULT '{}',
  experience_years integer DEFAULT 0,
  location text,
  resume_url text,
  linkedin_url text,
  portfolio_url text,
  salary_expectation_min integer,
  salary_expectation_max integer,
  remote_preference text DEFAULT 'any' CHECK (remote_preference IN ('remote', 'hybrid', 'onsite', 'any')),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE candidate_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Recruiters can view all candidate profiles"
  ON candidate_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('recruiter', 'admin')
    )
  );

CREATE POLICY "Candidates can view own profile"
  ON candidate_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Candidates can insert own profile"
  ON candidate_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Candidates can update own profile"
  ON candidate_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  requirements text[] DEFAULT '{}',
  location text,
  work_type text DEFAULT 'onsite' CHECK (work_type IN ('remote', 'hybrid', 'onsite')),
  employment_type text DEFAULT 'full-time' CHECK (employment_type IN ('full-time', 'part-time', 'contract', 'internship')),
  salary_min integer,
  salary_max integer,
  experience_level text CHECK (experience_level IN ('entry', 'mid', 'senior', 'lead')),
  category text,
  skills_required text[] DEFAULT '{}',
  status text DEFAULT 'active' CHECK (status IN ('active', 'closed', 'draft')),
  posted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (status = 'active' OR posted_by = auth.uid());

CREATE POLICY "Recruiters can create jobs"
  ON jobs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'recruiter'
    )
  );

CREATE POLICY "Recruiters can update own jobs"
  ON jobs FOR UPDATE
  TO authenticated
  USING (posted_by = auth.uid())
  WITH CHECK (posted_by = auth.uid());

CREATE POLICY "Recruiters can delete own jobs"
  ON jobs FOR DELETE
  TO authenticated
  USING (posted_by = auth.uid());

-- Applications table
CREATE TABLE IF NOT EXISTS applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES jobs(id) ON DELETE CASCADE,
  candidate_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  status text DEFAULT 'applied' CHECK (status IN ('applied', 'screening', 'interviewing', 'offered', 'hired', 'rejected')),
  cover_letter text,
  resume_url text,
  match_score integer DEFAULT 0 CHECK (match_score >= 0 AND match_score <= 100),
  notes text,
  applied_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(job_id, candidate_id)
);

ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidates can view own applications"
  ON applications FOR SELECT
  TO authenticated
  USING (candidate_id = auth.uid());

CREATE POLICY "Recruiters can view applications for their jobs"
  ON applications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.posted_by = auth.uid()
    )
  );

CREATE POLICY "Candidates can create applications"
  ON applications FOR INSERT
  TO authenticated
  WITH CHECK (candidate_id = auth.uid());

CREATE POLICY "Candidates can update own applications"
  ON applications FOR UPDATE
  TO authenticated
  USING (candidate_id = auth.uid())
  WITH CHECK (candidate_id = auth.uid());

CREATE POLICY "Recruiters can update applications for their jobs"
  ON applications FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.posted_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.posted_by = auth.uid()
    )
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_companies_recruiter ON companies(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_applications_candidate ON applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);