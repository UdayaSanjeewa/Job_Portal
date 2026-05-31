/*
  # Create Sample Admin User

  1. Purpose
    - Creates a test admin account for platform administration
    - Allows immediate access to admin dashboard features
  
  2. Admin Credentials
    - Email: admin@jobportal.com
    - Password: Admin@123456
    - Role: admin
    - Status: active
  
  3. Security Notes
    - This is a sample account for development/testing
    - Password should be changed immediately in production
    - Account has full administrative privileges
    
  4. What This Enables
    - Access to admin dashboard at /dashboard
    - User management capabilities
    - Job and company verification
    - Subscription management
    - Platform analytics and monitoring
*/

-- Insert admin user into auth.users
-- Note: Password is 'Admin@123456' (hashed with bcrypt)
DO $$
DECLARE
  admin_user_id uuid;
BEGIN
  -- Check if admin user already exists
  SELECT id INTO admin_user_id FROM auth.users WHERE email = 'admin@jobportal.com';
  
  IF admin_user_id IS NULL THEN
    -- Generate a new UUID for the admin user
    admin_user_id := gen_random_uuid();
    
    -- Insert into auth.users
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      role,
      aud
    ) VALUES (
      admin_user_id,
      '00000000-0000-0000-0000-000000000000',
      'admin@jobportal.com',
      crypt('Admin@123456', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"],"role":"admin"}',
      '{"full_name":"Admin User"}',
      false,
      'authenticated',
      'authenticated'
    );
    
    -- Insert into profiles
    INSERT INTO profiles (
      id,
      email,
      full_name,
      role,
      status,
      created_at,
      updated_at
    ) VALUES (
      admin_user_id,
      'admin@jobportal.com',
      'Admin User',
      'admin',
      'active',
      now(),
      now()
    );
    
    RAISE NOTICE 'Admin user created successfully with email: admin@jobportal.com';
  ELSE
    RAISE NOTICE 'Admin user already exists';
  END IF;
END $$;
