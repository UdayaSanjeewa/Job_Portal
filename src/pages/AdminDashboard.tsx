import { useState, useEffect } from 'react';
import { Users, Briefcase, DollarSign, TrendingUp, Star, Shield, Ban, CheckCircle, XCircle, CreditCard as Edit, Trash2, Plus, Tag, UserCheck, Phone, MapPin, Clock, Globe, Info, AlertCircle, FolderOpen } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface AnalyticsData {
  totalUsers: number;
  totalCandidates: number;
  totalRecruiters: number;
  activeJobs: number;
  totalApplications: number;
  totalRevenue: number;
}

interface UserData {
  id: string;
  email: string;
  full_name: string;
  role: string;
  status: string;
  created_at: string;
}

interface CompanyData {
  id: string;
  name: string;
  verification_status: string;
  verification_documents?: string;
  verification_notes?: string;
  recruiter_email: string;
}

function SeekerApprovalsPanel({
  approvals, filter, setFilter, selected, setSelected, onApprove, onReject,
}: {
  approvals: any[];
  filter: 'all' | 'pending' | 'approved' | 'rejected';
  setFilter: (f: 'all' | 'pending' | 'approved' | 'rejected') => void;
  selected: any;
  setSelected: (s: any) => void;
  onApprove: (row: any) => void;
  onReject: (row: any, reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const statusColor: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    approved: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  };

  const AVAILABILITY_LABELS: Record<string, string> = {
    'full-time': 'Full-Time',
    'part-time': 'Part-Time',
    'weekends': 'Weekends Only',
    'on-call': 'On-Call / As Needed',
    'contract': 'Contract / Project-Based',
  };

  return (
    <div>
      <div className="flex gap-2 mb-5 flex-wrap">
        {(['pending', 'all', 'approved', 'rejected'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${filter === f ? 'bg-[#00B8D4] text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}`}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* List */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <div className="px-5 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white">Seekers ({approvals.length})</h3>
          </div>
          {approvals.length === 0 ? (
            <p className="px-5 py-8 text-center text-gray-500 dark:text-gray-400 text-sm">No requests for this filter.</p>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[600px] overflow-y-auto">
              {approvals.map(row => (
                <div key={row.id} onClick={() => setSelected(row)}
                  className={`px-5 py-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${selected?.id === row.id ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-[#00B8D4]' : ''}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00B8D4] to-[#0097B2] flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-sm">{row.name?.charAt(0).toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{row.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{row.email}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                          {new Date(row.created_at).toLocaleDateString()}
                          {row.skills?.length > 0 && ` · ${row.skills.length} skill${row.skills.length !== 1 ? 's' : ''}`}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full flex-shrink-0 ${statusColor[row.status]}`}>
                      {row.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selected ? (
          <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0F172A] to-[#1E293B] px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00B8D4] to-[#0097B2] flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-lg">{selected.name?.charAt(0).toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-bold text-white">{selected.name}</p>
                  <p className="text-xs text-gray-400">{new Date(selected.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${statusColor[selected.status]}`}>{selected.status}</span>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto max-h-[550px]">
              {/* Contact info */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Contact</p>
                <div className="grid gap-2">
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Info className="h-3.5 w-3.5 text-[#00B8D4] flex-shrink-0" />
                    <span>{selected.email}</span>
                  </div>
                  {selected.phone && (
                    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <Phone className="h-3.5 w-3.5 text-[#00B8D4] flex-shrink-0" />
                      <span>{selected.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bio */}
              {selected.bio && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">About</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2">{selected.bio}</p>
                </div>
              )}

              {/* Skills */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Skills & Rates</p>
                {selected.skills?.length > 0 ? (
                  <div className="space-y-1.5">
                    {selected.skills.map((s: any, i: number) => (
                      <div key={i} className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm">
                        <span className="font-medium text-gray-900 dark:text-white">{s.name}</span>
                        <span className="text-[#00B8D4] font-semibold">${Number(s.rate).toFixed(2)}/hr{s.years ? ` · ${s.years}y` : ''}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 dark:text-gray-500 italic">No skills recorded</p>
                )}
              </div>

              {/* Working Areas */}
              {selected.workingAreas?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> Interested Working Areas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.workingAreas.map((area: string) => (
                      <span key={area} className="px-2.5 py-1 bg-[#00B8D4]/10 text-[#00B8D4] border border-[#00B8D4]/30 rounded-full text-xs font-medium">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Availability */}
              {selected.availability && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> Availability
                  </p>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#84CC16]/10 text-[#84CC16] border border-[#84CC16]/30 rounded-full text-xs font-semibold">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#84CC16]" />
                    {AVAILABILITY_LABELS[selected.availability] ?? selected.availability}
                  </span>
                </div>
              )}

              {/* Languages */}
              {selected.languages?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" /> Languages
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.languages.map((lang: string) => (
                      <span key={lang} className="px-2.5 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-xs font-medium">
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Rejection reason */}
              {selected.rejection_reason && (
                <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg text-sm text-red-700 dark:text-red-400">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>{selected.rejection_reason}</span>
                </div>
              )}

              {/* Actions */}
              {selected.status === 'pending' && (
                <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <button onClick={() => onApprove(selected)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors">
                    <CheckCircle className="h-4 w-4" /> Approve Seeker
                  </button>
                  <div>
                    <textarea rows={2} value={reason} onChange={e => setReason(e.target.value)}
                      placeholder="Rejection reason (required)"
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none" />
                    <button onClick={() => { if (reason.trim()) { onReject(selected, reason); setReason(''); } }}
                      disabled={!reason.trim()}
                      className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl flex items-center justify-center p-8">
            <div className="text-center text-gray-400 dark:text-gray-500">
              <UserCheck className="h-10 w-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Select a seeker to view details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


export function AdminDashboard() {
  const [view, setView] = useState<'analytics' | 'users' | 'plans' | 'jobs' | 'subscription-requests' | 'skill-categories' | 'job-categories' | 'seeker-approvals'>('analytics');
  const [userView, setUserView] = useState<'candidates' | 'recruiters'>('candidates');
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalUsers: 0,
    totalCandidates: 0,
    totalRecruiters: 0,
    activeJobs: 0,
    totalApplications: 0,
    totalRevenue: 0,
  });
  const [users, setUsers] = useState<UserData[]>([]);
  const [companies, setCompanies] = useState<CompanyData[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [subscriptionRequests, setSubscriptionRequests] = useState<any[]>([]);
  const [skillCategories, setSkillCategories] = useState<any[]>([]);
  const [jobCategories, setJobCategories] = useState<any[]>([]);
  const [newJobCatName, setNewJobCatName] = useState('');
  const [newJobCatDesc, setNewJobCatDesc] = useState('');
  const [seekerApprovals, setSeekerApprovals] = useState<any[]>([]);
  const [pendingSeekersCount, setPendingSeekersCount] = useState(0);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [selectedSeeker, setSelectedSeeker] = useState<any>(null);
  const [seekerFilter, setSeekerFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [loading, setLoading] = useState(true);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const { profile } = useAuth();

  const [planForm, setPlanForm] = useState({
    name: '',
    description: '',
    price: '',
    duration_days: '30',
    job_posts_limit: '5',
    featured_jobs_limit: '0',
    is_active: true,
  });

  useEffect(() => {
    loadData();
    loadPendingCount();
  }, [view, userView, seekerFilter]);

  const loadPendingCount = async () => {
    const { count } = await supabase
      .from('seeker_approvals')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending');
    setPendingSeekersCount(count ?? 0);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (view === 'analytics') {
        await loadAnalytics();
      } else if (view === 'users') {
        await loadUsers();
      } else if (view === 'plans') {
        await loadPlans();
      } else if (view === 'jobs') {
        await loadJobs();
      } else if (view === 'subscription-requests') {
        await loadSubscriptionRequests();
      } else if (view === 'skill-categories') {
        await loadSkillCategories();
      } else if (view === 'job-categories') {
        await loadJobCategories();
      } else if (view === 'seeker-approvals') {
        await loadSeekerApprovals();
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAnalytics = async () => {
    const { data: profiles } = await supabase.from('profiles').select('role');
    const { data: jobs } = await supabase.from('jobs').select('id, status');
    const { data: applications } = await supabase.from('applications').select('id');
    const { data: subscriptions } = await supabase.from('user_subscriptions').select('id, plan:subscription_plans(price)');

    const totalRevenue = subscriptions?.reduce((sum: number, sub: any) => sum + (sub.plan?.price || 0), 0) || 0;

    setAnalytics({
      totalUsers: profiles?.length || 0,
      totalCandidates: profiles?.filter((p) => p.role === 'candidate').length || 0,
      totalRecruiters: profiles?.filter((p) => p.role === 'recruiter').length || 0,
      activeJobs: jobs?.filter((j) => j.status === 'active').length || 0,
      totalApplications: applications?.length || 0,
      totalRevenue: totalRevenue / 100,
    });
  };

  const loadUsers = async () => {
    const role = userView === 'candidates' ? 'candidate' : 'recruiter';
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', role)
      .order('created_at', { ascending: false });

    setUsers(data || []);

    if (userView === 'recruiters') {
      const { data: companiesData } = await supabase
        .from('companies')
        .select(`
          *,
          recruiter:profiles!companies_recruiter_id_fkey(email)
        `);

      setCompanies(companiesData?.map((c: any) => ({
        ...c,
        recruiter_email: c.recruiter?.email,
      })) || []);
    }
  };

  const loadPlans = async () => {
    const { data } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('price', { ascending: true });

    setPlans(data || []);
  };

  const loadJobs = async () => {
    const { data } = await supabase
      .from('jobs')
      .select(`
        *,
        company:companies(name)
      `)
      .order('created_at', { ascending: false });

    setJobs(data || []);
  };

  const loadSubscriptionRequests = async () => {
    const { data, error } = await supabase
      .from('subscription_requests')
      .select(`
        *,
        profiles!subscription_requests_user_id_fkey(full_name, email),
        subscription_plans!subscription_requests_plan_id_fkey(name, price, duration_days, job_posts_limit)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading subscription requests:', error);
    } else {
      console.log('Loaded subscription requests:', data);
    }

    setSubscriptionRequests(data || []);
  };

  const loadSkillCategories = async () => {
    const { data } = await supabase.from('skill_categories').select('*').order('name');
    setSkillCategories(data || []);
  };

  const loadJobCategories = async () => {
    const { data } = await supabase.from('job_categories').select('*').order('name');
    setJobCategories(data || []);
  };

  const loadSeekerApprovals = async () => {
    let q = supabase
      .from('seeker_approvals')
      .select('id, user_id, status, created_at, rejection_reason, profiles!inner(id, full_name, email)')
      .order('created_at', { ascending: false });
    if (seekerFilter !== 'all') q = q.eq('status', seekerFilter);
    const { data } = await q;

    if (!data) { setSeekerApprovals([]); return; }

    const enriched = await Promise.all(data.map(async (row: any) => {
      const [{ data: skills }, { data: sp }] = await Promise.all([
        supabase
          .from('seeker_skills')
          .select('hourly_rate, experience_years, skill_categories!inner(name)')
          .eq('user_id', row.user_id),
        supabase
          .from('seeker_profiles')
          .select('phone, bio, working_areas, availability, languages')
          .eq('id', row.user_id)
          .maybeSingle(),
      ]);
      return {
        ...row,
        name: row.profiles.full_name,
        email: row.profiles.email,
        phone: sp?.phone ?? null,
        bio: sp?.bio ?? null,
        workingAreas: sp?.working_areas ?? [],
        availability: sp?.availability ?? 'full-time',
        languages: sp?.languages ?? [],
        skills: (skills || []).map((s: any) => ({
          name: s.skill_categories.name,
          rate: s.hourly_rate,
          years: s.experience_years,
        })),
      };
    }));
    setSeekerApprovals(enriched);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await supabase.from('skill_categories').insert({ name: newCatName.trim(), description: newCatDesc.trim() || null });
    setNewCatName(''); setNewCatDesc('');
    await loadSkillCategories();
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    await supabase.from('skill_categories').delete().eq('id', id);
    await loadSkillCategories();
  };

  const handleAddJobCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobCatName.trim()) return;
    await supabase.from('job_categories').insert({ name: newJobCatName.trim(), description: newJobCatDesc.trim() || null });
    setNewJobCatName('');
    setNewJobCatDesc('');
    await loadJobCategories();
  };

  const handleToggleJobCategory = async (id: string, currentActive: boolean) => {
    await supabase.from('job_categories').update({ is_active: !currentActive }).eq('id', id);
    await loadJobCategories();
  };

  const handleDeleteJobCategory = async (id: string) => {
    if (!confirm('Delete this job category? Jobs using it will keep their category text but it will no longer appear in the dropdown.')) return;
    await supabase.from('job_categories').delete().eq('id', id);
    await loadJobCategories();
  };

  const handleApproveSeeker = async (row: any) => {
    await supabase.from('seeker_approvals').update({ status: 'approved', approved_at: new Date().toISOString() }).eq('id', row.id);
    setSelectedSeeker(null);
    await loadSeekerApprovals();
  };

  const handleRejectSeeker = async (row: any, reason: string) => {
    await supabase.from('seeker_approvals').update({ status: 'rejected', rejection_reason: reason }).eq('id', row.id);
    setSelectedSeeker(null);
    await loadSeekerApprovals();
  };

  const handleUpdateUserStatus = async (userId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ status: newStatus })
        .eq('id', userId);

      if (error) throw error;
      await loadUsers();
    } catch (error: any) {
      alert(error.message || 'Failed to update user status');
    }
  };

  const handleUpdateCompanyVerification = async (companyId: string, status: string, notes?: string) => {
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          verification_status: status,
          verification_notes: notes
        })
        .eq('id', companyId);

      if (error) throw error;
      await loadUsers();
    } catch (error: any) {
      alert(error.message || 'Failed to update verification status');
    }
  };

  const handleToggleFeatured = async (jobId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('jobs')
        .update({ is_featured: !currentStatus })
        .eq('id', jobId);

      if (error) throw error;
      await loadJobs();
    } catch (error: any) {
      alert(error.message || 'Failed to toggle featured status');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job?')) return;

    try {
      const { error } = await supabase.from('jobs').delete().eq('id', jobId);
      if (error) throw error;
      await loadJobs();
    } catch (error: any) {
      alert(error.message || 'Failed to delete job');
    }
  };

  const handleApproveSubscription = async (request: any) => {
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + request.subscription_plans.duration_days);

      const { error: subError } = await supabase
        .from('user_subscriptions')
        .insert({
          user_id: request.user_id,
          plan_id: request.plan_id,
          status: 'active',
          started_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
          jobs_posted: 0,
        });

      if (subError) throw subError;

      const { error: requestError } = await supabase
        .from('subscription_requests')
        .update({
          status: 'approved',
          reviewed_by: profile?.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', request.id);

      if (requestError) throw requestError;

      alert('Subscription approved successfully!');
      await loadSubscriptionRequests();
    } catch (error: any) {
      alert(error.message || 'Failed to approve subscription');
    }
  };

  const handleRejectSubscription = async (request: any) => {
    const notes = prompt('Enter rejection reason:');
    if (!notes) return;

    try {
      const { error } = await supabase
        .from('subscription_requests')
        .update({
          status: 'rejected',
          admin_notes: notes,
          reviewed_by: profile?.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', request.id);

      if (error) throw error;

      alert('Subscription request rejected');
      await loadSubscriptionRequests();
    } catch (error: any) {
      alert(error.message || 'Failed to reject subscription');
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const planData = {
        name: planForm.name,
        description: planForm.description,
        price: parseInt(planForm.price) * 100,
        duration_days: parseInt(planForm.duration_days),
        job_posts_limit: parseInt(planForm.job_posts_limit),
        featured_jobs_limit: parseInt(planForm.featured_jobs_limit),
        is_active: planForm.is_active,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from('subscription_plans')
          .update(planData)
          .eq('id', editingPlan.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('subscription_plans')
          .insert(planData);

        if (error) throw error;
      }

      setShowPlanModal(false);
      setEditingPlan(null);
      setPlanForm({
        name: '',
        description: '',
        price: '',
        duration_days: '30',
        job_posts_limit: '5',
        featured_jobs_limit: '0',
        is_active: true,
      });
      await loadPlans();
    } catch (error: any) {
      alert(error.message || 'Failed to save plan');
    }
  };

  const handleEditPlan = (plan: any) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name,
      description: plan.description || '',
      price: (plan.price / 100).toString(),
      duration_days: plan.duration_days.toString(),
      job_posts_limit: plan.job_posts_limit.toString(),
      featured_jobs_limit: plan.featured_jobs_limit.toString(),
      is_active: plan.is_active,
    });
    setShowPlanModal(true);
  };

  const handleDeletePlan = async (planId: string) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    try {
      const { error } = await supabase
        .from('subscription_plans')
        .delete()
        .eq('id', planId);

      if (error) throw error;
      await loadPlans();
    } catch (error: any) {
      alert(error.message || 'Failed to delete plan');
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600 dark:text-gray-400">Access denied. Admin only.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Admin Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage your platform
            </p>
          </div>
          <Shield className="h-12 w-12 text-blue-600 dark:text-blue-400" />
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mb-6">
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setView('analytics')}
              className={`px-6 py-4 font-medium transition-colors ${
                view === 'analytics'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setView('users')}
              className={`px-6 py-4 font-medium transition-colors ${
                view === 'users'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              User Management
            </button>
            <button
              onClick={() => setView('plans')}
              className={`px-6 py-4 font-medium transition-colors ${
                view === 'plans'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Subscription Plans
            </button>
            <button
              onClick={() => setView('jobs')}
              className={`px-6 py-4 font-medium transition-colors ${
                view === 'jobs'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Job Management
            </button>
            <button
              onClick={() => setView('subscription-requests')}
              className={`px-6 py-4 font-medium transition-colors ${
                view === 'subscription-requests'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Payment Approvals
            </button>
            <button
              onClick={() => setView('skill-categories')}
              className={`flex items-center gap-1.5 px-6 py-4 font-medium transition-colors ${
                view === 'skill-categories'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Tag className="h-4 w-4" />Skill Categories
            </button>
            <button
              onClick={() => setView('job-categories')}
              className={`flex items-center gap-1.5 px-6 py-4 font-medium transition-colors ${
                view === 'job-categories'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <FolderOpen className="h-4 w-4" />Job Categories
            </button>
            <button
              onClick={() => { setView('seeker-approvals'); }}
              className={`flex items-center gap-1.5 px-6 py-4 font-medium transition-colors ${
                view === 'seeker-approvals'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <UserCheck className="h-4 w-4" />Seeker Approvals
              {pendingSeekersCount > 0 && (
                <span className="ml-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center leading-none">
                  {pendingSeekersCount}
                </span>
              )}
            </button>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : view === 'analytics' ? (
              <div className="space-y-6">
                {/* Pending seekers alert */}
                {pendingSeekersCount > 0 && (
                  <button
                    onClick={() => setView('seeker-approvals')}
                    className="w-full flex items-center gap-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors text-left group"
                  >
                    <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0">
                      <UserCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm">
                        {pendingSeekersCount} Seeker Approval{pendingSeekersCount !== 1 ? 's' : ''} Pending Review
                      </p>
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">Click to review and approve or reject</p>
                    </div>
                    <span className="min-w-[28px] h-7 px-2 rounded-full bg-amber-500 text-white text-sm font-bold flex items-center justify-center group-hover:bg-amber-600 transition-colors">
                      {pendingSeekersCount}
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-4">
                    <Users className="h-8 w-8 opacity-80" />
                    <TrendingUp className="h-5 w-5 opacity-80" />
                  </div>
                  <p className="text-blue-100 text-sm mb-1">Total Users</p>
                  <p className="text-4xl font-bold">{analytics.totalUsers}</p>
                  <p className="text-blue-100 text-sm mt-2">
                    {analytics.totalCandidates} Candidates / {analytics.totalRecruiters} Recruiters
                  </p>
                </div>

                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-4">
                    <Briefcase className="h-8 w-8 opacity-80" />
                    <TrendingUp className="h-5 w-5 opacity-80" />
                  </div>
                  <p className="text-green-100 text-sm mb-1">Active Jobs</p>
                  <p className="text-4xl font-bold">{analytics.activeJobs}</p>
                  <p className="text-green-100 text-sm mt-2">
                    {analytics.totalApplications} Total Applications
                  </p>
                </div>

                <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-4">
                    <DollarSign className="h-8 w-8 opacity-80" />
                    <TrendingUp className="h-5 w-5 opacity-80" />
                  </div>
                  <p className="text-purple-100 text-sm mb-1">Total Revenue</p>
                  <p className="text-4xl font-bold">${analytics.totalRevenue.toFixed(2)}</p>
                  <p className="text-purple-100 text-sm mt-2">From Subscriptions</p>
                </div>
              </div>
              </div>
            ) : view === 'users' ? (
              <div>
                <div className="flex space-x-2 mb-6">
                  <button
                    onClick={() => setUserView('candidates')}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      userView === 'candidates'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                  >
                    Candidates
                  </button>
                  <button
                    onClick={() => setUserView('recruiters')}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      userView === 'recruiters'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                  >
                    Recruiters
                  </button>
                </div>

                {userView === 'candidates' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Name</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Email</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Joined</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {users.map((user) => (
                          <tr key={user.id}>
                            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{user.full_name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{user.email}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                user.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' :
                                user.status === 'suspended' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400' :
                                'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                              }`}>
                                {user.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                              {new Date(user.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex space-x-2">
                                {user.status !== 'banned' && (
                                  <button
                                    onClick={() => handleUpdateUserStatus(user.id, 'banned')}
                                    className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                    title="Ban user"
                                  >
                                    <Ban className="h-4 w-4" />
                                  </button>
                                )}
                                {user.status === 'banned' && (
                                  <button
                                    onClick={() => handleUpdateUserStatus(user.id, 'active')}
                                    className="p-1 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                                    title="Activate user"
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {companies.map((company) => (
                      <div key={company.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 dark:text-white">{company.name}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{company.recruiter_email}</p>
                          </div>
                          <div className="flex items-center space-x-3">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              company.verification_status === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' :
                              company.verification_status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400' :
                              'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400'
                            }`}>
                              {company.verification_status}
                            </span>
                            {company.verification_status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleUpdateCompanyVerification(company.id, 'approved')}
                                  className="p-2 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                                  title="Approve"
                                >
                                  <CheckCircle className="h-5 w-5" />
                                </button>
                                <button
                                  onClick={() => {
                                    const notes = prompt('Rejection reason:');
                                    if (notes) handleUpdateCompanyVerification(company.id, 'rejected', notes);
                                  }}
                                  className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                  title="Reject"
                                >
                                  <XCircle className="h-5 w-5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : view === 'plans' ? (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Subscription Plans</h2>
                  <button
                    onClick={() => {
                      setEditingPlan(null);
                      setShowPlanModal(true);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Create Plan
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {plans.map((plan) => (
                    <div key={plan.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                      <div className="flex items-start justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{plan.name}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          plan.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          {plan.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{plan.description}</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                        ${(plan.price / 100).toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">per {plan.duration_days} days</p>
                      <ul className="space-y-2 mb-4 text-sm">
                        <li className="text-gray-700 dark:text-gray-300">
                          {plan.job_posts_limit === -1 ? 'Unlimited' : plan.job_posts_limit} Job Posts
                        </li>
                        <li className="text-gray-700 dark:text-gray-300">
                          {plan.featured_jobs_limit} Featured Jobs
                        </li>
                      </ul>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditPlan(plan)}
                          className="flex-1 p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                        >
                          <Edit className="h-4 w-4 mx-auto" />
                        </button>
                        <button
                          onClick={() => handleDeletePlan(plan.id)}
                          className="flex-1 p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        >
                          <Trash2 className="h-4 w-4 mx-auto" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : view === 'subscription-requests' ? (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Payment Slip Approvals</h2>
                <div className="space-y-4">
                  {subscriptionRequests.length === 0 ? (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-8">No subscription requests found</p>
                  ) : (
                    subscriptionRequests.map((request) => (
                      <div key={request.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                        <div className="grid md:grid-cols-2 gap-6">
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Request Details</h3>
                            <div className="space-y-2 text-sm">
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Recruiter:</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">
                                  {request.profiles?.full_name} ({request.profiles?.email})
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Plan:</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">
                                  {request.subscription_plans?.name} - ${(request.subscription_plans?.price / 100).toFixed(2)}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Amount Paid:</span>
                                <span className="ml-2 text-gray-900 dark:text-white font-medium">
                                  ${(request.payment_amount / 100).toFixed(2)}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Payment Date:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">
                                  {new Date(request.payment_date).toLocaleDateString()}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Submitted:</span>
                                <span className="ml-2 text-gray-900 dark:text-white">
                                  {new Date(request.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500 dark:text-gray-400">Status:</span>
                                <span className={`ml-2 px-2 py-1 rounded text-xs font-medium ${
                                  request.status === 'pending'
                                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                                    : request.status === 'approved'
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                    : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                                }`}>
                                  {request.status}
                                </span>
                              </div>
                              {request.admin_notes && (
                                <div className="mt-2">
                                  <span className="text-gray-500 dark:text-gray-400">Admin Notes:</span>
                                  <p className="mt-1 text-gray-900 dark:text-white">{request.admin_notes}</p>
                                </div>
                              )}
                            </div>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Payment Slip</h3>
                            <a
                              href={request.payment_slip_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden hover:border-blue-500 transition-colors"
                            >
                              <img
                                src={request.payment_slip_url}
                                alt="Payment slip"
                                className="w-full h-64 object-contain bg-gray-50 dark:bg-gray-800"
                              />
                            </a>
                          </div>
                        </div>
                        {request.status === 'pending' && (
                          <div className="mt-4 flex space-x-3">
                            <button
                              onClick={() => handleApproveSubscription(request)}
                              className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
                            >
                              <CheckCircle className="inline h-5 w-5 mr-2" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectSubscription(request)}
                              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                            >
                              <XCircle className="inline h-5 w-5 mr-2" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : view === 'skill-categories' ? (
              <div>
                <div className="grid lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-1">
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-5 sticky top-4">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><Tag className="h-4 w-4 text-[#84CC16]" />Add Category</h3>
                      <form onSubmit={handleAddCategory} className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Category Name *</label>
                          <input type="text" required value={newCatName} onChange={e => setNewCatName(e.target.value)} placeholder="e.g. Welding"
                            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-600 dark:text-white focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Description</label>
                          <textarea rows={2} value={newCatDesc} onChange={e => setNewCatDesc(e.target.value)} placeholder="Optional description"
                            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-600 dark:text-white focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent resize-none" />
                        </div>
                        <button type="submit" className="w-full flex items-center justify-center gap-2 py-2 bg-[#84CC16] hover:bg-[#65A30D] text-white text-sm font-semibold rounded-lg transition-colors">
                          <Plus className="h-4 w-4" /> Add Category
                        </button>
                      </form>
                    </div>
                  </div>
                  <div className="lg:col-span-2">
                    <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                      <div className="px-5 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-700">
                        <h3 className="font-semibold text-gray-900 dark:text-white">All Categories ({skillCategories.length})</h3>
                      </div>
                      {skillCategories.length === 0 ? (
                        <p className="px-5 py-8 text-center text-gray-500 dark:text-gray-400 text-sm">No categories yet. Add one to get started.</p>
                      ) : (
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {skillCategories.map((cat: any) => (
                            <div key={cat.id} className="px-5 py-4 flex items-start justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                              <div>
                                <p className="font-medium text-gray-900 dark:text-white">{cat.name}</p>
                                {cat.description && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{cat.description}</p>}
                              </div>
                              <button onClick={() => handleDeleteCategory(cat.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

            ) : view === 'job-categories' ? (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Job Categories</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Categories recruiters select when posting jobs</p>
                  </div>
                </div>
                <div className="grid lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-1">
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-5 sticky top-4">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                        <FolderOpen className="h-4 w-4 text-[#00B8D4]" />Add Job Category
                      </h3>
                      <form onSubmit={handleAddJobCategory} className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Category Name *</label>
                          <input type="text" required value={newJobCatName} onChange={e => setNewJobCatName(e.target.value)} placeholder="e.g. Healthcare"
                            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-600 dark:text-white focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Description</label>
                          <textarea rows={2} value={newJobCatDesc} onChange={e => setNewJobCatDesc(e.target.value)} placeholder="Optional description"
                            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-600 dark:text-white focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent resize-none" />
                        </div>
                        <button type="submit" className="w-full flex items-center justify-center gap-2 py-2 bg-[#00B8D4] hover:bg-[#0097B2] text-white text-sm font-semibold rounded-lg transition-colors">
                          <Plus className="h-4 w-4" /> Add Category
                        </button>
                      </form>
                    </div>
                  </div>
                  <div className="lg:col-span-2">
                    <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                      <div className="px-5 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                        <h3 className="font-semibold text-gray-900 dark:text-white">All Categories ({jobCategories.length})</h3>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {jobCategories.filter(c => c.is_active).length} active
                        </span>
                      </div>
                      {jobCategories.length === 0 ? (
                        <p className="px-5 py-8 text-center text-gray-500 dark:text-gray-400 text-sm">No categories yet. Add one to get started.</p>
                      ) : (
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {jobCategories.map((cat: any) => (
                            <div key={cat.id} className="px-5 py-4 flex items-start justify-between hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${cat.is_active ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                                <div className="min-w-0">
                                  <p className="font-medium text-gray-900 dark:text-white">{cat.name}</p>
                                  {cat.description && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 truncate">{cat.description}</p>}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                                <button onClick={() => handleToggleJobCategory(cat.id, cat.is_active)}
                                  className={`px-2 py-1 rounded text-xs font-medium transition-colors ${cat.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400 hover:bg-green-200' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400 hover:bg-gray-200'}`}>
                                  {cat.is_active ? 'Active' : 'Inactive'}
                                </button>
                                <button onClick={() => handleDeleteJobCategory(cat.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

            ) : view === 'seeker-approvals' ? (
              <SeekerApprovalsPanel
                approvals={seekerApprovals}
                filter={seekerFilter}
                setFilter={(f) => { setSeekerFilter(f); }}
                selected={selectedSeeker}
                setSelected={setSelectedSeeker}
                onApprove={handleApproveSeeker}
                onReject={handleRejectSeeker}
              />

            ) : (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Job Management</h2>
                <div className="space-y-4">
                  {jobs.map((job) => (
                    <div key={job.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-gray-900 dark:text-white">{job.title}</h3>
                            {job.is_featured && (
                              <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                            )}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{job.company?.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                            Posted {new Date(job.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleToggleFeatured(job.id, job.is_featured)}
                            className={`p-2 rounded transition-colors ${
                              job.is_featured
                                ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                            }`}
                            title={job.is_featured ? 'Remove featured' : 'Make featured'}
                          >
                            <Star className="h-5 w-5" />
                          </button>
                          <button
                            onClick={() => handleDeleteJob(job.id)}
                            className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                            title="Delete job"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showPlanModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              {editingPlan ? 'Edit Plan' : 'Create Plan'}
            </h3>
            <form onSubmit={handleSavePlan} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Plan Name *
                </label>
                <input
                  type="text"
                  required
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Price (USD) *
                  </label>
                  <input
                    type="number"
                    required
                    value={planForm.price}
                    onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Duration (days) *
                  </label>
                  <input
                    type="number"
                    required
                    value={planForm.duration_days}
                    onChange={(e) => setPlanForm({ ...planForm, duration_days: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Job Posts Limit *
                  </label>
                  <input
                    type="number"
                    required
                    value={planForm.job_posts_limit}
                    onChange={(e) => setPlanForm({ ...planForm, job_posts_limit: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="-1 for unlimited"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Featured Jobs *
                  </label>
                  <input
                    type="number"
                    required
                    value={planForm.featured_jobs_limit}
                    onChange={(e) => setPlanForm({ ...planForm, featured_jobs_limit: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={planForm.is_active}
                  onChange={(e) => setPlanForm({ ...planForm, is_active: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  Active
                </label>
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowPlanModal(false);
                    setEditingPlan(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  {editingPlan ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
