export type UserRole = 'candidate' | 'recruiter' | 'admin';
export type WorkType = 'remote' | 'hybrid' | 'onsite';
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';
export type JobStatus = 'active' | 'closed' | 'draft';
export type ApplicationStatus = 'applied' | 'screening' | 'interviewing' | 'offered' | 'hired' | 'rejected';
export type RemotePreference = 'remote' | 'hybrid' | 'onsite' | 'any';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Company {
  id: string;
  name: string;
  description?: string;
  logo_url?: string;
  website?: string;
  location?: string;
  size?: string;
  recruiter_id: string;
  created_at: string;
}

export interface CandidateProfile {
  id: string;
  title?: string;
  bio?: string;
  skills: string[];
  experience_years: number;
  location?: string;
  resume_url?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  salary_expectation_min?: number;
  salary_expectation_max?: number;
  remote_preference: RemotePreference;
  updated_at: string;
}

export interface Job {
  id: string;
  company_id: string;
  title: string;
  description: string;
  requirements: string[];
  location?: string;
  work_type: WorkType;
  employment_type: EmploymentType;
  salary_min?: number;
  salary_max?: number;
  experience_level?: ExperienceLevel;
  category?: string;
  skills_required: string[];
  status: JobStatus;
  posted_by: string;
  created_at: string;
  updated_at: string;
  company?: Company;
}

export interface Application {
  id: string;
  job_id: string;
  candidate_id: string;
  status: ApplicationStatus;
  cover_letter?: string;
  resume_url?: string;
  match_score: number;
  notes?: string;
  applied_at: string;
  updated_at: string;
  job?: Job;
  candidate?: Profile & { candidate_profile?: CandidateProfile };
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>;
      };
      companies: {
        Row: Company;
        Insert: Omit<Company, 'id' | 'created_at'>;
        Update: Partial<Omit<Company, 'id' | 'created_at'>>;
      };
      candidate_profiles: {
        Row: CandidateProfile;
        Insert: Omit<CandidateProfile, 'updated_at'>;
        Update: Partial<Omit<CandidateProfile, 'id'>>;
      };
      jobs: {
        Row: Job;
        Insert: Omit<Job, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Job, 'id' | 'created_at'>>;
      };
      applications: {
        Row: Application;
        Insert: Omit<Application, 'id' | 'applied_at' | 'updated_at'>;
        Update: Partial<Omit<Application, 'id' | 'applied_at'>>;
      };
    };
  };
}
