import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { Mail, Star, Clock, Award, ArrowLeft, AlertCircle, Phone, MapPin, Globe, Info, Briefcase } from 'lucide-react';

interface SeekerData {
  id: string;
  fullName: string;
  email: string;
  skills: Array<{ name: string; rate: number; years?: number }>;
  phone?: string;
  bio?: string;
  workingAreas: string[];
  availability: string;
  languages: string[];
}

const AVAILABILITY_LABELS: Record<string, string> = {
  'full-time': 'Full-Time',
  'part-time': 'Part-Time',
  'weekends': 'Weekends Only',
  'on-call': 'On-Call / As Needed',
  'contract': 'Contract / Project-Based',
};

export function SeekerProfile() {
  const { seekerId } = useParams<{ seekerId: string }>();
  const [seeker, setSeeker] = useState<SeekerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!seekerId) return;
    (async () => {
      const { data: approval } = await supabase
        .from('seeker_approvals')
        .select('user_id, status, profiles!inner(id, full_name, email)')
        .eq('user_id', seekerId)
        .eq('status', 'approved')
        .maybeSingle();

      if (!approval) {
        setError('This profile is not available.');
        setLoading(false);
        return;
      }

      const [{ data: skills }, { data: sp }] = await Promise.all([
        supabase
          .from('seeker_skills')
          .select('hourly_rate, experience_years, skill_categories!inner(name)')
          .eq('user_id', seekerId),
        supabase
          .from('seeker_profiles')
          .select('phone, bio, working_areas, availability, languages')
          .eq('id', seekerId)
          .maybeSingle(),
      ]);

      setSeeker({
        id: approval.user_id,
        fullName: (approval as any).profiles.full_name,
        email: (approval as any).profiles.email,
        skills: (skills || []).map((s: any) => ({
          name: s.skill_categories.name,
          rate: s.hourly_rate,
          years: s.experience_years,
        })),
        phone: sp?.phone,
        bio: sp?.bio,
        workingAreas: sp?.working_areas || [],
        availability: sp?.availability || 'full-time',
        languages: sp?.languages || [],
      });
      setLoading(false);
    })();
  }, [seekerId]);

  const avgRate = seeker?.skills.length
    ? seeker.skills.reduce((sum, s) => sum + Number(s.rate), 0) / seeker.skills.length
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-[#1E293B]">
      <PublicNavbar />

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-[#00B8D4] mb-6 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        {loading && (
          <div className="flex items-center justify-center py-24">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#00B8D4]" />
          </div>
        )}

        {!loading && error && (
          <div className="flex items-start gap-3 p-5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {seeker && (
          <div className="bg-white dark:bg-[#334155] rounded-2xl shadow-lg overflow-hidden">
            {/* Hero */}
            <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] px-8 py-12">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[#00B8D4] to-[#0097B2] flex items-center justify-center shadow-lg flex-shrink-0">
                  <span className="text-white font-bold text-4xl">{seeker.fullName.charAt(0).toUpperCase()}</span>
                </div>
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-white mb-2">{seeker.fullName}</h1>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
                      <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                      <span className="text-sm text-white font-medium">Verified Professional</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-[#84CC16]/20 px-3 py-1 rounded-full">
                      <Clock className="h-4 w-4 text-[#84CC16]" />
                      <span className="text-sm text-[#84CC16] font-medium">
                        {AVAILABILITY_LABELS[seeker.availability] ?? seeker.availability}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 space-y-8">
              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-[#1E293B] rounded-xl text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-medium mb-1">Skills</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{seeker.skills.length}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-[#1E293B] rounded-xl text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-medium mb-1">Avg. Rate</p>
                  <p className="text-2xl font-bold text-[#00B8D4]">${avgRate.toFixed(0)}<span className="text-sm font-normal text-gray-400">/hr</span></p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-[#1E293B] rounded-xl text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-medium mb-1">Areas</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{seeker.workingAreas.length}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-[#1E293B] rounded-xl text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-medium mb-1">Status</p>
                  <div className="flex items-center justify-center gap-1.5 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-[#84CC16]" />
                    <p className="font-bold text-[#84CC16] text-sm">Active</p>
                  </div>
                </div>
              </div>

              {/* Bio */}
              {seeker.bio && (
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white mb-3">
                    <Info className="h-5 w-5 text-[#00B8D4]" /> About
                  </h2>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{seeker.bio}</p>
                </div>
              )}

              {/* Skills */}
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white mb-4">
                  <Award className="h-5 w-5 text-[#00B8D4]" /> Skills & Hourly Rates
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {seeker.skills.map((skill, i) => (
                    <div key={i} className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-xl hover:border-[#00B8D4] transition-colors group">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white group-hover:text-[#00B8D4] transition-colors">{skill.name}</p>
                        {skill.years && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{skill.years} yrs experience</p>}
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-[#00B8D4]">${Number(skill.rate).toFixed(2)}</p>
                        <p className="text-xs text-gray-400">/hour</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Working Areas */}
              {seeker.workingAreas.length > 0 && (
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white mb-3">
                    <MapPin className="h-5 w-5 text-[#00B8D4]" /> Interested Working Areas
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {seeker.workingAreas.map(area => (
                      <span key={area} className="px-3 py-1.5 bg-[#00B8D4]/10 text-[#00B8D4] border border-[#00B8D4]/30 rounded-full text-sm font-semibold">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Availability */}
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white mb-3">
                  <Briefcase className="h-5 w-5 text-[#00B8D4]" /> Availability
                </h2>
                <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#84CC16]/10 text-[#84CC16] border border-[#84CC16]/30 rounded-full font-semibold">
                  <div className="w-2 h-2 rounded-full bg-[#84CC16]" />
                  {AVAILABILITY_LABELS[seeker.availability] ?? seeker.availability}
                </span>
              </div>

              {/* Languages */}
              {seeker.languages.length > 0 && (
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white mb-3">
                    <Globe className="h-5 w-5 text-[#00B8D4]" /> Languages
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {seeker.languages.map(lang => (
                      <span key={lang} className="px-3 py-1.5 bg-gray-50 dark:bg-[#1E293B] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-full text-sm font-medium">
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact */}
              <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
                <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white mb-4">
                  <Mail className="h-5 w-5 text-[#00B8D4]" /> Contact
                </h2>
                <div className="flex flex-wrap gap-3">
                  <a href={`mailto:${seeker.email}`}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-gray-50 dark:bg-[#1E293B] border border-gray-200 dark:border-gray-700 rounded-xl hover:border-[#00B8D4] hover:text-[#00B8D4] transition-colors text-gray-700 dark:text-gray-300 text-sm">
                    <Mail className="h-4 w-4" /> {seeker.email}
                  </a>
                  {seeker.phone && (
                    <a href={`tel:${seeker.phone}`}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-gray-50 dark:bg-[#1E293B] border border-gray-200 dark:border-gray-700 rounded-xl hover:border-[#00B8D4] hover:text-[#00B8D4] transition-colors text-gray-700 dark:text-gray-300 text-sm">
                      <Phone className="h-4 w-4" /> {seeker.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <PublicFooter />
    </div>
  );
}
