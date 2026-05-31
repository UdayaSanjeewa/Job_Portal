import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Briefcase, Users, Eye, CreditCard as Edit, Trash2, GripVertical, CreditCard, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Job, Application, Company } from '../types/database';
import { useAuth } from '../contexts/AuthContext';

interface Subscription {
  id: string;
  plan_id: string;
  status: string;
  jobs_posted: number;
  expires_at: string;
  subscription_plans: {
    name: string;
    job_posts_limit: number;
    featured_jobs_limit: number;
  };
}

export function RecruiterDashboard() {
  const navigate = useNavigate();
  const [view, setView] = useState<'jobs' | 'ats'>('jobs');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [showJobModal, setShowJobModal] = useState(false);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [companyCreated, setCompanyCreated] = useState(false);
  const [jobCategories, setJobCategories] = useState<{ id: string; name: string }[]>([]);
  const { profile } = useAuth();

  const [jobForm, setJobForm] = useState({
    title: '',
    description: '',
    location: '',
    work_type: 'onsite' as const,
    employment_type: 'full-time' as const,
    salary_min: '',
    salary_max: '',
    experience_level: 'mid' as const,
    category: '',
    skills_required: '',
    requirements: '',
  });

  const [companyForm, setCompanyForm] = useState({
    name: '',
    description: '',
    website: '',
    location: '',
    size: '',
  });

  useEffect(() => {
    loadData();
    loadJobCategories();
  }, []);

  const loadJobCategories = async () => {
    const { data } = await supabase
      .from('job_categories')
      .select('id, name')
      .eq('is_active', true)
      .order('name');
    setJobCategories(data || []);
  };

  const loadData = async () => {
    if (!profile) return;

    try {
      const { data: companyData, error: companyError } = await supabase
        .from('companies')
        .select('*')
        .eq('recruiter_id', profile.id)
        .limit(1)
        .maybeSingle();

      if (companyError) {
        console.error('Error loading company:', companyError);
      }

      setCompany(companyData);

      if (!companyData && !companyCreated) {
        setShowCompanyModal(true);
        setLoading(false);
        return;
      }

      const { data: subscriptionData } = await supabase
        .from('user_subscriptions')
        .select('*, subscription_plans(*)')
        .eq('user_id', profile.id)
        .eq('status', 'active')
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      setSubscription(subscriptionData as Subscription | null);

      const { data: jobsData, error: jobsError } = await supabase
        .from('jobs')
        .select('*')
        .eq('posted_by', profile.id)
        .order('created_at', { ascending: false });

      if (jobsError) throw jobsError;
      setJobs(jobsData || []);

      if (jobsData && jobsData.length > 0) {
        const jobIds = jobsData.map((j) => j.id);
        const { data: appsData, error: appsError } = await supabase
          .from('applications')
          .select(`
            *,
            job:jobs(*),
            candidate:profiles(
              *,
              candidate_profile:candidate_profiles(*)
            )
          `)
          .in('job_id', jobIds)
          .order('applied_at', { ascending: false });

        if (appsError) throw appsError;
        setApplications(appsData || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('companies')
        .upsert({
          ...companyForm,
          recruiter_id: profile.id,
        }, {
          onConflict: 'recruiter_id'
        })
        .select()
        .single();

      if (error) throw error;
      setCompany(data);
      setCompanyCreated(true);
      setShowCompanyModal(false);
      setCompanyForm({ name: '', description: '', website: '', location: '', size: '' });
      await loadData();
    } catch (error: any) {
      console.error('Error creating company:', error);
      alert(error.message || 'Failed to create company. Please try again.');
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !company) return;

    if (!subscription) {
      alert('You need an active subscription to post jobs. Please purchase a subscription plan first.');
      setShowJobModal(false);
      navigate('/subscription');
      return;
    }

    const jobLimit = subscription.subscription_plans.job_posts_limit;
    if (jobLimit !== -1 && subscription.jobs_posted >= jobLimit) {
      alert(`You have reached your job posting limit (${jobLimit} jobs). Please upgrade your subscription.`);
      setShowJobModal(false);
      navigate('/subscription');
      return;
    }

    try {
      const skills = jobForm.skills_required.split(',').map((s) => s.trim()).filter(Boolean);
      const requirements = jobForm.requirements.split('\n').filter(Boolean);

      const { error } = await supabase.from('jobs').insert({
        company_id: company.id,
        posted_by: profile.id,
        title: jobForm.title,
        description: jobForm.description,
        location: jobForm.location,
        work_type: jobForm.work_type,
        employment_type: jobForm.employment_type,
        salary_min: jobForm.salary_min ? parseInt(jobForm.salary_min) : undefined,
        salary_max: jobForm.salary_max ? parseInt(jobForm.salary_max) : undefined,
        experience_level: jobForm.experience_level,
        category: jobForm.category,
        skills_required: skills,
        requirements: requirements,
        status: 'active',
      });

      if (error) throw error;

      await supabase
        .from('user_subscriptions')
        .update({ jobs_posted: subscription.jobs_posted + 1 })
        .eq('id', subscription.id);

      setShowJobModal(false);
      setJobForm({
        title: '',
        description: '',
        location: '',
        work_type: 'onsite',
        employment_type: 'full-time',
        salary_min: '',
        salary_max: '',
        experience_level: 'mid',
        category: '',
        skills_required: '',
        requirements: '',
      });
      loadData();
    } catch (error: any) {
      alert(error.message || 'Failed to create job');
    }
  };

  const handleUpdateApplicationStatus = async (applicationId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('applications')
        .update({ status: newStatus })
        .eq('id', applicationId);

      if (error) throw error;

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId ? { ...app, status: newStatus as any } : app
        )
      );
    } catch (error: any) {
      alert(error.message || 'Failed to update status');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job?')) return;

    try {
      const { error } = await supabase.from('jobs').delete().eq('id', jobId);
      if (error) throw error;
      loadData();
    } catch (error: any) {
      alert(error.message || 'Failed to delete job');
    }
  };

  const kanbanColumns = [
    { id: 'applied', title: 'New', color: 'blue' },
    { id: 'screening', title: 'Screening', color: 'yellow' },
    { id: 'interviewing', title: 'Interview', color: 'purple' },
    { id: 'offered', title: 'Offered', color: 'green' },
    { id: 'hired', title: 'Hired', color: 'green' },
  ];

  const filteredApplications = selectedJob
    ? applications.filter((app) => app.job_id === selectedJob)
    : applications;

  const stats = {
    totalJobs: jobs.length,
    activeJobs: jobs.filter((j) => j.status === 'active').length,
    totalApplications: applications.length,
    newApplications: applications.filter((a) => a.status === 'applied').length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const canPostJob = subscription &&
    (subscription.subscription_plans.job_posts_limit === -1 ||
     subscription.jobs_posted < subscription.subscription_plans.job_posts_limit);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!subscription && (
          <div className="mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5 mr-3 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                  No Active Subscription
                </h3>
                <p className="mt-1 text-sm text-yellow-700 dark:text-yellow-300">
                  You need an active subscription to post jobs. Purchase a subscription plan to get started.
                </p>
                <button
                  onClick={() => navigate('/subscription')}
                  className="mt-3 inline-flex items-center px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Purchase Subscription
                </button>
              </div>
            </div>
          </div>
        )}

        {subscription && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-green-800 dark:text-green-200">
                  Active Plan: {subscription.subscription_plans.name}
                </h3>
                <p className="mt-1 text-sm text-green-700 dark:text-green-300">
                  Jobs Posted: {subscription.jobs_posted} / {subscription.subscription_plans.job_posts_limit === -1 ? 'Unlimited' : subscription.subscription_plans.job_posts_limit}
                  {' • '}
                  Expires: {new Date(subscription.expires_at).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => navigate('/subscription')}
                className="text-sm text-green-700 dark:text-green-300 hover:text-green-900 dark:hover:text-green-100 font-medium"
              >
                Manage Plan
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Recruiter Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {company?.name || 'Manage your jobs and candidates'}
            </p>
          </div>
          <button
            onClick={() => canPostJob ? setShowJobModal(true) : navigate('/subscription')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              canPostJob
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-400 text-white cursor-not-allowed'
            }`}
            disabled={!canPostJob}
          >
            <Plus className="h-5 w-5" />
            <span>Post Job</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Jobs</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats.totalJobs}</p>
              </div>
              <Briefcase className="h-10 w-10 text-blue-600 dark:text-blue-400" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Active Jobs</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats.activeJobs}</p>
              </div>
              <Eye className="h-10 w-10 text-green-600 dark:text-green-400" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Applications</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats.totalApplications}</p>
              </div>
              <Users className="h-10 w-10 text-purple-600 dark:text-purple-400" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">New Today</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats.newApplications}</p>
              </div>
              <Users className="h-10 w-10 text-yellow-600 dark:text-yellow-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-6">
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setView('jobs')}
              className={`px-6 py-4 font-medium transition-colors ${
                view === 'jobs'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Job Listings
            </button>
            <button
              onClick={() => setView('ats')}
              className={`px-6 py-4 font-medium transition-colors ${
                view === 'ats'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Applicant Tracking
            </button>
          </div>

          {view === 'jobs' ? (
            <div className="p-6">
              {jobs.length === 0 ? (
                <div className="text-center py-12">
                  <Briefcase className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    No jobs posted yet
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Start by posting your first job
                  </p>
                  <button
                    onClick={() => setShowJobModal(true)}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Post Job
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {jobs.map((job) => {
                    const jobApps = applications.filter((a) => a.job_id === job.id);
                    return (
                      <div
                        key={job.id}
                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                {job.title}
                              </h3>
                              <div className="flex items-center space-x-2 ml-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                  job.status === 'active'
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                                    : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                }`}>
                                  {job.status}
                                </span>
                                <button
                                  onClick={() => handleDeleteJob(job.id)}
                                  className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 mb-3">
                              {job.location || 'Remote'} • {job.employment_type} • {job.work_type}
                            </p>
                            <div className="flex items-center space-x-4 text-sm">
                              <span className="text-gray-600 dark:text-gray-400">
                                {jobApps.length} applications
                              </span>
                              <Link
                                to={`/jobs/${job.id}`}
                                className="text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                View posting
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="p-6">
              {jobs.length > 0 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Filter by Job
                  </label>
                  <select
                    value={selectedJob || ''}
                    onChange={(e) => setSelectedJob(e.target.value || null)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">All Jobs</option>
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} ({applications.filter((a) => a.job_id === job.id).length} applications)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {kanbanColumns.map((column) => {
                  const columnApps = filteredApplications.filter((app) => app.status === column.id);
                  return (
                    <div key={column.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {column.title}
                        </h3>
                        <span className="text-xs text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 px-2 py-1 rounded-full">
                          {columnApps.length}
                        </span>
                      </div>
                      <div className="space-y-3">
                        {columnApps.map((app) => (
                          <div
                            key={app.id}
                            className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-600 cursor-move hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <h4 className="font-medium text-gray-900 dark:text-white text-sm">
                                {app.candidate?.full_name}
                              </h4>
                              <GripVertical className="h-4 w-4 text-gray-400" />
                            </div>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                              {app.job?.title}
                            </p>
                            {app.match_score > 0 && (
                              <div className="flex items-center space-x-1 text-xs text-green-600 dark:text-green-400 mb-3">
                                <span className="font-medium">{app.match_score}% match</span>
                              </div>
                            )}
                            <select
                              value={app.status}
                              onChange={(e) => handleUpdateApplicationStatus(app.id, e.target.value)}
                              className="w-full text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                            >
                              {kanbanColumns.map((col) => (
                                <option key={col.id} value={col.id}>
                                  {col.title}
                                </option>
                              ))}
                              <option value="rejected">Rejected</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {showCompanyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Create Company Profile
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Set up your company profile before posting jobs
            </p>
            <form onSubmit={handleCreateCompany} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={companyForm.description}
                  onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Website
                  </label>
                  <input
                    type="url"
                    value={companyForm.website}
                    onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={companyForm.location}
                    onChange={(e) => setCompanyForm({ ...companyForm, location: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Company Size
                </label>
                <select
                  value={companyForm.size}
                  onChange={(e) => setCompanyForm({ ...companyForm, size: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select size</option>
                  <option value="1-10">1-10 employees</option>
                  <option value="11-50">11-50 employees</option>
                  <option value="51-200">51-200 employees</option>
                  <option value="201-500">201-500 employees</option>
                  <option value="500+">500+ employees</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                Create Company
              </button>
            </form>
          </div>
        </div>
      )}

      {showJobModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Post New Job
            </h3>
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={6}
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={jobForm.category}
                    onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#00B8D4] dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Select a category</option>
                    {jobCategories.map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Work Type
                  </label>
                  <select
                    value={jobForm.work_type}
                    onChange={(e) => setJobForm({ ...jobForm, work_type: e.target.value as any })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">Onsite</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Employment Type
                  </label>
                  <select
                    value={jobForm.employment_type}
                    onChange={(e) => setJobForm({ ...jobForm, employment_type: e.target.value as any })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Experience Level
                  </label>
                  <select
                    value={jobForm.experience_level}
                    onChange={(e) => setJobForm({ ...jobForm, experience_level: e.target.value as any })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="entry">Entry</option>
                    <option value="mid">Mid</option>
                    <option value="senior">Senior</option>
                    <option value="lead">Lead</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Min Salary
                  </label>
                  <input
                    type="number"
                    value={jobForm.salary_min}
                    onChange={(e) => setJobForm({ ...jobForm, salary_min: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Max Salary
                  </label>
                  <input
                    type="number"
                    value={jobForm.salary_max}
                    onChange={(e) => setJobForm({ ...jobForm, salary_max: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Skills Required (comma-separated)
                </label>
                <input
                  type="text"
                  value={jobForm.skills_required}
                  onChange={(e) => setJobForm({ ...jobForm, skills_required: e.target.value })}
                  placeholder="React, TypeScript, Node.js"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Requirements (one per line)
                </label>
                <textarea
                  rows={4}
                  value={jobForm.requirements}
                  onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })}
                  placeholder="5+ years experience&#10;Bachelor's degree in CS&#10;Strong communication skills"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowJobModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  Post Job
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
