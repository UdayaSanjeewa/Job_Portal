/*
  # Allow Public Access to Jobs and Companies

  1. Changes
    - Drop existing SELECT policies for jobs and companies that only allow authenticated users
    - Create new SELECT policies that allow both authenticated and anonymous users
    - This enables the landing page to display jobs without requiring login

  2. Security
    - Only SELECT (read) access is granted to anonymous users
    - INSERT, UPDATE, DELETE operations still require authentication
    - Only active jobs are visible to the public
*/

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Anyone can view active jobs" ON jobs;
DROP POLICY IF EXISTS "Anyone can view companies" ON companies;

-- Allow public (anonymous) users to view active jobs
CREATE POLICY "Public can view active jobs"
  ON jobs FOR SELECT
  TO anon, authenticated
  USING (status = 'active');

-- Allow authenticated users to view their own draft/closed jobs
CREATE POLICY "Authenticated can view own jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (posted_by = auth.uid());

-- Allow public (anonymous) users to view all companies
CREATE POLICY "Public can view companies"
  ON companies FOR SELECT
  TO anon, authenticated
  USING (true);
