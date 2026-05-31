/*
  # Create job_categories table

  Introduces a curated list of job categories managed exclusively by admins.
  Recruiters will select from this list when posting jobs.

  1. New Tables
    - `job_categories`
      - `id` (uuid, primary key)
      - `name` (text, unique) — category label shown to recruiters
      - `description` (text) — optional description for admin reference
      - `is_active` (boolean) — allows soft-disabling a category without deleting it
      - `created_at` (timestamptz)
      - `created_by` (uuid, references profiles) — the admin who created it

  2. Security
    - Enable RLS
    - Public (anon + authenticated) can SELECT active categories
    - Only admins can INSERT / UPDATE / DELETE

  3. Seed data
    - Populate common job categories so the system works immediately
*/

CREATE TABLE IF NOT EXISTS job_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL
);

ALTER TABLE job_categories ENABLE ROW LEVEL SECURITY;

-- Anyone can read active categories (needed for recruiter job form and public pages)
CREATE POLICY "Anyone can view active job categories"
  ON job_categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Only admins can insert
CREATE POLICY "Admins can insert job categories"
  ON job_categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Only admins can update
CREATE POLICY "Admins can update job categories"
  ON job_categories FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Only admins can delete
CREATE POLICY "Admins can delete job categories"
  ON job_categories FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Seed with common categories
INSERT INTO job_categories (name, description) VALUES
  ('Technology', 'Software development, IT, and tech roles'),
  ('Design', 'UI/UX, graphic design, and creative roles'),
  ('Marketing', 'Digital marketing, SEO, content, and brand roles'),
  ('Sales', 'Sales, business development, and account management'),
  ('Finance', 'Accounting, finance, and banking roles'),
  ('Human Resources', 'HR, recruitment, and people operations'),
  ('Operations', 'Operations, logistics, and supply chain'),
  ('Customer Support', 'Customer service and support roles'),
  ('Product', 'Product management and strategy'),
  ('Engineering', 'Civil, mechanical, and other engineering disciplines'),
  ('Healthcare', 'Medical, nursing, and health services'),
  ('Education', 'Teaching, training, and e-learning'),
  ('Legal', 'Legal, compliance, and paralegal roles'),
  ('Administration', 'Office administration and executive assistance'),
  ('Data & Analytics', 'Data science, analytics, and BI roles')
ON CONFLICT (name) DO NOTHING;
