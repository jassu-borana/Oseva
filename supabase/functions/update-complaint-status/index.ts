import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

async function sendResolutionEmail(userEmail: string, complaintTitle: string, complaintId: string) {
  try {
    console.log(`Sending resolution email to ${userEmail} for complaint: ${complaintTitle}`);
    
    const { error } = await resend.emails.send({
      from: 'Civic Complaints <onboarding@resend.dev>',
      to: [userEmail],
      subject: `Your Complaint "${complaintTitle}" Has Been Resolved`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #10b981; text-align: center;">🎉 Complaint Resolved!</h1>
          <div style="background: #f0fdf4; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #166534; margin-top: 0;">Good News!</h2>
            <p style="color: #333; font-size: 16px;">
              Your complaint "<strong>${complaintTitle}</strong>" has been successfully resolved.
            </p>
            <p style="color: #666; font-size: 14px;">
              Complaint ID: <code>${complaintId}</code>
            </p>
          </div>
          <p style="color: #666; text-align: center; font-size: 14px;">
            Thank you for using our Civic Complaints Portal. Your feedback helps improve our community!
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; text-align: center; font-size: 12px;">
            This is an automated notification. Please do not reply to this email.
          </p>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending email:', error);
      throw error;
    }

    console.log('Resolution email sent successfully');
    return true;
  } catch (error) {
    console.error('Failed to send resolution email:', error);
    return false;
  }
}

async function sendEscalationEmail(userEmail: string, complaintTitle: string, complaintId: string, newLevel: number) {
  try {
    console.log(`Sending escalation email to ${userEmail} for complaint: ${complaintTitle}, level: ${newLevel}`);
    
    const levelNames: Record<number, string> = {
      1: 'Local Authority',
      2: 'District Level',
      3: 'State Level',
      4: 'Central Authority'
    };
    
    const { error } = await resend.emails.send({
      from: 'Civic Complaints <onboarding@resend.dev>',
      to: [userEmail],
      subject: `Your Complaint "${complaintTitle}" Has Been Escalated`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #f59e0b; text-align: center;">⚡ Complaint Escalated!</h1>
          <div style="background: #fffbeb; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h2 style="color: #b45309; margin-top: 0;">Update on Your Complaint</h2>
            <p style="color: #333; font-size: 16px;">
              Your complaint "<strong>${complaintTitle}</strong>" has been escalated to a higher authority for faster resolution.
            </p>
            <p style="color: #333; font-size: 16px;">
              <strong>New Level:</strong> Level ${newLevel} - ${levelNames[newLevel] || 'Higher Authority'}
            </p>
            <p style="color: #666; font-size: 14px;">
              Complaint ID: <code>${complaintId}</code>
            </p>
          </div>
          <p style="color: #666; text-align: center; font-size: 14px;">
            We are working to resolve your issue as quickly as possible. Thank you for your patience!
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; text-align: center; font-size: 12px;">
            This is an automated notification. Please do not reply to this email.
          </p>
        </div>
      `,
    });

    if (error) {
      console.error('Error sending escalation email:', error);
      throw error;
    }

    console.log('Escalation email sent successfully');
    return true;
  } catch (error) {
    console.error('Failed to send escalation email:', error);
    return false;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the authorization header to verify admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify the user is an admin
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if user is admin
    const { data: roleData, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (roleError || !roleData || roleData.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { complaintId, status, action } = await req.json();

    if (!complaintId) {
      return new Response(JSON.stringify({ error: 'Complaint ID required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Processing action: ${action} for complaint: ${complaintId}`);

    // Get current complaint
    const { data: complaint, error: fetchError } = await supabase
      .from('complaints')
      .select('*')
      .eq('id', complaintId)
      .single();

    if (fetchError || !complaint) {
      return new Response(JSON.stringify({ error: 'Complaint not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const now = new Date().toISOString();
    let updateData: Record<string, unknown> = {};
    let shouldSendEmail = false;

    let shouldSendEscalationEmail = false;
    let escalationLevel = 0;

    if (action === 'escalate') {
      const newLevel = Math.min(complaint.escalation_level + 1, 4);
      escalationLevel = newLevel;
      updateData = {
        escalation_level: newLevel,
        escalated_at: now,
        status: 'escalated',
      };

      // Record escalation history
      await supabase.from('escalation_history').insert({
        complaint_id: complaintId,
        from_level: complaint.escalation_level,
        to_level: newLevel,
        reason: `Manually escalated by admin`,
        escalated_at: now,
      });

      shouldSendEscalationEmail = true;
      console.log(`Escalated complaint ${complaintId} to level ${newLevel}`);

    } else if (action === 'resolve') {
      updateData = {
        status: 'resolved',
        resolved_at: now,
      };
      shouldSendEmail = true;
      console.log(`Resolved complaint ${complaintId}`);

    } else if (action === 'reopen') {
      updateData = {
        status: 'pending',
        resolved_at: null,
      };
      console.log(`Reopened complaint ${complaintId}`);

    } else if (status) {
      updateData = { status };
      if (status === 'resolved') {
        updateData.resolved_at = now;
        shouldSendEmail = true;
      }
      console.log(`Updated complaint ${complaintId} status to ${status}`);
    }

    // Update the complaint
    const { data: updatedComplaint, error: updateError } = await supabase
      .from('complaints')
      .update(updateData)
      .eq('id', complaintId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating complaint:', updateError);
      throw updateError;
    }

    // Send email notifications if user exists
    if (complaint.user_id) {
      const { data: userData, error: userError } = await supabase.auth.admin.getUserById(complaint.user_id);
      
      if (!userError && userData?.user?.email) {
        if (shouldSendEmail) {
          await sendResolutionEmail(userData.user.email, complaint.title, complaintId);
        }
        if (shouldSendEscalationEmail) {
          await sendEscalationEmail(userData.user.email, complaint.title, complaintId, escalationLevel);
        }
      } else {
        console.log('Could not get user email for notification:', userError);
      }
    }

    return new Response(JSON.stringify({ 
      success: true, 
      complaint: updatedComplaint,
      message: `Complaint ${action || 'updated'} successfully`
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in update-complaint-status:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
