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

    console.log('Fetching statistics...');

    // Get all complaints for statistics
    const { data: complaints, error } = await supabase
      .from('complaints')
      .select('id, status, sector, city, state, escalation_level, created_at, resolved_at');

    if (error) throw error;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Calculate statistics
    const stats = {
      total: complaints?.length || 0,
      pending: complaints?.filter(c => c.status === 'pending').length || 0,
      in_progress: complaints?.filter(c => c.status === 'in_progress').length || 0,
      escalated: complaints?.filter(c => c.status === 'escalated').length || 0,
      resolved: complaints?.filter(c => c.status === 'resolved').length || 0,
      
      // Time-based stats
      today: complaints?.filter(c => new Date(c.created_at) >= today).length || 0,
      thisWeek: complaints?.filter(c => new Date(c.created_at) >= thisWeek).length || 0,
      thisMonth: complaints?.filter(c => new Date(c.created_at) >= thisMonth).length || 0,
      
      // Escalation stats
      escalationLevels: {
        level1: complaints?.filter(c => c.escalation_level === 1).length || 0,
        level2: complaints?.filter(c => c.escalation_level === 2).length || 0,
        level3: complaints?.filter(c => c.escalation_level === 3).length || 0,
        level4: complaints?.filter(c => c.escalation_level === 4).length || 0,
      },
      
      // Sector-wise stats
      bySector: {} as Record<string, number>,
      
      // City-wise stats
      byCity: {} as Record<string, number>,
      
      // Resolution rate
      resolutionRate: complaints?.length 
        ? Math.round((complaints.filter(c => c.status === 'resolved').length / complaints.length) * 100)
        : 0,
      
      // Average resolution time (in hours)
      avgResolutionTime: 0,
    };

    // Calculate sector-wise counts
    complaints?.forEach(c => {
      if (c.sector) {
        stats.bySector[c.sector] = (stats.bySector[c.sector] || 0) + 1;
      }
      if (c.city) {
        stats.byCity[c.city] = (stats.byCity[c.city] || 0) + 1;
      }
    });

    // Calculate average resolution time
    const resolvedComplaints = complaints?.filter(c => c.status === 'resolved' && c.resolved_at);
    if (resolvedComplaints && resolvedComplaints.length > 0) {
      const totalTime = resolvedComplaints.reduce((sum, c) => {
        const created = new Date(c.created_at).getTime();
        const resolved = new Date(c.resolved_at!).getTime();
        return sum + (resolved - created);
      }, 0);
      stats.avgResolutionTime = Math.round(totalTime / resolvedComplaints.length / (1000 * 60 * 60)); // Convert to hours
    }

    console.log('Statistics calculated:', stats);

    return new Response(JSON.stringify({ success: true, stats }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error fetching statistics:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
