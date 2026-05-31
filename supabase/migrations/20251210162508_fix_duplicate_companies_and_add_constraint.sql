/*
  # Fix Duplicate Companies and Add Unique Constraint

  1. Problem
    - Multiple companies exist for the same recruiter_id
    - This causes the query to fail when using maybeSingle()
  
  2. Solution
    - Delete duplicate companies, keeping only the most recent one
    - Add a unique constraint to prevent future duplicates
  
  3. Changes
    - Remove duplicate company records
    - Add unique constraint on recruiter_id
*/

-- Delete duplicate companies, keeping only the most recent one for each recruiter
DELETE FROM companies
WHERE id IN (
  SELECT id
  FROM (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY recruiter_id ORDER BY created_at DESC) as rn
    FROM companies
  ) t
  WHERE rn > 1
);

-- Add unique constraint to prevent duplicate companies per recruiter
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'companies_recruiter_id_unique'
  ) THEN
    ALTER TABLE companies 
    ADD CONSTRAINT companies_recruiter_id_unique 
    UNIQUE (recruiter_id);
  END IF;
END $$;
