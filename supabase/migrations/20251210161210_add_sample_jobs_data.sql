/*
  # Add Sample Jobs for Landing Page

  1. Purpose
    - Creates sample companies and jobs to display on the landing page
    - Provides realistic data for testing and demonstration
  
  2. New Data
    - Sample companies with logos
    - Sample job postings with various positions and details
*/

DO $$
DECLARE
  v_recruiter_id uuid;
BEGIN
  -- Check if we have any recruiters, if not create one
  SELECT id INTO v_recruiter_id FROM profiles WHERE role = 'recruiter' LIMIT 1;
  
  IF v_recruiter_id IS NULL THEN
    -- Create a sample recruiter
    v_recruiter_id := gen_random_uuid();
    
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, is_sso_user
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_recruiter_id,
      'authenticated',
      'authenticated',
      'recruiter@sample.com',
      crypt('Sample123!', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Sample Recruiter"}',
      now(),
      now(),
      FALSE
    );
    
    INSERT INTO auth.identities (
      id, provider_id, user_id, identity_data, provider,
      created_at, updated_at
    ) VALUES (
      v_recruiter_id,
      v_recruiter_id::text,
      v_recruiter_id,
      json_build_object('sub', v_recruiter_id::text, 'email', 'recruiter@sample.com'),
      'email',
      now(),
      now()
    );
    
    INSERT INTO profiles (id, email, full_name, role, status, created_at, updated_at)
    VALUES (v_recruiter_id, 'recruiter@sample.com', 'Sample Recruiter', 'recruiter', 'active', now(), now());
  END IF;

  -- Insert sample companies
  INSERT INTO companies (id, name, description, location, size, recruiter_id, created_at)
  VALUES
    (gen_random_uuid(), 'BIET Campus', 'Leading educational institution', 'Colombo', '500-1000', v_recruiter_id, now() - interval '2 days'),
    (gen_random_uuid(), 'Lanka Walltiles PLC', 'Manufacturing and tiles company', 'Colombo', '200-500', v_recruiter_id, now() - interval '8 days'),
    (gen_random_uuid(), 'Ideal Group', 'Diversified business group', 'Colombo', '1000+', v_recruiter_id, now() - interval '13 days'),
    (gen_random_uuid(), 'Micronet Global Services (Pvt) Ltd', 'IT services and solutions provider', 'Colombo', '100-200', v_recruiter_id, now() - interval '7 days'),
    (gen_random_uuid(), 'McLarens Group', 'Business conglomerate', 'Colombo', '1000+', v_recruiter_id, now() - interval '5 days'),
    (gen_random_uuid(), 'Tech Solutions Lanka', 'Software development company', 'Colombo', '50-100', v_recruiter_id, now() - interval '10 days')
  ON CONFLICT DO NOTHING;

  -- Insert sample jobs
  INSERT INTO jobs (
    company_id, title, description, requirements, location,
    work_type, employment_type, salary_min, salary_max,
    experience_level, category, skills_required, status, posted_by, created_at
  )
  SELECT
    c.id,
    CASE 
      WHEN c.name = 'BIET Campus' THEN 'Deputy Head of Academic - BIET Campus'
      WHEN c.name = 'Lanka Walltiles PLC' THEN 'Software Engineer / ABAP Developer'
      WHEN c.name = 'Ideal Group' THEN 'ERP Support Executive (For Gents Only)'
      WHEN c.name = 'Micronet Global Services (Pvt) Ltd' THEN 'Shipping Junior Executive'
      WHEN c.name = 'McLarens Group' THEN 'Boarding Officer'
      ELSE 'Senior Full Stack Developer'
    END,
    'We are looking for talented professionals to join our team.',
    ARRAY['Bachelor''s degree', 'Relevant experience', 'Strong communication skills'],
    'Colombo',
    'onsite',
    'full-time',
    80000,
    150000,
    'senior',
    'Technology',
    ARRAY['Leadership', 'Communication', 'Problem Solving'],
    'active',
    v_recruiter_id,
    c.created_at
  FROM companies c
  WHERE c.recruiter_id = v_recruiter_id
  ON CONFLICT DO NOTHING;

END $$;
