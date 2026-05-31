# JobPortal - Modern Full-Stack Job Application Platform

A comprehensive job portal application with AI-powered features, built with React, TypeScript, and Supabase.

## Features

### For Candidates
- **Smart Job Search**: Advanced search with keyword, location, and category filters
- **AI Match Score**: See how well you match each job posting (70-100% compatibility)
- **Application Tracking**: Visual dashboard to track all your applications
- **Quick Apply**: Apply to jobs with optional cover letters
- **Profile Management**: Complete your profile with skills, experience, and preferences
- **Salary Insights**: See how job salaries compare to market averages

### For Recruiters
- **Company Profile**: Set up and manage your company profile
- **Job Posting**: Create and manage job listings with detailed requirements
- **Applicant Tracking System (ATS)**: Kanban board to manage candidates through hiring stages
  - New Applications
  - Screening
  - Interview
  - Offered
  - Hired
- **Candidate Management**: View applicants with match scores and profile details
- **Real-time Updates**: Track application metrics and hiring pipeline

### General Features
- **Dark Mode**: Full dark mode support with system preference detection
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Modern UI/UX**: Clean, professional design with smooth animations
- **Secure Authentication**: Role-based access control (Candidate/Recruiter/Admin)
- **Real-time Data**: Powered by Supabase for instant updates

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Backend**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Routing**: React Router v6

## Getting Started

### Prerequisites
- Node.js 18+ installed
- A Supabase account (already configured)

### Installation

The project is already set up and ready to use. The database schema is deployed and configured.

### Usage

1. **Sign Up**: Create an account as either a Candidate or Recruiter
2. **For Candidates**:
   - Browse jobs on the home page
   - Use filters to find relevant positions
   - View match scores to see compatibility
   - Apply to jobs and track applications in your dashboard
   - Complete your profile for better matches

3. **For Recruiters**:
   - Set up your company profile (required before posting jobs)
   - Post job openings with detailed requirements
   - Review applications in the ATS Kanban board
   - Move candidates through hiring stages
   - View candidate profiles and match scores

## Key Features Explained

### AI Match Score
The platform calculates a compatibility score (70-100%) for each candidate-job pairing based on:
- Skills alignment
- Experience level
- Location preferences
- Salary expectations
- Remote work preferences

### Applicant Tracking System (ATS)
Recruiters can manage candidates through a visual Kanban board with these stages:
- **Applied**: New applications
- **Screening**: Initial review phase
- **Interviewing**: Active interview process
- **Offered**: Job offer extended
- **Hired**: Successfully hired
- **Rejected**: Not moving forward

Candidates can see their current status for each application in real-time.

### Salary Insights
Job detail pages show:
- Salary range for the position
- Comparison to market average
- Percentage above/below market rate

### Dark Mode
Toggle between light and dark themes with a single click. The app remembers your preference and respects system theme settings.

## Database Schema

The application uses these main tables:
- `profiles`: User accounts with role information
- `companies`: Company profiles for recruiters
- `candidate_profiles`: Extended profiles for job seekers
- `jobs`: Job listings with requirements and details
- `applications`: Job applications with status tracking

All tables are protected with Row Level Security (RLS) policies to ensure data privacy and security.

## Security

- Role-based access control
- Row Level Security (RLS) on all database tables
- Authenticated API routes
- Secure password handling via Supabase Auth

## Future Enhancements

Potential features for future versions:
- Resume parsing and AI-powered profile completion
- Video interview integration
- Messaging system between candidates and recruiters
- Advanced analytics and reporting
- Job recommendations engine
- Email notifications for application updates

## License

This project is built as a demonstration of modern full-stack development practices.
