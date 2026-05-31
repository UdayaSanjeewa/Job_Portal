import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, Mail, Lock, User, AlertCircle, CircleUser as UserCircle, Building2, ChevronRight, Clock, Phone, Globe, MapPin, Info, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { SkillSelector, type SkillEntry } from '../components/SkillSelector';
import { supabase } from '../lib/supabase';

const WORKING_AREAS = [
  'Colombo', 'Kandy', 'Galle', 'Jaffna', 'Negombo', 'Matara',
  'Kurunegala', 'Ratnapura', 'Anuradhapura', 'Badulla', 'Remote', 'Anywhere in Sri Lanka',
];

const AVAILABILITY_OPTIONS = [
  { value: 'full-time', label: 'Full-Time' },
  { value: 'part-time', label: 'Part-Time' },
  { value: 'weekends', label: 'Weekends Only' },
  { value: 'on-call', label: 'On-Call / As Needed' },
  { value: 'contract', label: 'Contract / Project-Based' },
];

const LANGUAGES = ['English', 'Sinhala', 'Tamil', 'French', 'German', 'Arabic', 'Hindi'];

export function Signup() {
  const [step, setStep] = useState<1 | 2 | 'done'>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'candidate' | 'recruiter'>('candidate');

  const [skills, setSkills] = useState<SkillEntry[]>([]);
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [workingAreas, setWorkingAreas] = useState<string[]>([]);
  const [availability, setAvailability] = useState('full-time');
  const [languages, setLanguages] = useState<string[]>([]);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp, signOut } = useAuth();
  const navigate = useNavigate();

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void) => {
    setter(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (role === 'candidate') { setStep(2); } else { handleSubmit(); }
  };

  const handleSubmit = async () => {
    if (role === 'candidate' && skills.length === 0) {
      setError('Please add at least one skill');
      return;
    }
    if (role === 'candidate' && workingAreas.length === 0) {
      setError('Please select at least one working area');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { userId } = await signUp(email, password, fullName, role);

      if (role === 'candidate' && userId) {
        // Get the fresh session token that supabase.auth.signUp established
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;

        if (!token) throw new Error('Session not established. Please try again.');

        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/seeker-register`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
              Apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({
              skills: skills.map(s => ({
                categoryId: s.categoryId,
                hourlyRate: s.hourlyRate,
                experienceYears: s.experienceYears ?? null,
              })),
              profile: {
                phone: phone.trim() || null,
                bio: bio.trim() || null,
                workingAreas,
                availability,
                languages,
              },
            }),
          }
        );

        const result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Failed to save seeker data');

        // Sign out the candidate — they cannot access the app until admin approves.
        // This also prevents HomeRouter from redirecting them to /jobs.
        await signOut();
        setStep('done');
        return;
      }

      // Recruiters go straight in
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'pl-10 w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent bg-white dark:bg-[#475569] dark:text-white transition-colors placeholder:text-gray-400 dark:placeholder:text-gray-400 text-sm';
  const labelCls = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-[#1E293B]">
      <PublicNavbar />

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          <div className="bg-white dark:bg-[#334155] rounded-2xl shadow-2xl overflow-hidden">

            {/* Header */}
            <div className="bg-gradient-to-r from-[#0F172A] to-[#1E293B] px-8 pt-8 pb-6 text-center">
              <div className="flex justify-center mb-3">
                <div className="w-14 h-14 bg-[#00B8D4]/20 rounded-xl flex items-center justify-center">
                  <Briefcase className="h-8 w-8 text-[#00B8D4]" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-white">
                {step === 'done' ? 'Registration Submitted!' : 'Create Account'}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {step === 'done' ? 'Your profile is pending admin review' : 'Join our platform and start your journey'}
              </p>

              {role === 'candidate' && step !== 'done' && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step === 1 ? 'bg-[#00B8D4] text-white' : 'bg-[#84CC16] text-white'}`}>1</div>
                  <div className={`h-0.5 w-12 transition-colors ${step === 2 ? 'bg-[#84CC16]' : 'bg-gray-600'}`} />
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step === 2 ? 'bg-[#00B8D4] text-white' : 'bg-gray-700 text-gray-400'}`}>2</div>
                </div>
              )}
            </div>

            <div className="px-8 py-6">
              {error && (
                <div className="mb-5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 flex items-start gap-3">
                  <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}

              {/* ── SUCCESS ── */}
              {step === 'done' && (
                <div className="text-center space-y-5 py-4">
                  <div className="flex justify-center">
                    <div className="w-20 h-20 rounded-full bg-[#84CC16]/20 flex items-center justify-center">
                      <CheckCircle className="h-10 w-10 text-[#84CC16]" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">You're registered!</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                      Your profile has been submitted for admin review. Once approved, you will appear in the <strong className="text-gray-900 dark:text-white">Available to Hire</strong> section on the home page.
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      You can still <Link to="/login" className="text-[#00B8D4] font-semibold hover:underline">log in</Link> at any time.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/')}
                    className="w-full py-3 text-sm font-semibold text-white bg-[#00B8D4] hover:bg-[#0097B2] rounded-lg transition-colors"
                  >
                    Go to Home Page
                  </button>
                </div>
              )}

              {/* ── STEP 1 ── */}
              {step === 1 && (
                <form onSubmit={handleStep1} className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">I am a</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => setRole('candidate')}
                        className={`flex flex-col items-center py-4 px-3 border-2 rounded-xl transition-all ${role === 'candidate' ? 'border-[#84CC16] bg-[#84CC16]/10' : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'}`}>
                        <UserCircle className={`h-7 w-7 mb-1.5 ${role === 'candidate' ? 'text-[#84CC16]' : 'text-gray-400'}`} />
                        <span className={`text-sm font-semibold ${role === 'candidate' ? 'text-[#84CC16]' : 'text-gray-700 dark:text-gray-300'}`}>Candidate</span>
                      </button>
                      <button type="button" onClick={() => setRole('recruiter')}
                        className={`flex flex-col items-center py-4 px-3 border-2 rounded-xl transition-all ${role === 'recruiter' ? 'border-[#00B8D4] bg-[#00B8D4]/10' : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'}`}>
                        <Building2 className={`h-7 w-7 mb-1.5 ${role === 'recruiter' ? 'text-[#00B8D4]' : 'text-gray-400'}`} />
                        <span className={`text-sm font-semibold ${role === 'recruiter' ? 'text-[#00B8D4]' : 'text-gray-700 dark:text-gray-300'}`}>Recruiter</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="fullName" className={labelCls}>Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input id="fullName" type="text" value={fullName} onChange={e => setFullName(e.target.value)} required placeholder="John Doe" className={inputCls} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className={labelCls}>Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" className={inputCls} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className={labelCls}>Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" className={inputCls} />
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">At least 6 characters</p>
                  </div>

                  <button type="submit"
                    className="w-full flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white bg-[#00B8D4] hover:bg-[#0097B2] rounded-lg transition-colors">
                    {role === 'candidate' ? (<><span>Next: Your Profile</span><ChevronRight className="h-4 w-4" /></>) : <span>Create Account</span>}
                  </button>
                </form>
              )}

              {/* ── STEP 2 ── */}
              {step === 2 && (
                <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
                  <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <Clock className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      After registration, an admin reviews your profile. Once approved you'll appear in <strong>Available to Hire</strong>.
                    </p>
                  </div>

                  <SkillSelector skills={skills} onChange={setSkills} />

                  <hr className="border-gray-200 dark:border-gray-700" />

                  <div>
                    <label htmlFor="bio" className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      <Info className="h-4 w-4 text-[#00B8D4]" /> About You
                    </label>
                    <textarea id="bio" rows={3} value={bio} onChange={e => setBio(e.target.value)}
                      placeholder="Briefly describe your background, experience, and what makes you stand out..."
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#475569] dark:text-white text-sm focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent resize-none placeholder:text-gray-400 dark:placeholder:text-gray-400" />
                  </div>

                  <div>
                    <label htmlFor="phone" className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      <Phone className="h-4 w-4 text-[#00B8D4]" /> Phone Number <span className="text-xs font-normal text-gray-400">(optional)</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input id="phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                        placeholder="+94 77 123 4567"
                        className="pl-10 w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#475569] dark:text-white text-sm focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent placeholder:text-gray-400 dark:placeholder:text-gray-400" />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      <MapPin className="h-4 w-4 text-[#00B8D4]" /> Interested Working Areas *
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Select all locations you're willing to work in</p>
                    <div className="flex flex-wrap gap-2">
                      {WORKING_AREAS.map(area => (
                        <button key={area} type="button" onClick={() => toggleItem(workingAreas, area, setWorkingAreas)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-full border-2 transition-all ${
                            workingAreas.includes(area)
                              ? 'border-[#00B8D4] bg-[#00B8D4] text-white'
                              : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-[#00B8D4] hover:text-[#00B8D4]'
                          }`}>
                          {area}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      <Clock className="h-4 w-4 text-[#00B8D4]" /> Availability
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {AVAILABILITY_OPTIONS.map(opt => (
                        <button key={opt.value} type="button" onClick={() => setAvailability(opt.value)}
                          className={`flex items-center gap-3 px-4 py-3 border-2 rounded-xl text-sm font-medium transition-all text-left ${
                            availability === opt.value
                              ? 'border-[#84CC16] bg-[#84CC16]/10 text-[#84CC16]'
                              : 'border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-500'
                          }`}>
                          <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${availability === opt.value ? 'border-[#84CC16] bg-[#84CC16]' : 'border-gray-300 dark:border-gray-600'}`}>
                            {availability === opt.value && <div className="w-2 h-2 rounded-full bg-white" />}
                          </div>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      <Globe className="h-4 w-4 text-[#00B8D4]" /> Languages Spoken
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {LANGUAGES.map(lang => (
                        <button key={lang} type="button" onClick={() => toggleItem(languages, lang, setLanguages)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-full border-2 transition-all ${
                            languages.includes(lang)
                              ? 'border-[#84CC16] bg-[#84CC16] text-white'
                              : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-[#84CC16] hover:text-[#84CC16]'
                          }`}>
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => { setStep(1); setError(''); }}
                      className="flex-1 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      Back
                    </button>
                    <button type="button" onClick={handleSubmit}
                      disabled={loading || skills.length === 0 || workingAreas.length === 0}
                      className="flex-1 py-3 text-sm font-semibold text-white bg-[#00B8D4] hover:bg-[#0097B2] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                      {loading ? 'Submitting...' : 'Submit Registration'}
                    </button>
                  </div>
                </div>
              )}

              {step !== 'done' && (
                <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-400">
                  Already have an account?{' '}
                  <Link to="/login" className="font-semibold text-[#00B8D4] hover:text-[#0097B2]">Sign in</Link>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  );
}
