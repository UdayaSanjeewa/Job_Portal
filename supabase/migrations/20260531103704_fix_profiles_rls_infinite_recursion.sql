/*
  # Fix infinite recursion in profiles RLS policy

  The "Public can read approved seeker names" policy on profiles checks
  seeker_approvals, whose own policies check profiles — causing infinite
  recursion on every profile read (including login).

  Fix:
  - Drop the recursive policy
  - Create a SECURITY DEFINER function that bypasses RLS when checking
    seeker_approvals, then use it in a safe policy
*/

-- Drop the recursive policy
DROP POLICY IF EXISTS "Public can read approved seeker names" ON profiles;

-- Create a helper that checks seeker approval status without triggering RLS
CREATE OR REPLACE FUNCTION is_approved_seeker(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM seeker_approvals
    WHERE seeker_approvals.user_id = is_approved_seeker.user_id
      AND seeker_approvals.status = 'approved'
  );
$$;

-- Recreate the policy using the helper function (no recursion)
CREATE POLICY "Public can read approved seeker names"
  ON profiles FOR SELECT
  TO anon, authenticated
  USING (is_approved_seeker(id));
