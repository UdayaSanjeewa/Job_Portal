/*
  # Add Admin and Subscription Features

  1. New Tables
    - `subscription_plans`
      - `id` (uuid, primary key)
      - `name` (text) - e.g., "Basic", "Pro", "Enterprise"
      - `description` (text)
      - `price` (integer) - in cents
      - `duration_days` (integer)
      - `job_posts_limit` (integer) - -1 for unlimited
      - `featured_jobs_limit` (integer)
      - `is_active` (boolean)
      - `created_at` (timestamptz)
    
    - `user_subscriptions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `plan_id` (uuid, references subscription_plans)
      - `status` (text: 'active', 'expired', 'cancelled')
      - `jobs_posted` (integer) - counter
      - `started_at` (timestamptz)
      - `expires_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Schema Changes
    - Add `status` to profiles (active, suspended, banned)
    - Add `is_featured` to jobs
    - Add `verification_status` to companies (pending, approved, rejected)
    - Add `verification_documents` to companies

  3. Security
    - Only admins can manage subscription plans
    - Only admins can manage user status
    - Only admins can feature jobs
    - Recruiters can view their subscription status
*/

-- Add status to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'status'
  ) THEN
    ALTER TABLE profiles ADD COLUMN status text DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned'));
  END IF;
END $$;

-- Add is_featured to jobs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'jobs' AND column_name = 'is_featured'
  ) THEN
    ALTER TABLE jobs ADD COLUMN is_featured boolean DEFAULT false;
  END IF;
END $$;

-- Add verification fields to companies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'verification_status'
  ) THEN
    ALTER TABLE companies ADD COLUMN verification_status text DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected'));
    ALTER TABLE companies ADD COLUMN verification_documents text;
    ALTER TABLE companies ADD COLUMN verification_notes text;
  END IF;
END $$;

-- Create subscription_plans table
CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  price integer NOT NULL DEFAULT 0,
  duration_days integer NOT NULL DEFAULT 30,
  job_posts_limit integer NOT NULL DEFAULT 5,
  featured_jobs_limit integer NOT NULL DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active subscription plans"
  ON subscription_plans FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Only admins can manage subscription plans"
  ON subscription_plans FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create user_subscriptions table
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES subscription_plans(id) ON DELETE SET NULL,
  status text DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  jobs_posted integer DEFAULT 0,
  started_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can manage subscriptions"
  ON user_subscriptions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Insert default subscription plans
INSERT INTO subscription_plans (name, description, price, duration_days, job_posts_limit, featured_jobs_limit, is_active)
VALUES 
  ('Free Trial', 'Perfect for trying out our platform', 0, 30, 2, 0, true),
  ('Basic', 'Great for small businesses', 2900, 30, 5, 1, true),
  ('Professional', 'Most popular for growing companies', 7900, 30, 20, 3, true),
  ('Enterprise', 'Unlimited posting for large organizations', 19900, 30, -1, 10, true)
ON CONFLICT DO NOTHING;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON user_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_jobs_featured ON jobs(is_featured);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);
CREATE INDEX IF NOT EXISTS idx_companies_verification ON companies(verification_status);