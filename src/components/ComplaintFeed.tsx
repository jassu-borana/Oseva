import { memo } from 'react';
import { Complaint, GovtSector } from '@/types/complaint';
import { ComplaintCard } from './ComplaintCard';
import { Skeleton } from '@/components/ui/skeleton';
import { FileX2, Loader2 } from 'lucide-react';

interface ComplaintFeedProps {
  complaints: Complaint[];
  loading: boolean;
  sectorFilter: GovtSector | null;
  onComplaintClick?: (complaint: Complaint) => void;
}

// Memoized skeleton for better performance
const LoadingSkeleton = memo(() => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
    {[...Array(6)].map((_, i) => (
      <div key={i} className="space-y-3 animate-pulse">
        <Skeleton className="h-48 w-full rounded-lg bg-muted/60" />
        <Skeleton className="h-4 w-3/4 bg-muted/60" />
        <Skeleton className="h-3 w-1/2 bg-muted/60" />
      </div>
    ))}
  </div>
));
LoadingSkeleton.displayName = 'LoadingSkeleton';

// Inline loading indicator for refresh
const RefreshIndicator = memo(() => (
  <div className="flex items-center justify-center py-4 text-muted-foreground">
    <Loader2 className="w-5 h-5 animate-spin mr-2" />
    <span className="text-sm">Loading complaints...</span>
  </div>
));
RefreshIndicator.displayName = 'RefreshIndicator';

export const ComplaintFeed = memo(function ComplaintFeed({ 
  complaints, 
  loading, 
  sectorFilter,
  onComplaintClick 
}: ComplaintFeedProps) {
  // Show skeleton only on initial load (no complaints yet)
  if (loading && complaints.length === 0) {
    return <LoadingSkeleton />;
  }

  if (!loading && complaints.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <FileX2 className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="font-display font-semibold text-lg mb-2">No complaints found</h3>
        <p className="text-muted-foreground text-sm max-w-sm">
          {sectorFilter 
            ? 'No complaints in this sector yet. Be the first to report an issue!'
            : 'No complaints in your area yet. Capture an issue to get started!'
          }
        </p>
      </div>
    );
  }

  return (
    <>
      {loading && <RefreshIndicator />}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
        {complaints.map((complaint, index) => (
          <ComplaintCard 
            key={complaint.id}
            complaint={complaint} 
            index={index}
            onClick={() => onComplaintClick?.(complaint)}
          />
        ))}
      </div>
    </>
  );
});
