/*
  # Fix seeker_approvals → profiles foreign key

  The seeker_approvals.user_id column references auth.users, but the
  AdminDashboard query uses profiles!inner join which requires a direct FK
  to public.profiles. This migration adds that FK so PostgREST can resolve
  the relationship correctly.

  Changes:
  - Add FK constraint: seeker_approvals.user_id → public.profiles(id)
  - This allows the Supabase JS client to join seeker_approvals with profiles
    using the profiles!inner(...) syntax
*/

ALTER TABLE seeker_approvals
  ADD CONSTRAINT seeker_approvals_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
