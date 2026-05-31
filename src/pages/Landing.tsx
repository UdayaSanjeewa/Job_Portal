import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, Search, MapPin, ChevronLeft, ChevronRight, Bookmark, Star, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';

interface Job {
  id: string;
  title: string;
  location: string;
  employment_type: string;
  created_at: string;
  company_name: string;
  company_logo: string | null;
}

interface Seeker {
  id: string;
  fullName: string;
  skills: Array<{ name: string; rate: number }>;
  workingAreas: string[];
  availability: string;
}

export function Landing() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [seekers, setSeekers] = useState<Seeker[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [location, setLocation] = useState('All Locations');

  useEffect(() => {
    fetchJobs();
    fetchApprovedSeekers();
  }, []);

  const fetchJobs = async () => {
    const { data } = await supabase
      .from('jobs')
      .select('id, title, location, employment_type, created_at, company:companies(name, logo_url)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(6);

    if (data) {
      setJobs(data.map((job: any) => ({
        id: job.id,
        title: job.title,
        location: job.location,
        employment_type: job.employment_type,
        created_at: job.created_at,
        company_name: job.company?.name || 'Unknown Company',
        company_logo: job.company?.logo_url || null,
      })));
    }
  };

  const fetchApprovedSeekers = async () => {
    const { data: approvals } = await supabase
      .from('seeker_approvals')
      .select('user_id')
      .eq('status', 'approved')
      .limit(6);

    if (!approvals || approvals.length === 0) return;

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
    setSeekers(enriched);
  };

  const getDaysLeft = (createdAt: string) => {
    const diff = 30 - Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000);
    return Math.max(diff, 0);
  };

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.append('q', searchQuery);
    if (category !== 'All Categories') params.append('category', category);
    if (location !== 'All Locations') params.append('location', location);
    navigate(`/home?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#1E293B]">
      <PublicNavbar />

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-[#00B8D4] via-[#0097B2] to-[#00B8D4] pt-24 pb-32 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" viewBox="0 0 1440 450" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="50" y="200" width="40" height="150" fill="#0D4A5F" opacity="0.6" />
            <rect x="100" y="150" width="50" height="200" fill="#0D4A5F" opacity="0.7" />
            <rect x="160" y="180" width="35" height="170" fill="#0D4A5F" opacity="0.5" />
            <rect x="220" y="120" width="60" height="230" fill="#0D4A5F" opacity="0.8" />
            <rect x="290" y="140" width="45" height="210" fill="#0D4A5F" opacity="0.6" />
            <rect x="850" y="180" width="55" height="170" fill="#0D4A5F" opacity="0.7" />
            <rect x="1200" y="140" width="38" height="210" fill="#0D4A5F" opacity="0.7" />
            <circle cx="130" cy="330" r="15" fill="#84CC16" opacity="0.8" />
            <circle cx="1320" cy="330" r="18" fill="#84CC16" opacity="0.8" />
          </svg>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">Give your Career a Jumpstart</h1>
            <p className="text-lg text-white/90 max-w-4xl mx-auto leading-relaxed">
              JobPortal is Sri Lanka's premier Job Board — trusted by over 10,000 organizations with a proven track record of connecting talent with opportunity.
            </p>
          </div>
          <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-2xl p-2">
            <div className="flex flex-col md:flex-row gap-2">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="I'm looking for...  (Eg : Job title, Position, Company)"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full px-6 py-4 text-gray-700 placeholder-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00B8D4]"
                />
              </div>
              <select value={category} onChange={e => setCategory(e.target.value)}
                className="md:w-48 px-6 py-4 text-gray-700 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#00B8D4] appearance-none cursor-pointer">
                <option>All Categories</option>
                <option>Technology</option><option>Finance</option><option>Healthcare</option><option>Education</option>
              </select>
              <select value={location} onChange={e => setLocation(e.target.value)}
                className="md:w-48 px-6 py-4 text-gray-700 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#00B8D4] appearance-none cursor-pointer">
                <option>All Locations</option>
                <option>Colombo</option><option>Kandy</option><option>Galle</option><option>Jaffna</option>
              </select>
              <button onClick={handleSearch}
                className="px-8 py-4 bg-[#84CC16] hover:bg-[#65A30D] text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2">
                <span>SEARCH</span><Search className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="py-16 bg-gray-50 dark:bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-6">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Featured Jobs</h2>
              <div className="flex items-center gap-3">
                <span className="text-gray-600 dark:text-gray-400 font-medium">Sort by</span>
                <select className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00B8D4] bg-white dark:bg-[#334155] text-gray-900 dark:text-white">
                  <option>Default</option><option>Latest</option><option>Salary</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                <ChevronLeft className="h-6 w-6 text-gray-600 dark:text-gray-400" />
              </button>
              <button className="p-2 rounded-full bg-[#00B8D4] hover:bg-[#0097B2] transition-colors">
                <ChevronRight className="h-6 w-6 text-white" />
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map(job => (
              <Link key={job.id} to={`/job/${job.id}`}
                className="bg-white dark:bg-[#334155] rounded-xl border border-gray-200 dark:border-gray-700 hover:border-[#00B8D4] hover:shadow-lg transition-all p-6 group">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 rounded-lg flex items-center justify-center">
                    {job.company_logo
                      ? <img src={job.company_logo} alt={job.company_name} className="w-12 h-12 object-contain" />
                      : <Briefcase className="h-8 w-8 text-gray-400" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full text-xs font-medium text-gray-600 dark:text-gray-300 flex items-center gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full" />
                      <span>{getDaysLeft(job.created_at)} days left</span>
                    </div>
                    <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                      <Bookmark className="h-5 w-5 text-gray-400" />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 group-hover:text-[#00B8D4] transition-colors line-clamp-2">{job.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">{job.company_name}</p>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400"><MapPin className="h-4 w-4" /><span>{job.location}</span></div>
                  <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400"><Briefcase className="h-4 w-4" /><span className="capitalize">{job.employment_type}</span></div>
                </div>
              </Link>
            ))}
          </div>
          {jobs.length === 0 && (
            <p className="text-center py-12 text-gray-500 dark:text-gray-400 text-lg">No jobs available at the moment. Check back soon!</p>
          )}
        </div>
      </section>

      {/* Available To Hire */}
      {seekers.length > 0 && (
        <section className="py-16 bg-white dark:bg-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-2 h-8 bg-[#84CC16] rounded-full" />
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Available To Hire</h2>
              </div>
              <p className="text-gray-600 dark:text-gray-400 ml-5">Verified skilled professionals ready to work — hire by the hour</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {seekers.map(seeker => (
                <Link key={seeker.id} to={`/seeker/${seeker.id}`}
                  className="bg-white dark:bg-[#334155] rounded-xl border border-gray-200 dark:border-gray-700 hover:border-[#84CC16] hover:shadow-lg transition-all p-6 group flex flex-col">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#00B8D4] to-[#0097B2] flex items-center justify-center shadow-md flex-shrink-0">
                      <span className="text-white font-bold text-xl">{seeker.fullName.charAt(0).toUpperCase()}</span>
                    </div>
                    <div className="flex items-center gap-1 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-lg">
                      <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
                      <span className="text-xs font-semibold text-yellow-700 dark:text-yellow-400">Verified</span>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 group-hover:text-[#84CC16] transition-colors">{seeker.fullName}</h3>

                  {/* Availability badge */}
                  <span className="inline-flex items-center gap-1.5 mb-3 text-xs font-semibold text-[#84CC16]">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#84CC16]" />
                    {seeker.availability === 'full-time' ? 'Full-Time Available' :
                     seeker.availability === 'part-time' ? 'Part-Time Available' :
                     seeker.availability === 'weekends' ? 'Weekends Only' :
                     seeker.availability === 'on-call' ? 'On-Call' : 'Contract-Based'}
                  </span>

                  {/* Skills */}
                  <div className="space-y-1.5 mb-3 flex-1">
                    {seeker.skills.slice(0, 2).map((skill, i) => (
                      <div key={i} className="flex items-center justify-between text-sm px-3 py-1.5 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-700 dark:text-gray-300 font-medium">{skill.name}</span>
                        <span className="text-[#00B8D4] font-bold">${Number(skill.rate).toFixed(2)}/hr</span>
                      </div>
                    ))}
                    {seeker.skills.length > 2 && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 px-3">+{seeker.skills.length - 2} more skill{seeker.skills.length - 2 !== 1 ? 's' : ''}</p>
                    )}
                  </div>

                  {/* Working areas */}
                  {seeker.workingAreas.length > 0 && (
                    <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                      <MapPin className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {seeker.workingAreas.slice(0, 2).join(', ')}
                        {seeker.workingAreas.length > 2 && ` +${seeker.workingAreas.length - 2}`}
                      </span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Clock className="h-3.5 w-3.5 text-[#84CC16]" />
                    <span>{seeker.skills.length} skill{seeker.skills.length !== 1 ? 's' : ''} · Available now</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <PublicFooter />
    </div>
  );
}
