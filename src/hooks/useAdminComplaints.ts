import { useCallback, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, ComplaintStatus } from '@/types/complaint';
import { toast } from 'sonner';

export interface ComplaintWithUser extends Complaint {
  user_phone?: string | null;
  user_name?: string | null;
}

async function fetchAdminComplaintsData(): Promise<ComplaintWithUser[]> {
  // DO NOT fetch image_url - it contains huge base64 data that slows everything down
  const { data: complaintsData, error: complaintsError } = await supabase
    .from('complaints')
    .select('id, title, description, sector, status, city, state, escalation_level, escalated_at, resolved_at, created_at, updated_at, latitude, longitude, user_id, contact_phone, address')
    .order('created_at', { ascending: false })
    .limit(100);

  if (complaintsError) {
    console.error('Admin complaints fetch error:', complaintsError);
    throw complaintsError;
  }

  if (!complaintsData?.length) return [];

  // Get unique user IDs (filter null/undefined)
  const userIds = [...new Set(complaintsData.map(c => c.user_id).filter(Boolean))] as string[];

  let profilesMap = new Map<string, { phone: string | null; full_name: string | null }>();
  
  if (userIds.length > 0) {
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, phone, full_name')
      .in('id', userIds);

    profilesData?.forEach(profile => {
      profilesMap.set(profile.id, { phone: profile.phone, full_name: profile.full_name });
    });
  }

  return complaintsData.map(complaint => ({
    ...complaint,
    user_phone: complaint.user_id ? profilesMap.get(complaint.user_id)?.phone : null,
    user_name: complaint.user_id ? profilesMap.get(complaint.user_id)?.full_name : null,
  })) as ComplaintWithUser[];
}

export function useAdminComplaints() {
  const queryClient = useQueryClient();

  const { data: complaints = [], isLoading: loading, refetch } = useQuery({
    queryKey: ['admin-complaints'],
    queryFn: fetchAdminComplaintsData,
    staleTime: 60000, // Cache for 1 minute
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
    retry: 1,
    retryDelay: 500,
  });

  // Set up realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('admin-complaints-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'complaints' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const updateComplaintStatus = useCallback(async (id: string, status: ComplaintStatus) => {
    try {
      const updates: { status: ComplaintStatus; resolved_at?: string | null } = { status };
      
      if (status === 'resolved') {
        updates.resolved_at = new Date().toISOString();
      } else {
        updates.resolved_at = null;
      }

      const { error } = await supabase
        .from('complaints')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      toast.success(`Complaint ${status === 'resolved' ? 'resolved' : 'status updated'}!`);
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      queryClient.invalidateQueries({ queryKey: ['statistics'] });
      return { error: null };
    } catch (err) {
      console.error('Error updating complaint:', err);
      toast.error('Failed to update complaint');
      return { error: err };
    }
  }, [queryClient]);

  const escalateComplaint = useCallback(async (id: string, currentLevel: number) => {
    if (currentLevel >= 4) {
      toast.error('Already at maximum escalation level');
      return { error: 'Max level reached' };
    }

    try {
      const newLevel = currentLevel + 1;
      const { error } = await supabase
        .from('complaints')
        .update({
          escalation_level: newLevel,
          escalated_at: new Date().toISOString(),
          status: 'escalated' as ComplaintStatus,
        })
        .eq('id', id);

      if (error) throw error;

      // Record in escalation history
      await supabase.from('escalation_history').insert({
        complaint_id: id,
        from_level: currentLevel,
        to_level: newLevel,
        reason: 'Manual escalation by admin',
      });

      toast.success(`Escalated to level ${newLevel}`);
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      queryClient.invalidateQueries({ queryKey: ['statistics'] });
      return { error: null };
    } catch (err) {
      console.error('Error escalating complaint:', err);
      toast.error('Failed to escalate complaint');
      return { error: err };
    }
  }, [queryClient]);

  return {
    complaints,
    loading,
    refetch,
    updateComplaintStatus,
    escalateComplaint,
  };
}
