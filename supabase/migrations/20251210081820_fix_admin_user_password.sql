/*
  # Fix Admin User Password

  1. Purpose
    - Updates the admin user password to ensure proper encryption
    - Fixes authentication issues with the sample admin account
  
  2. Changes
    - Updates encrypted_password for admin@jobportal.com
    - Uses proper bcrypt hashing compatible with Supabase auth
  
  3. New Credentials
    - Email: admin@jobportal.com
    - Password: Admin123!
*/

-- Update admin user password with proper bcrypt hash
UPDATE auth.users
SET 
  encrypted_password = crypt('Admin123!', gen_salt('bf')),
  updated_at = now()
WHERE email = 'admin@jobportal.com';
