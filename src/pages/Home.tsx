import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, MapPin, Briefcase, Clock, DollarSign, Building2, Star, Zap,
  UserCheck, Globe, ChevronRight, X, FolderOpen, Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Job } from '../types/database';
import { useAuth } from '../contexts/AuthContext';

interface Seeker {
  id: string;
  fullName: string;
  skills: Array<{ name: string; rate: number }>;
  workingAreas: string[];
  availability: string;
}

interface JobCategory {
  id: string;
  name: string;
  description: string;
  jobCount: number;
}

interface SkillCategory {
  id: string;
  name: string;
  seekerCount: number;
}

const CATEGORY_COLORS = [
  'from-sky-500 to-cyan-500',
  'from-emerald-500 to-teal-500',
  'from-orange-500 to-amber-500',
  'from-rose-500 to-pink-500',
  'from-blue-500 to-indigo-500',
  'from-violet-500 to-purple-500',
  'from-lime-500 to-green-500',
  'from-red-500 to-orange-500',
  'from-teal-500 to-emerald-500',
  'from-fuchsia-500 to-rose-500',
];

export function Home() {
  const [jobs, setJobs] = useState<(Job & { company?: any })[]>([]);
  const [seekers, setSeekers] = useState<Seeker[]>([]);
  const [allSeekers, setAllSeekers] = useState<Seeker[]>([]);
  const [jobCategories, setJobCategories] = useState<JobCategory[]>([]);
  const [skillCategories, setSkillCategories] = useState<SkillCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [seekersLoading, setSeekersLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [activeJobCategory, setActiveJobCategory] = useState<string | null>(null);
  const [activeSkillCategory, setActiveSkillCategory] = useState<string | null>(null);
  const { profile } = useAuth();

  useEffect(() => {
    loadJobCategories();
    loadAllJobs();
    loadSkillCategories();
    loadAllApprovedSeekers();
  }, []);

  const loadJobCategories = async () => {
    const { data: cats } = await supabase
      .from('job_categories')
      .select('id, name, description')
      .eq('is_active', true)
      .order('name');

    if (!cats) return;

    const { data: jobs } = await supabase
      .from('jobs')
      .select('category')
      .eq('status', 'active');

    const countMap: Record<string, number> = {};
    (jobs || []).forEach((j: any) => {
      if (j.category) countMap[j.category] = (countMap[j.category] ?? 0) + 1;
    });

    setJobCategories(
      cats.map(cat => ({ ...cat, jobCount: countMap[cat.name] ?? 0 }))
    );
  };

  const loadSkillCategories = async () => {
    const { data: cats } = await supabase
      .from('skill_categories')
      .select('id, name')
      .order('name');

    if (!cats) return;

    const { data: skills } = await supabase
      .from('seeker_skills')
      .select('user_id, skill_categories!inner(name)');

    const countMap: Record<string, Set<string>> = {};
    (skills || []).forEach((s: any) => {
      const name = s.skill_categories.name;
      if (!countMap[name]) countMap[name] = new Set();
      countMap[name].add(s.user_id);
    });

    const enriched = cats.map(cat => ({
      ...cat,
      seekerCount: countMap[cat.name]?.size ?? 0,
    })).filter(c => c.seekerCount > 0);

    setSkillCategories(enriched);
  };

  const loadAllJobs = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('jobs')
      .select('*, company:companies(*)')
      .eq('status', 'active')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50);
    setJobs(data || []);
    setLoading(false);
  };

  const loadAllApprovedSeekers = async () => {
    setSeekersLoading(true);
    const { data: approvals } = await supabase
      .from('seeker_approvals')
      .select('user_id')
      .eq('status', 'approved')
      .limit(50);

    if (!approvals || approvals.length === 0) {
      setSeekersLoading(false);
      return;
    }

    const enriched = await Promise.all(
      approvals.map(async (row: any) => {
        const [{ data: prof }, { data: skills }, { data: sp }] = await Promise.all([
          supabase.from('profiles').select('full_name').eq('id', row.user_id).maybeSingle(),
          supabase.from('seeker_skills').select('hourly_rate, skill_categories!inner(name)').eq('user_id', row.user_id),
          supabase.from('seeker_profiles').select('working_areas, availability').eq('id', row.user_id).maybeSingle(),
        ]);
        return {
          id: row.user_id,
          fullName: prof?.full_name ?? 'Unknown',
          skills: (skills || []).map((s: any) => ({ name: s.skill_categories.name, rate: s.hourly_rate })),
          workingAreas: sp?.working_areas ?? [],
          availability: sp?.availability ?? 'full-time',
        };
      })
    );
    setAllSeekers(enriched);
    setSeekers(enriched);
    setSeekersLoading(false);
  };

  const handleSearch = async () => {
    if (!searchKeyword && !searchLocation) {
      loadAllJobs();
      return;
    }
    setLoading(true);
    setActiveJobCategory(null);
    let query = supabase
      .from('jobs')
      .select('*, company:companies(*)')
      .eq('status', 'active');

    if (searchKeyword) query = query.or(`title.ilike.%${searchKeyword}%,description.ilike.%${searchKeyword}%`);
    if (searchLocation) query = query.ilike('location', `%${searchLocation}%`);

    const { data } = await query
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });
    setJobs(data || []);
    setLoading(false);
  };

  const handleJobCategoryClick = (catName: string) => {
    if (activeJobCategory === catName) {
      setActiveJobCategory(null);
    } else {
      setActiveJobCategory(catName);
      setSearchKeyword('');
      setSearchLocation('');
    }
  };

  const handleSkillCategoryClick = (catName: string) => {
    if (activeSkillCategory === catName) {
      setActiveSkillCategory(null);
      setSeekers(allSeekers);
    } else {
      setActiveSkillCategory(catName);
      setSeekers(allSeekers.filter(s => s.skills.some(sk => sk.name === catName)));
    }
  };

  const filteredJobs = activeJobCategory
    ? jobs.filter(j => j.category === activeJobCategory)
    : jobs;

  const displayedJobs = (searchKeyword || searchLocation) ? jobs : filteredJobs;

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return 'Competitive';
    if (min && max) return `$${(min / 1000).toFixed(0)}k - $${(max / 1000).toFixed(0)}k`;
    if (min) return `From $${(min / 1000).toFixed(0)}k`;
    return `Up to $${(max! / 1000).toFixed(0)}k`;
  };

  const getWorkTypeColor = (workType: string) => {
    switch (workType) {
      case 'remote': return 'bg-[#84CC16]/20 text-[#84CC16]';
      case 'hybrid': return 'bg-[#00B8D4]/20 text-[#00B8D4]';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="bg-gradient-to-br from-[#00B8D4] to-[#0097B2] dark:from-gray-900 dark:to-gray-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4">
              Find Your Dream Job Today
            </h1>
            <p className="text-xl text-white/90 max-w-2xl mx-auto">
              Discover thousands of opportunities from top companies worldwide
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Job title or keyword"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Location"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <button
                  onClick={handleSearch}
                  className="w-full py-3 px-6 bg-[#84CC16] hover:bg-[#65A30D] text-white font-medium rounded-lg transition-colors"
                >
                  Search Jobs
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Job Categories */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Browse by Category</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Select a category to filter jobs</p>
            </div>
            {activeJobCategory && (
              <button
                onClick={() => setActiveJobCategory(null)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="h-3.5 w-3.5" /> Clear filter
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {jobCategories.map((cat, i) => {
              const isActive = activeJobCategory === cat.name;
              const color = CATEGORY_COLORS[i % CATEGORY_COLORS.length];
              return (
                <button
                  key={cat.id}
                  onClick={() => handleJobCategoryClick(cat.name)}
                  className={`relative flex flex-col items-center text-center p-4 rounded-xl border-2 transition-all group hover:shadow-md ${
                    isActive
                      ? 'border-transparent shadow-md scale-[1.02]'
                      : 'border-gray-100 dark:border-gray-700 hover:border-transparent'
                  }`}
                >
                  {/* gradient background when active */}
                  <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${color} transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-10'}`} />

                  <div className={`relative w-10 h-10 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center mb-2 shadow-sm transition-transform group-hover:scale-110`}>
                    <FolderOpen className="h-5 w-5 text-white" />
                  </div>
                  <span className={`relative text-xs font-semibold leading-tight mb-1 ${isActive ? 'text-white' : 'text-gray-800 dark:text-gray-200'}`}>
                    {cat.name}
                  </span>
                  <span className={`relative text-xs ${isActive ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'}`}>
                    {cat.jobCount} {cat.jobCount === 1 ? 'job' : 'jobs'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Jobs List */}
      <div className="bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {activeJobCategory
                  ? activeJobCategory
                  : searchKeyword || searchLocation
                  ? 'Search Results'
                  : 'Latest Opportunities'}
              </h2>
              {activeJobCategory && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Jobs in this category</p>
              )}
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700">
              {displayedJobs.length} {displayedJobs.length === 1 ? 'job' : 'jobs'}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
                  <div className="h-12 w-12 bg-gray-200 dark:bg-gray-700 rounded-lg mb-4" />
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded mb-2 w-3/4" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4" />
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayedJobs.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <Briefcase className="h-14 w-14 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">No jobs found</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {activeJobCategory ? `No active jobs in "${activeJobCategory}" yet.` : 'Try adjusting your search criteria.'}
              </p>
              {activeJobCategory && (
                <button onClick={() => setActiveJobCategory(null)} className="mt-4 text-sm text-[#00B8D4] hover:underline">
                  Browse all jobs
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedJobs.map((job) => (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className={`bg-white dark:bg-gray-800 rounded-xl border p-6 hover:shadow-lg transition-all group relative ${
                    job.is_featured
                      ? 'border-[#84CC16] ring-2 ring-[#84CC16]/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-[#00B8D4] dark:hover:border-[#00B8D4]'
                  }`}
                >
                  {job.is_featured && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-[#84CC16]/20 text-[#84CC16] px-2 py-1 rounded-full text-xs font-medium">
                      <Zap className="h-3 w-3 fill-current" />
                      <span>Featured</span>
                    </div>
                  )}
                  <div className="flex items-start space-x-3 mb-4 pr-16">
                    {job.company?.logo_url ? (
                      <img src={job.company.logo_url} alt={job.company.name} className="h-12 w-12 rounded-lg object-cover flex-shrink-0" />
                    ) : (
                      <div className="h-12 w-12 bg-gradient-to-br from-[#00B8D4] to-[#0097B2] rounded-lg flex items-center justify-center flex-shrink-0">
                        <Building2 className="h-6 w-6 text-white" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-[#00B8D4] transition-colors leading-tight">
                        {job.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{job.company?.name}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-4">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <MapPin className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
                      {job.location || 'Remote'}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <DollarSign className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
                      {formatSalary(job.salary_min, job.salary_max)}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Clock className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
                      {new Date(job.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getWorkTypeColor(job.work_type)}`}>
                      {job.work_type}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                      {job.employment_type}
                    </span>
                    {job.category && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#00B8D4]/10 text-[#00B8D4]">
                        {job.category}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Available to Hire */}
      <div className="bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-1.5 h-7 bg-[#84CC16] rounded-full" />
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Available to Hire</h2>
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-sm ml-4">Browse by skill to find verified workers</p>
            </div>
            {activeSkillCategory && (
              <button
                onClick={() => { setActiveSkillCategory(null); setSeekers(allSeekers); }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 bg-gray-100 dark:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="h-3.5 w-3.5" /> Clear filter
              </button>
            )}
          </div>

          {/* Skill category pills */}
          {skillCategories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              {skillCategories.map((cat) => {
                const isActive = activeSkillCategory === cat.name;
                return (
                  <button
                    key={cat.id}
                    onClick={() => handleSkillCategoryClick(cat.name)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                      isActive
                        ? 'bg-[#84CC16] border-[#84CC16] text-white shadow-md'
                        : 'border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-[#84CC16] hover:text-[#84CC16] dark:hover:text-[#84CC16] bg-white dark:bg-gray-800'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    {cat.name}
                    <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
                      {cat.seekerCount}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {seekersLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="rounded-xl border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
                  <div className="flex gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-gray-700" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-lg" />
                    <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          ) : seekers.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
              <UserCheck className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {activeSkillCategory ? `No available workers in "${activeSkillCategory}".` : 'No approved workers available yet.'}
              </p>
              {activeSkillCategory && (
                <button onClick={() => { setActiveSkillCategory(null); setSeekers(allSeekers); }} className="mt-3 text-sm text-[#84CC16] hover:underline">
                  Browse all workers
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {activeSkillCategory ? `Workers skilled in "${activeSkillCategory}"` : 'All verified workers'}
                </p>
                <div className="flex items-center gap-2 bg-[#84CC16]/10 px-3 py-1.5 rounded-full">
                  <UserCheck className="h-4 w-4 text-[#84CC16]" />
                  <span className="text-sm font-semibold text-[#84CC16]">{seekers.length} Available</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {seekers.map(seeker => (
                  <Link key={seeker.id} to={`/seeker/${seeker.id}`}
                    className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-[#84CC16] hover:shadow-lg transition-all p-6 group flex flex-col">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00B8D4] to-[#0097B2] flex items-center justify-center shadow-md flex-shrink-0">
                        <span className="text-white font-bold text-lg">{seeker.fullName.charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="flex items-center gap-1 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-lg">
                        <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs font-semibold text-yellow-700 dark:text-yellow-400">Verified</span>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1 group-hover:text-[#84CC16] transition-colors">{seeker.fullName}</h3>

                    <span className="inline-flex items-center gap-1.5 mb-3 text-xs font-semibold text-[#84CC16]">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#84CC16]" />
                      {seeker.availability === 'full-time' ? 'Full-Time Available' :
                       seeker.availability === 'part-time' ? 'Part-Time Available' :
                       seeker.availability === 'weekends' ? 'Weekends Only' :
                       seeker.availability === 'on-call' ? 'On-Call' : 'Contract-Based'}
                    </span>

                    <div className="space-y-1.5 mb-3 flex-1">
                      {seeker.skills
                        .filter(sk => !activeSkillCategory || sk.name === activeSkillCategory)
                        .slice(0, 2)
                        .map((skill, i) => (
                          <div key={i} className="flex items-center justify-between text-sm px-3 py-1.5 bg-gray-50 dark:bg-gray-700 rounded-lg">
                            <span className="text-gray-700 dark:text-gray-300 font-medium">{skill.name}</span>
                            <span className="text-[#00B8D4] font-bold">${Number(skill.rate).toFixed(2)}/hr</span>
                          </div>
                        ))}
                      {seeker.skills.length === 0 && (
                        <p className="text-xs text-gray-400 italic px-3">No skills listed</p>
                      )}
                      {seeker.skills.filter(sk => !activeSkillCategory || sk.name === activeSkillCategory).length > 2 && (
                        <p className="text-xs text-gray-400 dark:text-gray-500 px-3">
                          +{seeker.skills.filter(sk => !activeSkillCategory || sk.name === activeSkillCategory).length - 2} more
                        </p>
                      )}
                    </div>

                    {seeker.workingAreas.length > 0 && (
                      <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                        <Globe className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {seeker.workingAreas.slice(0, 2).join(', ')}
                          {seeker.workingAreas.length > 2 && ` +${seeker.workingAreas.length - 2}`}
                        </span>
                      </div>
                    )}

                    <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#84CC16]" />
                        <span>{seeker.skills.length} skill{seeker.skills.length !== 1 ? 's' : ''}</span>
                      </div>
                      <span className="flex items-center gap-1 text-[#00B8D4] font-medium group-hover:gap-2 transition-all">
                        View profile <ChevronRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
