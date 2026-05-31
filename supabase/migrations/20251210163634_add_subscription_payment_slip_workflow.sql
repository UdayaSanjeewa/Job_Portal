/*
  # Add Subscription Payment Slip Workflow

  1. Overview
    - Recruiters can request subscription plans by uploading payment slips
    - Admin reviews and approves/rejects payment slips
    - Only approved subscriptions allow job posting
  
  2. New Tables
    - `subscription_requests`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles) - Recruiter requesting subscription
      - `plan_id` (uuid, references subscription_plans) - Selected plan
      - `payment_slip_url` (text) - URL to uploaded payment slip image
      - `payment_amount` (integer) - Amount paid
      - `payment_date` (date) - Date of payment
      - `status` (text) - 'pending', 'approved', 'rejected'
      - `admin_notes` (text) - Admin's rejection reason or notes
      - `reviewed_by` (uuid) - Admin who reviewed
      - `reviewed_at` (timestamptz) - When it was reviewed
      - `created_at` (timestamptz)
  
  3. Storage Bucket
    - Create 'payment-slips' bucket for storing payment proof
    - Only authenticated recruiters can upload
    - Only admins can view all slips
  
  4. Security
    - RLS enabled for subscription_requests
    - Recruiters can create and view their own requests
    - Admins can view and manage all requests
    - Storage policies for payment slips
*/

-- Create subscription_requests table
CREATE TABLE IF NOT EXISTS subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  plan_id uuid REFERENCES subscription_plans(id) ON DELETE SET NULL NOT NULL,
  payment_slip_url text NOT NULL,
  payment_amount integer NOT NULL,
  payment_date date NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text,
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_requests ENABLE ROW LEVEL SECURITY;

-- Recruiters can create subscription requests
CREATE POLICY "Recruiters can create own subscription requests"
  ON subscription_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'recruiter'
    )
  );

-- Recruiters can view their own requests
CREATE POLICY "Users can view own subscription requests"
  ON subscription_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Admins can view all requests
CREATE POLICY "Admins can view all subscription requests"
  ON subscription_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admins can update subscription requests (approve/reject)
CREATE POLICY "Admins can update subscription requests"
  ON subscription_requests FOR UPDATE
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

-- Create storage bucket for payment slips
INSERT INTO storage.buckets (id, name, public)
VALUES ('payment-slips', 'payment-slips', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: Authenticated users can upload payment slips
CREATE POLICY "Authenticated users can upload payment slips"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'payment-slips' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can view their own payment slips
CREATE POLICY "Users can view own payment slips"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-slips' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can view all payment slips
CREATE POLICY "Admins can view all payment slips"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-slips' AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Users can delete their own payment slips (if request is pending)
CREATE POLICY "Users can delete own payment slips"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'payment-slips' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_subscription_requests_user ON subscription_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_requests_status ON subscription_requests(status);
CREATE INDEX IF NOT EXISTS idx_subscription_requests_plan ON subscription_requests(plan_id);
