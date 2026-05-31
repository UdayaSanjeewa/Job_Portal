import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    // Verify the caller is authenticated
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Use service role to bypass RLS for all inserts
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Verify the JWT to get the real user id
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { skills, profile } = body as {
      skills: Array<{ categoryId: string; hourlyRate: number; experienceYears?: number }>;
      profile: {
        phone?: string;
        bio?: string;
        workingAreas: string[];
        availability: string;
        languages: string[];
      };
    };

    const userId = user.id;

    // Insert seeker_skills
    if (skills && skills.length > 0) {
      const { error: skillsErr } = await supabaseAdmin.from('seeker_skills').insert(
        skills.map(s => ({
          user_id: userId,
          category_id: s.categoryId,
          hourly_rate: s.hourlyRate,
          experience_years: s.experienceYears ?? null,
        }))
      );
      if (skillsErr) throw new Error('skills: ' + skillsErr.message);
    }

    // Upsert seeker_profiles
    const { error: profileErr } = await supabaseAdmin.from('seeker_profiles').upsert({
      id: userId,
      phone: profile.phone ?? null,
      bio: profile.bio ?? null,
      working_areas: profile.workingAreas,
      availability: profile.availability,
      languages: profile.languages,
      updated_at: new Date().toISOString(),
    });
    if (profileErr) throw new Error('profile: ' + profileErr.message);

    // Upsert seeker_approvals (pending)
    const { error: approvalErr } = await supabaseAdmin.from('seeker_approvals').upsert({
      user_id: userId,
      status: 'pending',
      created_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (approvalErr) throw new Error('approval: ' + approvalErr.message);

    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message ?? 'Unknown error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
