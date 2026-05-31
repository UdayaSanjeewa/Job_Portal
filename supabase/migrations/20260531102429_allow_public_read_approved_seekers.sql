/*
  # Allow public read of approved seeker_approvals

  The Landing page fetches approved seekers without authentication.
  Currently no SELECT policy exists for the anon role, so unauthenticated
  queries return zero rows even when approved seekers exist.

  Changes:
  - Add policy: anyone (anon + authenticated) can SELECT rows where status = 'approved'
  - Existing policies for users/admins are unchanged
*/

CREATE POLICY "Public can view approved seekers"
  ON seeker_approvals FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');
