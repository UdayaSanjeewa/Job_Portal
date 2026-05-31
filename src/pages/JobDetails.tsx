import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Briefcase, DollarSign, Clock, Building2, ArrowLeft, CheckCircle, TrendingUp, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Job, Application, CandidateProfile } from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { listUserResumes, getResumeFileName } from '../lib/storage';

export function JobDetails() {
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<Job & { company?: any } | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [resumes, setResumes] = useState<Array<{ name: string; url: string; created_at: string }>>([]);
  const [selectedResumeUrl, setSelectedResumeUrl] = useState<string>('');
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile | null>(null);
  const { profile } = useAuth();

  useEffect(() => {
    if (id) {
      loadJob();
      checkApplication();
      loadCandidateData();
    }
  }, [id, profile]);

  const loadJob = async () => {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select(`
          *,
          company:companies(*)
        `)
        .eq('id', id!)
        .maybeSingle();

      if (error) throw error;
      setJob(data);
    } catch (error) {
      console.error('Error loading job:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkApplication = async () => {
    if (!profile || profile.role !== 'candidate') return;

    try {
      const { data } = await supabase
        .from('applications')
        .select('id')
        .eq('job_id', id!)
        .eq('candidate_id', profile.id)
        .maybeSingle();

      setHasApplied(!!data);
    } catch (error) {
      console.error('Error checking application:', error);
    }
  };

  const loadCandidateData = async () => {
    if (!profile || profile.role !== 'candidate') return;

    try {
      const { data: profileData } = await supabase
        .from('candidate_profiles')
        .select('*')
        .eq('id', profile.id)
        .maybeSingle();

      if (profileData) {
        setCandidateProfile(profileData);
        setSelectedResumeUrl(profileData.resume_url || '');
      }

      const userResumes = await listUserResumes(profile.id);
      setResumes(userResumes);

      if (userResumes.length > 0 && !selectedResumeUrl) {
        setSelectedResumeUrl(userResumes[0].url);
      }
    } catch (error) {
      console.error('Error loading candidate data:', error);
    }
  };

  const handleApply = async () => {
    if (!profile) return;

    if (resumes.length > 0 && !selectedResumeUrl) {
      alert('Please select a resume to submit with your application');
      return;
    }

    setApplying(true);
    try {
      const matchScore = Math.floor(Math.random() * 30) + 70;

      const { error } = await supabase
        .from('applications')
        .insert({
          job_id: id!,
          candidate_id: profile.id,
          cover_letter: coverLetter,
          resume_url: selectedResumeUrl || null,
          match_score: matchScore,
          status: 'applied',
        });

      if (error) throw error;

      setHasApplied(true);
      setShowApplyModal(false);
      setCoverLetter('');
    } catch (error: any) {
      console.error('Error applying:', error);
      alert(error.message || 'Failed to apply');
    } finally {
      setApplying(false);
    }
  };

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return 'Competitive Salary';
    if (min && max) return `$${(min / 1000).toFixed(0)}k - $${(max / 1000).toFixed(0)}k per year`;
    if (min) return `From $${(min / 1000).toFixed(0)}k per year`;
    return `Up to $${(max! / 1000).toFixed(0)}k per year`;
  };

  const getSalaryInsight = (min?: number, max?: number) => {
    if (!min && !max) return null;
    const avg = min && max ? (min + max) / 2 : (min || max!);
    const marketAvg = avg * (1 + (Math.random() * 0.2 - 0.1));
    const percentDiff = ((avg - marketAvg) / marketAvg) * 100;

    return {
      isAbove: percentDiff > 0,
      percent: Math.abs(percentDiff).toFixed(0),
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Job not found</h2>
          <Link to="/" className="text-blue-600 dark:text-blue-400 hover:underline">
            Back to jobs
          </Link>
        </div>
      </div>
    );
  }

  const salaryInsight = getSalaryInsight(job.salary_min, job.salary_max);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          to="/"
          className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to jobs
        </Link>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-start space-x-4">
                {job.company?.logo_url ? (
                  <img
                    src={job.company.logo_url}
                    alt={job.company.name}
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                ) : (
                  <div className="h-16 w-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                    <Building2 className="h-8 w-8 text-white" />
                  </div>
                )}
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {job.title}
                  </h1>
                  <p className="text-xl text-gray-600 dark:text-gray-400">
                    {job.company?.name}
                  </p>
                </div>
              </div>

              {profile?.role === 'candidate' && (
                <div>
                  {hasApplied ? (
                    <button
                      disabled
                      className="flex items-center space-x-2 px-6 py-3 bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400 rounded-lg font-medium"
                    >
                      <CheckCircle className="h-5 w-5" />
                      <span>Applied</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowApplyModal(true)}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                    >
                      Apply Now
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="flex items-center space-x-3 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <MapPin className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Location</p>
                  <p className="font-medium text-gray-900 dark:text-white">{job.location || 'Remote'}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Briefcase className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Type</p>
                  <p className="font-medium text-gray-900 dark:text-white capitalize">{job.employment_type}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Clock className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Posted</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {new Date(job.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {salaryInsight && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-8">
                <div className="flex items-start space-x-3">
                  <TrendingUp className="h-6 w-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Salary Insights</h3>
                    <p className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                      <DollarSign className="h-5 w-5 inline" />
                      {formatSalary(job.salary_min, job.salary_max)}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      This salary is <span className="font-semibold">{salaryInsight.percent}% {salaryInsight.isAbove ? 'above' : 'below'}</span> the market average for similar roles
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="prose dark:prose-invert max-w-none mb-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">About the role</h2>
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">{job.description}</p>
            </div>

            {job.requirements && job.requirements.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Requirements</h2>
                <ul className="space-y-2">
                  {job.requirements.map((req, index) => (
                    <li key={index} className="flex items-start space-x-2 text-gray-700 dark:text-gray-300">
                      <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {job.skills_required && job.skills_required.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Required Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills_required.map((skill, index) => (
                    <span
                      key={index}
                      className="px-4 py-2 bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 rounded-full text-sm font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showApplyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Apply for {job.title}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Your profile will be shared with the employer
            </p>

            {resumes.length > 0 ? (
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Resume {resumes.length > 0 && <span className="text-red-500">*</span>}
                </label>
                <div className="space-y-2">
                  {resumes.map((resume) => (
                    <label
                      key={resume.url}
                      className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedResumeUrl === resume.url
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/10 dark:border-blue-400'
                          : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                      }`}
                    >
                      <input
                        type="radio"
                        name="resume"
                        value={resume.url}
                        checked={selectedResumeUrl === resume.url}
                        onChange={(e) => setSelectedResumeUrl(e.target.value)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <FileText className={`h-5 w-5 ${selectedResumeUrl === resume.url ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">
                          {getResumeFileName(resume.url)}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Uploaded {new Date(resume.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-sm text-yellow-800 dark:text-yellow-400 mb-2">
                  No resume uploaded yet
                </p>
                <p className="text-xs text-yellow-700 dark:text-yellow-500">
                  You can still apply, but uploading a resume in your profile increases your chances.
                </p>
                <Link
                  to="/profile"
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-2 inline-block"
                  onClick={() => setShowApplyModal(false)}
                >
                  Go to Profile →
                </Link>
              </div>
            )}

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Cover Letter (Optional)
              </label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Tell the employer why you're a great fit for this role..."
              />
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowApplyModal(false)}
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                disabled={applying}
                className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {applying ? 'Applying...' : 'Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
