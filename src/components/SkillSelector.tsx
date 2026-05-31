import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export interface SkillEntry {
  categoryId: string;
  categoryName: string;
  hourlyRate: number;
  experienceYears?: number;
}

interface Category {
  id: string;
  name: string;
  description?: string;
}

interface Props {
  skills: SkillEntry[];
  onChange: (skills: SkillEntry[]) => void;
}

export function SkillSelector({ skills, onChange }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [addError, setAddError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('skill_categories')
      .select('id, name, description')
      .order('name')
      .then(({ data }) => {
        setCategories(data || []);
        setLoading(false);
      });
  }, []);

  const handleAdd = () => {
    setAddError('');
    if (!selectedCategoryId) { setAddError('Select a skill category'); return; }
    const rate = parseFloat(hourlyRate);
    if (!hourlyRate || isNaN(rate) || rate < 0) { setAddError('Enter a valid hourly rate'); return; }
    if (skills.some(s => s.categoryId === selectedCategoryId)) { setAddError('Already added this skill'); return; }

    const cat = categories.find(c => c.id === selectedCategoryId)!;
    onChange([...skills, {
      categoryId: cat.id,
      categoryName: cat.name,
      hourlyRate: rate,
      experienceYears: experienceYears ? parseInt(experienceYears) : undefined,
    }]);
    setSelectedCategoryId('');
    setHourlyRate('');
    setExperienceYears('');
  };

  const handleRemove = (id: string) => onChange(skills.filter(s => s.categoryId !== id));

  const available = categories.filter(c => !skills.some(s => s.categoryId === c.id));

  if (loading) return <p className="text-sm text-gray-500 dark:text-gray-400">Loading categories...</p>;

  return (
    <div className="space-y-4">
      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
        Your Skills & Hourly Rates
      </label>

      {/* Add row */}
      <div className="p-4 border border-dashed border-gray-300 dark:border-gray-600 rounded-xl space-y-3">
        <select
          value={selectedCategoryId}
          onChange={e => setSelectedCategoryId(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#475569] dark:text-white text-sm focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent"
        >
          <option value="">-- Choose a skill category --</option>
          {available.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Hourly Rate ($) *</label>
            <input
              type="number" min="0" step="0.50"
              value={hourlyRate}
              onChange={e => setHourlyRate(e.target.value)}
              placeholder="e.g. 25.00"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#475569] dark:text-white text-sm focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Years Experience</label>
            <input
              type="number" min="0" max="60"
              value={experienceYears}
              onChange={e => setExperienceYears(e.target.value)}
              placeholder="Optional"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#475569] dark:text-white text-sm focus:ring-2 focus:ring-[#00B8D4] focus:border-transparent"
            />
          </div>
        </div>

        {addError && <p className="text-xs text-red-500 dark:text-red-400">{addError}</p>}

        <button
          type="button"
          onClick={handleAdd}
          className="w-full flex items-center justify-center gap-2 py-2 bg-[#84CC16] hover:bg-[#65A30D] text-white text-sm font-semibold rounded-lg transition-colors"
        >
          <Plus className="h-4 w-4" /> Add Skill
        </button>
      </div>

      {/* Added skills list */}
      {skills.length > 0 && (
        <div className="space-y-2">
          {skills.map(s => (
            <div key={s.categoryId} className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{s.categoryName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  ${s.hourlyRate.toFixed(2)}/hr
                  {s.experienceYears ? ` · ${s.experienceYears} yrs exp` : ''}
                </p>
              </div>
              <button type="button" onClick={() => handleRemove(s.categoryId)} className="text-red-500 hover:text-red-700 p-1 rounded">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {skills.length === 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3">
          Add at least one skill to register as a job seeker.
        </p>
      )}
    </div>
  );
}
