/*
  # Recreate Admin User with Correct Structure

  1. Purpose
    - Removes the problematic admin user
    - Creates a new admin user with proper Supabase auth structure including all required fields
  
  2. Process
    - Deletes existing admin@jobportal.com from profiles and auth.users
    - Creates new admin user with all required auth fields including identities
  
  3. Admin Credentials
    - Email: admin@jobportal.com
    - Password: Admin123!
    - Role: admin
*/

-- Delete existing admin user (cascade will handle profiles)
DELETE FROM auth.users WHERE email = 'admin@jobportal.com';

-- Create admin user with proper structure
DO $$
DECLARE
  admin_user_id uuid;
  encrypted_pw text;
BEGIN
  -- Generate new UUID and encrypt password
  admin_user_id := gen_random_uuid();
  encrypted_pw := crypt('Admin123!', gen_salt('bf'));
  
  -- Insert into auth.users with all required fields
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    invited_at,
    confirmation_token,
    confirmation_sent_at,
    recovery_token,
    recovery_sent_at,
    email_change_token_new,
    email_change,
    email_change_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    created_at,
    updated_at,
    phone,
    phone_confirmed_at,
    phone_change,
    phone_change_token,
    phone_change_sent_at,
    email_change_token_current,
    email_change_confirm_status,
    banned_until,
    reauthentication_token,
    reauthentication_sent_at,
    is_sso_user,
    deleted_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    admin_user_id,
    'authenticated',
    'authenticated',
    'admin@jobportal.com',
    encrypted_pw,
    now(),
    NULL,
    '',
    NULL,
    '',
    NULL,
    '',
    '',
    NULL,
    NULL,
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Admin User"}',
    FALSE,
    now(),
    now(),
    NULL,
    NULL,
    '',
    '',
    NULL,
    '',
    0,
    NULL,
    '',
    NULL,
    FALSE,
    NULL
  );
  
  -- Insert into auth.identities with provider_id
  INSERT INTO auth.identities (
    id,
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    admin_user_id,
    admin_user_id::text,
    admin_user_id,
    json_build_object(
      'sub', admin_user_id::text,
      'email', 'admin@jobportal.com',
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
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
  
  RAISE NOTICE 'Admin user recreated successfully with email: admin@jobportal.com';
END $$;
