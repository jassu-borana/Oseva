import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Maximum escalation level (e.g., 1 = local, 2 = district, 3 = state, 4 = central)
const MAX_ESCALATION_LEVEL = 4;

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting auto-escalation check...');

    // Find complaints that:
    // 1. Are still pending (not resolved/in_progress)
    // 2. Haven't been escalated in the last 24 hours
    // 3. Haven't reached max escalation level
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data: complaintsToEscalate, error: fetchError } = await supabase
      .from('complaints')
      .select('id, title, escalation_level, escalated_at, created_at, status')
      .eq('status', 'pending')
      .lt('escalation_level', MAX_ESCALATION_LEVEL)
      .or(`escalated_at.is.null,escalated_at.lt.${twentyFourHoursAgo}`)
      .lt('created_at', twentyFourHoursAgo);

    if (fetchError) {
      console.error('Error fetching complaints:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${complaintsToEscalate?.length || 0} complaints to escalate`);

    const escalatedComplaints = [];

    for (const complaint of complaintsToEscalate || []) {
      const newLevel = complaint.escalation_level + 1;
      const now = new Date().toISOString();

      // Update complaint escalation level
      const { error: updateError } = await supabase
        .from('complaints')
        .update({
          escalation_level: newLevel,
          escalated_at: now,
        })
        .eq('id', complaint.id);

      if (updateError) {
        console.error(`Error updating complaint ${complaint.id}:`, updateError);
        continue;
      }

      // Record escalation history
      const { error: historyError } = await supabase
        .from('escalation_history')
        .insert({
          complaint_id: complaint.id,
          from_level: complaint.escalation_level,
          to_level: newLevel,
          reason: 'Auto-escalated: No action taken within 24 hours',
          escalated_at: now,
        });

      if (historyError) {
        console.error(`Error recording escalation history for ${complaint.id}:`, historyError);
      }

      console.log(`Escalated complaint ${complaint.id} from level ${complaint.escalation_level} to ${newLevel}`);
      escalatedComplaints.push({
        id: complaint.id,
        title: complaint.title,
        fromLevel: complaint.escalation_level,
        toLevel: newLevel,
      });
    }

    const response = {
      success: true,
      message: `Escalated ${escalatedComplaints.length} complaints`,
      escalatedComplaints,
      timestamp: new Date().toISOString(),
    };

    console.log('Auto-escalation completed:', response);

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Auto-escalation error:', error);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
});
