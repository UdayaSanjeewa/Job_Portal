import { supabase } from './supabase';

export async function uploadResume(userId: string, file: File): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}/${Date.now()}.${fileExt}`;

  const { data, error } = await supabase.storage
    .from('resumes')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from('resumes')
    .getPublicUrl(data.path);

  return urlData.publicUrl;
}

export async function deleteResume(filePath: string): Promise<void> {
  const path = filePath.split('/resumes/')[1];

  const { error } = await supabase.storage
    .from('resumes')
    .remove([path]);

  if (error) throw error;
}

export async function listUserResumes(userId: string): Promise<Array<{ name: string; url: string; created_at: string }>> {
  const { data, error } = await supabase.storage
    .from('resumes')
    .list(userId, {
      sortBy: { column: 'created_at', order: 'desc' },
    });

  if (error) throw error;

  return (data || []).map((file) => {
    const { data: urlData } = supabase.storage
      .from('resumes')
      .getPublicUrl(`${userId}/${file.name}`);

    return {
      name: file.name,
      url: urlData.publicUrl,
      created_at: file.created_at,
    };
  });
}

export function getResumeFileName(url: string): string {
  const parts = url.split('/');
  const fileName = parts[parts.length - 1];
  const timestamp = fileName.split('.')[0];
  const ext = fileName.split('.').pop();
  return `Resume_${new Date(parseInt(timestamp)).toLocaleDateString()}.${ext}`;
}
