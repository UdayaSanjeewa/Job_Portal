/*
  # Allow public read of approved seeker profile names

  The Landing and Home pages fetch full_name from the profiles table for
  approved seekers while unauthenticated. No anon SELECT policy exists on
  profiles, so the name lookup returns null for every seeker.

  Changes:
  - Add policy: anon + authenticated can SELECT from profiles where that
    user has an approved entry in seeker_approvals
  - Only exposes approved seekers; all other profiles remain private
*/

CREATE POLICY "Public can read approved seeker names"
  ON profiles FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM seeker_approvals
      WHERE seeker_approvals.user_id = profiles.id
        AND seeker_approvals.status = 'approved'
    )
  );
