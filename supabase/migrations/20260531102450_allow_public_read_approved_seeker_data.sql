/*
  # Allow public read of approved seeker skills and profiles

  The Landing page and SeekerProfile page fetch skill and profile data
  for approved seekers without authentication. Neither table currently
  has a SELECT policy for the anon role, so the data never loads publicly.

  Changes:
  - Add policy on seeker_skills: anon + authenticated can read skills
    belonging to an approved seeker
  - Add policy on seeker_profiles: anon + authenticated can read profiles
    belonging to an approved seeker
  - Existing authenticated-only policies are unchanged
*/

CREATE POLICY "Public can view approved seeker skills"
  ON seeker_skills FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM seeker_approvals
      WHERE seeker_approvals.user_id = seeker_skills.user_id
        AND seeker_approvals.status = 'approved'
    )
  );

CREATE POLICY "Public can view approved seeker profiles"
  ON seeker_profiles FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM seeker_approvals
      WHERE seeker_approvals.user_id = seeker_profiles.id
        AND seeker_approvals.status = 'approved'
    )
  );
