import { useState, useEffect, useRef } from 'react';
import { User, Mail, Briefcase, MapPin, Link as LinkIcon, Upload, FileText, Download, Trash2, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { CandidateProfile } from '../types/database';
import { uploadResume, deleteResume, listUserResumes, getResumeFileName } from '../lib/storage';

export function Profile() {
  const { profile } = useAuth();
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [resumes, setResumes] = useState<Array<{ name: string; url: string; created_at: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: '',
    bio: '',
    location: '',
    experience_years: 0,
    skills: '',
    linkedin_url: '',
    portfolio_url: '',
    salary_expectation_min: '',
    salary_expectation_max: '',
    remote_preference: 'any' as const,
  });

  useEffect(() => {
    if (profile?.role === 'candidate') {
      loadCandidateProfile();
      loadResumes();
    } else {
      setLoading(false);
    }
  }, [profile]);

  const loadCandidateProfile = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('candidate_profiles')
        .select('*')
        .eq('id', profile.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setCandidateProfile(data);
        setForm({
          title: data.title || '',
          bio: data.bio || '',
          location: data.location || '',
          experience_years: data.experience_years || 0,
          skills: data.skills.join(', '),
          linkedin_url: data.linkedin_url || '',
          portfolio_url: data.portfolio_url || '',
          salary_expectation_min: data.salary_expectation_min?.toString() || '',
          salary_expectation_max: data.salary_expectation_max?.toString() || '',
          remote_preference: data.remote_preference || 'any',
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadResumes = async () => {
    if (!profile) return;

    try {
      const userResumes = await listUserResumes(profile.id);
      setResumes(userResumes);
    } catch (error) {
      console.error('Error loading resumes:', error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a PDF or Word document');
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('File size must be less than 5MB');
      return;
    }

    setUploading(true);
    setUploadSuccess(false);
    try {
      const url = await uploadResume(profile.id, file);

      if (resumes.length === 0) {
        await supabase
          .from('candidate_profiles')
          .update({ resume_url: url })
          .eq('id', profile.id);
      }

      await loadResumes();
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      alert(error.message || 'Failed to upload resume');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResume = async (url: string) => {
    if (!confirm('Are you sure you want to delete this resume?')) return;

    try {
      await deleteResume(url);
      await loadResumes();

      if (candidateProfile?.resume_url === url) {
        const newDefaultUrl = resumes.find(r => r.url !== url)?.url || null;
        await supabase
          .from('candidate_profiles')
          .update({ resume_url: newDefaultUrl })
          .eq('id', profile!.id);
        await loadCandidateProfile();
      }
    } catch (error: any) {
      alert(error.message || 'Failed to delete resume');
    }
  };

  const handleSetDefaultResume = async (url: string) => {
    if (!profile) return;

    try {
      await supabase
        .from('candidate_profiles')
        .update({ resume_url: url })
        .eq('id', profile.id);

      await loadCandidateProfile();
    } catch (error: any) {
      alert(error.message || 'Failed to set default resume');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const skills = form.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const { error } = await supabase
        .from('candidate_profiles')
        .upsert({
          id: profile.id,
          title: form.title,
          bio: form.bio,
          location: form.location,
          experience_years: form.experience_years,
          skills,
          linkedin_url: form.linkedin_url,
          portfolio_url: form.portfolio_url,
          salary_expectation_min: form.salary_expectation_min
            ? parseInt(form.salary_expectation_min)
            : undefined,
          salary_expectation_max: form.salary_expectation_max
            ? parseInt(form.salary_expectation_max)
            : undefined,
          remote_preference: form.remote_preference,
        });

      if (error) throw error;

      await loadCandidateProfile();
      setIsEditing(false);
    } catch (error: any) {
      alert(error.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-800 h-32"></div>

          <div className="px-8 pb-8">
            <div className="flex items-start justify-between -mt-16 mb-6">
              <div className="flex items-end space-x-4">
                <div className="h-24 w-24 bg-white dark:bg-gray-700 rounded-full border-4 border-white dark:border-gray-800 flex items-center justify-center">
                  <User className="h-12 w-12 text-gray-400" />
                </div>
                <div className="pb-2">
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {profile?.full_name}
                  </h1>
                  <p className="text-gray-600 dark:text-gray-400">
                    {candidateProfile?.title || profile?.role}
                  </p>
                </div>
              </div>

              {profile?.role === 'candidate' && (
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="mt-8 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {isEditing ? 'Cancel' : 'Edit Profile'}
                </button>
              )}
            </div>

            {profile?.role === 'candidate' ? (
              isEditing ? (
                <form onSubmit={handleSave} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Professional Title
                    </label>
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      placeholder="e.g., Senior Software Engineer"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Bio
                    </label>
                    <textarea
                      rows={4}
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Tell us about yourself..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        placeholder="City, Country"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        value={form.experience_years}
                        onChange={(e) =>
                          setForm({ ...form, experience_years: parseInt(e.target.value) || 0 })
                        }
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={form.skills}
                      onChange={(e) => setForm({ ...form, skills: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      placeholder="React, TypeScript, Node.js"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Min Salary Expectation
                      </label>
                      <input
                        type="number"
                        value={form.salary_expectation_min}
                        onChange={(e) =>
                          setForm({ ...form, salary_expectation_min: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        placeholder="50000"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Max Salary Expectation
                      </label>
                      <input
                        type="number"
                        value={form.salary_expectation_max}
                        onChange={(e) =>
                          setForm({ ...form, salary_expectation_max: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        placeholder="80000"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Remote Preference
                    </label>
                    <select
                      value={form.remote_preference}
                      onChange={(e) =>
                        setForm({ ...form, remote_preference: e.target.value as any })
                      }
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="any">Any</option>
                      <option value="remote">Remote only</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="onsite">Onsite</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        LinkedIn URL
                      </label>
                      <input
                        type="url"
                        value={form.linkedin_url}
                        onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        placeholder="https://linkedin.com/in/..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Portfolio URL
                      </label>
                      <input
                        type="url"
                        value={form.portfolio_url}
                        onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        placeholder="https://your-portfolio.com"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Profile'}
                  </button>
                </form>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-start space-x-3 text-gray-600 dark:text-gray-400">
                    <Mail className="h-5 w-5 mt-0.5" />
                    <span>{profile?.email}</span>
                  </div>

                  {candidateProfile?.location && (
                    <div className="flex items-start space-x-3 text-gray-600 dark:text-gray-400">
                      <MapPin className="h-5 w-5 mt-0.5" />
                      <span>{candidateProfile.location}</span>
                    </div>
                  )}

                  {candidateProfile?.experience_years !== undefined &&
                    candidateProfile.experience_years > 0 && (
                      <div className="flex items-start space-x-3 text-gray-600 dark:text-gray-400">
                        <Briefcase className="h-5 w-5 mt-0.5" />
                        <span>{candidateProfile.experience_years} years of experience</span>
                      </div>
                    )}

                  {candidateProfile?.bio && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        About
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 whitespace-pre-line">
                        {candidateProfile.bio}
                      </p>
                    </div>
                  )}

                  {candidateProfile?.skills && candidateProfile.skills.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                        Skills
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {candidateProfile.skills.map((skill, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 rounded-full text-sm font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(candidateProfile?.linkedin_url || candidateProfile?.portfolio_url) && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                        Links
                      </h3>
                      <div className="space-y-2">
                        {candidateProfile.linkedin_url && (
                          <a
                            href={candidateProfile.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            <LinkIcon className="h-4 w-4" />
                            <span>LinkedIn Profile</span>
                          </a>
                        )}
                        {candidateProfile.portfolio_url && (
                          <a
                            href={candidateProfile.portfolio_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            <LinkIcon className="h-4 w-4" />
                            <span>Portfolio</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        My Resumes
                      </h3>
                      <label className="cursor-pointer">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={handleFileUpload}
                          className="hidden"
                          disabled={uploading}
                        />
                        <span className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
                          <Upload className="h-4 w-4" />
                          <span>{uploading ? 'Uploading...' : 'Upload Resume'}</span>
                        </span>
                      </label>
                    </div>

                    {uploadSuccess && (
                      <div className="mb-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 flex items-center space-x-2 text-green-700 dark:text-green-400">
                        <CheckCircle className="h-5 w-5" />
                        <span>Resume uploaded successfully!</span>
                      </div>
                    )}

                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                      Upload your resume in PDF or Word format (max 5MB). You can upload multiple versions.
                    </p>

                    {resumes.length === 0 ? (
                      <div className="text-center py-8 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-600 dark:text-gray-400 mb-2">
                          No resumes uploaded yet
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-500">
                          Upload your first resume to get started
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {resumes.map((resume) => {
                          const isDefault = candidateProfile?.resume_url === resume.url;
                          return (
                            <div
                              key={resume.url}
                              className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${
                                isDefault
                                  ? 'border-blue-300 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/10'
                                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                              }`}
                            >
                              <div className="flex items-center space-x-3 flex-1">
                                <FileText className={`h-10 w-10 ${isDefault ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
                                <div>
                                  <p className="font-medium text-gray-900 dark:text-white">
                                    {getResumeFileName(resume.url)}
                                  </p>
                                  <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                                    <span>
                                      Uploaded {new Date(resume.created_at).toLocaleDateString()}
                                    </span>
                                    {isDefault && (
                                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-full text-xs font-medium">
                                        <CheckCircle className="h-3 w-3" />
                                        <span>Default</span>
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                {!isDefault && (
                                  <button
                                    onClick={() => handleSetDefaultResume(resume.url)}
                                    className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                    title="Set as default"
                                  >
                                    <CheckCircle className="h-5 w-5" />
                                  </button>
                                )}
                                <a
                                  href={resume.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                  title="Download"
                                >
                                  <Download className="h-5 w-5" />
                                </a>
                                <button
                                  onClick={() => handleDeleteResume(resume.url)}
                                  className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                  title="Delete"
                                >
                                  <Trash2 className="h-5 w-5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {!candidateProfile?.title &&
                    !candidateProfile?.bio &&
                    (!candidateProfile?.skills || candidateProfile.skills.length === 0) && (
                      <div className="text-center py-12">
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                          Complete your profile to increase your chances of getting hired
                        </p>
                        <button
                          onClick={() => setIsEditing(true)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Complete Profile
                        </button>
                      </div>
                    )}
                </div>
              )
            ) : (
              <div className="space-y-6">
                <div className="flex items-start space-x-3 text-gray-600 dark:text-gray-400">
                  <Mail className="h-5 w-5 mt-0.5" />
                  <span>{profile?.email}</span>
                </div>
                <div className="flex items-start space-x-3 text-gray-600 dark:text-gray-400">
                  <Briefcase className="h-5 w-5 mt-0.5" />
                  <span className="capitalize">{profile?.role}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
