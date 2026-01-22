import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, formatDistanceToNow } from 'date-fns';
import { 
  MapPin, Clock, AlertTriangle, ChevronUp, X, CheckCircle, 
  Clock4, AlertCircle, Loader2, Calendar, Building2, Trash2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, SECTOR_INFO, STATUS_INFO } from '@/types/complaint';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ComplaintDetailSheetProps {
  complaint: Complaint | null;
  isOpen: boolean;
  onClose: () => void;
  onDelete?: (id: string) => Promise<{ success: boolean }>;
  currentUserId?: string;
}

export function ComplaintDetailSheet({ complaint, isOpen, onClose, onDelete, currentUserId }: ComplaintDetailSheetProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const complaintId = complaint?.id;

  const { data: fullComplaint, isLoading: detailsLoading } = useQuery({
    queryKey: ['complaint-details', complaintId],
    enabled: isOpen && !!complaintId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .eq('id', complaintId!)
        .single();

      if (error) throw error;
      return data as Complaint;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const displayComplaint = fullComplaint ?? complaint;
  if (!displayComplaint) return null;

  const sectorInfo = SECTOR_INFO[displayComplaint.sector];
  const statusInfo = STATUS_INFO[displayComplaint.status];
  const isUrgent = displayComplaint.status === 'escalated' || displayComplaint.escalation_level > 1;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock4 className="w-4 h-4" />;
      case 'in_progress':
        return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'escalated':
        return <AlertCircle className="w-4 h-4" />;
      case 'resolved':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Clock4 className="w-4 h-4" />;
    }
  };

  const getEscalationLabel = (level: number) => {
    switch (level) {
      case 1: return 'Local Level';
      case 2: return 'District Level';
      case 3: return 'State Level';
      case 4: return 'Central Level';
      default: return `Level ${level}`;
    }
  };

  const canDelete = onDelete && currentUserId && displayComplaint.user_id === currentUserId;

  const handleDelete = async () => {
    if (!onDelete || !displayComplaint.id) return;
    
    setIsDeleting(true);
    const result = await onDelete(displayComplaint.id);
    setIsDeleting(false);
    
    if (result.success) {
      setShowDeleteDialog(false);
      onClose();
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="h-[90vh] p-0 rounded-t-3xl">
        <ScrollArea className="h-full">
          {/* Header Image - Full photo view */}
          {displayComplaint.image_url && (
            <div className="relative w-full">
              <img
                src={displayComplaint.image_url}
                alt={displayComplaint.title}
                className="w-full h-auto max-h-[50vh] object-contain bg-black"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
              
              {/* Close button */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-4 bg-black/30 hover:bg-black/50 text-white rounded-full"
                onClick={onClose}
              >
                <X className="w-5 h-5" />
              </Button>

              {/* Status and Sector on image */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <span className={`sector-chip ${sectorInfo.color} text-white`}>
                  <span>{sectorInfo.icon}</span>
                  <span>{sectorInfo.label}</span>
                </span>
                {isUrgent && (
                  <div className="pulse-urgent w-10 h-10 rounded-full bg-urgent flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="p-6 space-y-6">
            {detailsLoading && (
              <div className="flex items-center justify-center py-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span className="text-sm">Loading details...</span>
              </div>
            )}
            {/* Title and Status */}
            <SheetHeader className="text-left space-y-3">
              {!displayComplaint.image_url && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-4 right-4 rounded-full"
                  onClick={onClose}
                >
                  <X className="w-5 h-5" />
                </Button>
              )}
              
              {!displayComplaint.image_url && (
                <div className="flex items-center gap-3">
                  <span className={`sector-chip ${sectorInfo.color} text-white`}>
                    <span>{sectorInfo.icon}</span>
                    <span>{sectorInfo.label}</span>
                  </span>
                </div>
              )}
              
              <SheetTitle className="text-2xl font-display font-bold leading-tight pr-10">
                {displayComplaint.title}
              </SheetTitle>
              
              <div className="flex items-center gap-3 flex-wrap">
                <Badge className={`${statusInfo.className} flex items-center gap-1.5`}>
                  {getStatusIcon(displayComplaint.status)}
                  {statusInfo.label}
                </Badge>
                
                <Badge 
                  variant="outline" 
                  className={`flex items-center gap-1 ${
                    displayComplaint.escalation_level >= 3 
                      ? 'border-urgent text-urgent' 
                      : displayComplaint.escalation_level === 2 
                        ? 'border-yellow-500 text-yellow-600' 
                        : 'border-muted-foreground/30 text-muted-foreground'
                  }`}
                >
                  <ChevronUp className="w-3 h-3" />
                  {getEscalationLabel(displayComplaint.escalation_level)}
                </Badge>
              </div>
            </SheetHeader>

            <Separator />

            {/* Description */}
            {displayComplaint.description && (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Description
                </h4>
                <p className="text-foreground leading-relaxed">
                  {displayComplaint.description}
                </p>
              </div>
            )}

            {/* AI Analysis */}
            {displayComplaint.ai_analysis && (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  AI Analysis
                </h4>
                <div className="bg-muted/50 rounded-lg p-4 text-sm leading-relaxed">
                  {displayComplaint.ai_analysis}
                </div>
              </div>
            )}

            <Separator />

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4">
              {/* Location */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <MapPin className="w-4 h-4" />
                  <span>Location</span>
                </div>
                <p className="font-medium">
                  {displayComplaint.city && displayComplaint.state 
                    ? `${displayComplaint.city}, ${displayComplaint.state}` 
                    : displayComplaint.city || displayComplaint.state || 'Location unavailable'}
                </p>
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Building2 className="w-4 h-4" />
                  <span>Department</span>
                </div>
                <p className="font-medium">{sectorInfo.labelHi}</p>
              </div>

              {/* Submitted Date */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Calendar className="w-4 h-4" />
                  <span>Submitted</span>
                </div>
                <p className="font-medium">
                  {format(new Date(displayComplaint.created_at), 'dd MMM yyyy')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(displayComplaint.created_at), { addSuffix: true })}
                </p>
              </div>

              {/* Time Elapsed */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Clock className="w-4 h-4" />
                  <span>Status Since</span>
                </div>
                <p className="font-medium">
                  {formatDistanceToNow(new Date(displayComplaint.updated_at), { addSuffix: true })}
                </p>
              </div>
            </div>

            {/* Escalation Info */}
            {displayComplaint.escalated_at && (
              <>
                <Separator />
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-yellow-700">Escalated</h4>
                      <p className="text-sm text-yellow-600/80">
                        This complaint was escalated on {format(new Date(displayComplaint.escalated_at), 'dd MMM yyyy, hh:mm a')}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Resolution Info */}
            {displayComplaint.resolved_at && (
              <>
                <Separator />
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-green-700">Resolved</h4>
                      <p className="text-sm text-green-600/80">
                        This complaint was resolved on {format(new Date(displayComplaint.resolved_at), 'dd MMM yyyy, hh:mm a')}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Delete Button for owner */}
            {canDelete && displayComplaint.status !== 'resolved' && (
              <>
                <Separator />
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Complaint
                </Button>
              </>
            )}

            {/* Complaint ID */}
            <div className="text-center pt-4 pb-8">
              <p className="text-xs text-muted-foreground">
                Complaint ID: <span className="font-mono">{displayComplaint.id.slice(0, 8).toUpperCase()}</span>
              </p>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Complaint?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this complaint? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
