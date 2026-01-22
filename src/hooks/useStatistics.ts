import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Statistics {
  total: number;
  pending: number;
  in_progress: number;
  escalated: number;
  resolved: number;
  today: number;
  thisWeek: number;
  thisMonth: number;
  escalationLevels: {
    level1: number;
    level2: number;
    level3: number;
    level4: number;
  };
  bySector: Record<string, number>;
  byCity: Record<string, number>;
  resolutionRate: number;
  avgResolutionTime: number;
}

async function fetchStatisticsData(): Promise<Statistics> {
  const { data, error } = await supabase.functions.invoke('get-statistics');

  if (error) {
    console.error('Statistics fetch error:', error);
    throw error;
  }

  if (data?.success && data?.stats) {
    return data.stats;
  }
  
  throw new Error(data?.error || 'Failed to fetch statistics');
}

export function useStatistics() {
  const { data: stats, isLoading: loading, error, refetch } = useQuery({
    queryKey: ['statistics'],
    queryFn: fetchStatisticsData,
    staleTime: 2 * 60 * 1000, // Cache for 2 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false,
    retry: 1,
    retryDelay: 500,
  });

  return { 
    stats: stats || null, 
    loading, 
    error: error?.message || null, 
    refetch 
  };
}
