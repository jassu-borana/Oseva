import { useCallback, useMemo, useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, GovtSector, ComplaintStatus } from '@/types/complaint';
import { toast } from 'sonner';

export type LocationFilter = 'all' | 'nearby' | 'city' | 'state' | 'all_cities';

interface UseComplaintsOptions {
  sectorFilter?: GovtSector | null;
  locationFilter?: LocationFilter;
  userCity?: string | null;
  userState?: string | null;
  userLat?: number | null;
  userLng?: number | null;
  selectedCity?: string | null;
}

// Calculate distance between two coordinates in km
function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

async function fetchComplaintsData(options: UseComplaintsOptions): Promise<Complaint[]> {
  const { sectorFilter, locationFilter = 'all', userCity, userState, selectedCity } = options;
  
  // Ultra-minimal query for fast feed load (image_url can contain huge base64 data)
  let query = supabase
    .from('complaints')
    .select('id, title, sector, status, city, state, escalation_level, created_at, latitude, longitude')
    .order('created_at', { ascending: false })
    .limit(20);

  if (sectorFilter) {
    query = query.eq('sector', sectorFilter);
  }

  if (selectedCity) {
    query = query.eq('city', selectedCity);
  } else if (locationFilter === 'city' && userCity) {
    query = query.eq('city', userCity);
  } else if (locationFilter === 'state' && userState) {
    query = query.eq('state', userState);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Complaints fetch error:', error);
    throw error;
  }
  
  return (data || []).map(c => ({
    ...c,
    image_url: null, // Load images only when viewing complaint details
    description: null,
    user_id: null,
    address: null,
    video_url: null,
    contact_phone: null,
    ai_analysis: null,
    escalated_at: null,
    resolved_at: null,
    updated_at: c.created_at,
  })) as Complaint[];
}

export function useComplaints(options: UseComplaintsOptions = {}) {
  const { sectorFilter, locationFilter = 'all', userCity, userState, userLat, userLng, selectedCity } = options;
  const queryClient = useQueryClient();
  
  const queryKey = useMemo(() => 
    ['complaints', sectorFilter, locationFilter, userCity, userState, selectedCity],
    [sectorFilter, locationFilter, userCity, userState, selectedCity]
  );

  const { data: rawComplaints = [], isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchComplaintsData(options),
    staleTime: 60000, // Cache for 1 minute
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
    retry: 1,
    retryDelay: 500,
  });

  // Apply nearby filter client-side
  const complaints = useMemo(() => {
    if (locationFilter === 'nearby' && userLat && userLng) {
      return rawComplaints.filter(c => {
        const distance = getDistanceKm(userLat, userLng, c.latitude, c.longitude);
        return distance <= 10;
      });
    }
    return rawComplaints;
  }, [rawComplaints, locationFilter, userLat, userLng]);

  // Set up realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('complaints-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'complaints' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['complaints'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return {
    complaints,
    loading: isLoading,
    error: error?.message || null,
    refetch,
  };
}

export function useUserComplaints(userId?: string) {
  const queryClient = useQueryClient();
  
  const { data: complaints = [], isLoading: loading, refetch } = useQuery({
    queryKey: ['user-complaints', userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from('complaints')
        .select('id, title, description, image_url, sector, status, city, state, escalation_level, escalated_at, resolved_at, created_at, updated_at, latitude, longitude, user_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as Complaint[];
    },
    enabled: !!userId,
    staleTime: 60000,
    gcTime: 10 * 60 * 1000,
  });

  const deleteComplaint = async (complaintId: string) => {
    try {
      const { error } = await supabase
        .from('complaints')
        .delete()
        .eq('id', complaintId)
        .eq('user_id', userId);

      if (error) throw error;

      toast.success('Complaint deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['user-complaints', userId] });
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      return { success: true };
    } catch (err) {
      console.error('Error deleting complaint:', err);
      toast.error('Failed to delete complaint');
      return { success: false, error: err };
    }
  };

  return { complaints, loading, refetch, deleteComplaint };
}

export function useCreateComplaint() {
  const [submitting, setSubmitting] = useState(false);

  const createComplaint = async (complaint: {
    user_id?: string;
    title: string;
    description?: string;
    image_url?: string;
    video_url?: string;
    ai_analysis?: string;
    sector: GovtSector;
    latitude: number;
    longitude: number;
    address?: string;
    city?: string;
    state?: string;
    contact_phone?: string;
  }) => {
    try {
      setSubmitting(true);

      const { data, error } = await supabase
        .from('complaints')
        .insert([{
          user_id: complaint.user_id || null,
          title: complaint.title,
          description: complaint.description,
          image_url: complaint.image_url,
          video_url: complaint.video_url,
          ai_analysis: complaint.ai_analysis,
          sector: complaint.sector,
          latitude: complaint.latitude,
          longitude: complaint.longitude,
          address: complaint.address,
          city: complaint.city,
          state: complaint.state,
          contact_phone: complaint.contact_phone || null,
          status: 'pending' as ComplaintStatus,
          escalation_level: 1,
        }])
        .select()
        .single();

      if (error) throw error;

      toast.success('Complaint submitted! 🎉', {
        description: 'Your complaint has been registered.',
      });

      return { data: data as Complaint, error: null };
    } catch (err) {
      console.error('Error creating complaint:', err);
      toast.error('Failed to submit complaint', {
        description: 'Please try again later.',
      });
      return { data: null, error: err };
    } finally {
      setSubmitting(false);
    }
  };

  return { createComplaint, submitting };
}
