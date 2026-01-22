import { formatDistanceToNow } from 'date-fns';
import { MapPin, Clock, AlertTriangle, ChevronUp } from 'lucide-react';
import { Complaint, SECTOR_INFO, STATUS_INFO } from '@/types/complaint';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ComplaintCardProps {
  complaint: Complaint;
  onClick?: () => void;
  index?: number;
}

export function ComplaintCard({ complaint, onClick, index = 0 }: ComplaintCardProps) {
  const sectorInfo = SECTOR_INFO[complaint.sector];
  const statusInfo = STATUS_INFO[complaint.status];
  const isUrgent = complaint.status === 'escalated' || complaint.escalation_level > 1;

  return (
    <Card 
      className={`card-hover cursor-pointer overflow-hidden ${
        isUrgent ? 'ring-2 ring-urgent/50' : ''
      }`}
      style={{
        animation: `fadeSlideIn 0.4s ease-out ${index * 0.05}s both`
      }}
      onClick={onClick}
    >
      {complaint.image_url && (
        <div className="relative h-48 overflow-hidden">
          <img
            src={complaint.image_url}
            alt={complaint.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <span className={`sector-chip ${sectorInfo.color} text-white`}>
              <span>{sectorInfo.icon}</span>
              <span>{sectorInfo.label}</span>
            </span>
            {isUrgent && (
              <div className="pulse-urgent w-8 h-8 rounded-full bg-urgent flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-white" />
              </div>
            )}
          </div>
        </div>
      )}
      
      <CardContent className={`p-4 ${!complaint.image_url ? 'pt-4' : ''}`}>
        {!complaint.image_url && (
          <div className="flex items-center justify-between mb-3">
            <span className={`sector-chip ${sectorInfo.color} text-white`}>
              <span>{sectorInfo.icon}</span>
              <span>{sectorInfo.label}</span>
            </span>
            {isUrgent && (
              <div className="pulse-urgent w-8 h-8 rounded-full bg-urgent flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-white" />
              </div>
            )}
          </div>
        )}

        <h3 className="font-display font-semibold text-lg mb-2 line-clamp-2">
          {complaint.title}
        </h3>
        
        {complaint.description && (
          <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
            {complaint.description}
          </p>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
          <div className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            <span className="truncate max-w-[150px]">
              {/* Show only city/state for privacy - hide exact address and coordinates */}
              {complaint.city && complaint.state 
                ? `${complaint.city}, ${complaint.state}` 
                : complaint.city || complaint.state || 'Location unavailable'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{formatDistanceToNow(new Date(complaint.created_at), { addSuffix: true })}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <Badge className={statusInfo.className}>
            {statusInfo.label}
          </Badge>
          
          <div className="flex items-center gap-2">
            {/* Always show escalation level badge */}
            <Badge 
              variant="outline" 
              className={`text-xs ${
                complaint.escalation_level >= 3 
                  ? 'border-urgent text-urgent' 
                  : complaint.escalation_level === 2 
                    ? 'border-yellow-500 text-yellow-600' 
                    : 'border-muted-foreground/30 text-muted-foreground'
              }`}
            >
              <ChevronUp className="w-3 h-3 mr-0.5" />
              L{complaint.escalation_level}
            </Badge>
            
            {complaint.escalation_level > 1 && (
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {complaint.escalation_level === 2 && 'District'}
                {complaint.escalation_level === 3 && 'State'}
                {complaint.escalation_level === 4 && 'Central'}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
