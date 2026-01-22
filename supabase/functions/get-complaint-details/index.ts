import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const url = new URL(req.url);
    const complaintId = url.searchParams.get('id');

    if (!complaintId) {
      return new Response(JSON.stringify({ error: 'Complaint ID required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Fetching complaint details for: ${complaintId}`);

    // Get complaint with escalation history
    const { data: complaint, error: complaintError } = await supabase
      .from('complaints')
      .select('*')
      .eq('id', complaintId)
      .single();

    if (complaintError) {
      console.error('Error fetching complaint:', complaintError);
      return new Response(JSON.stringify({ error: 'Complaint not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get escalation history
    const { data: escalationHistory, error: historyError } = await supabase
      .from('escalation_history')
      .select('*')
      .eq('complaint_id', complaintId)
      .order('escalated_at', { ascending: false });

    if (historyError) {
      console.error('Error fetching escalation history:', historyError);
    }

    // Calculate time since creation
    const createdAt = new Date(complaint.created_at);
    const now = new Date();
    const hoursSinceCreation = Math.round((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60));
    const daysSinceCreation = Math.round(hoursSinceCreation / 24);

    // Calculate resolution time if resolved
    let resolutionTime = null;
    if (complaint.status === 'resolved' && complaint.resolved_at) {
      const resolvedAt = new Date(complaint.resolved_at);
      const resolutionHours = Math.round((resolvedAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60));
      resolutionTime = resolutionHours < 24 
        ? `${resolutionHours} hours` 
        : `${Math.round(resolutionHours / 24)} days`;
    }

    const response = {
      success: true,
      complaint: {
        ...complaint,
        // Hide user_id for privacy
        user_id: complaint.user_id ? 'hidden' : null,
      },
      escalationHistory: escalationHistory || [],
      metrics: {
        hoursSinceCreation,
        daysSinceCreation,
        resolutionTime,
        escalationCount: escalationHistory?.length || 0,
      },
    };

    console.log('Complaint details fetched successfully');

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in get-complaint-details:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
