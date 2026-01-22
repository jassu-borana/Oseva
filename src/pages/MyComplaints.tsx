import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useUserComplaints } from '@/hooks/useComplaints';
import { ComplaintCard } from '@/components/ComplaintCard';
import { ComplaintDetailSheet } from '@/components/ComplaintDetailSheet';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Complaint } from '@/types/complaint';

export default function MyComplaints() {
  const { user } = useAuth();
  const { complaints, loading, deleteComplaint } = useUserComplaints(user?.id);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  // Filter active vs resolved complaints
  const activeComplaints = complaints.filter(c => c.status !== 'resolved');
  const resolvedComplaints = complaints.filter(c => c.status === 'resolved');

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-primary text-primary-foreground p-4">
        <div className="container mx-auto flex items-center gap-4">
          <Button asChild variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10">
            <Link to="/"><ArrowLeft className="w-5 h-5" /></Link>
          </Button>
          <h1 className="font-display font-semibold text-lg">My Complaints</h1>
        </div>
      </header>

      <div className="p-4">
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}
          </div>
        ) : complaints.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">No complaints yet</p>
            <Button asChild className="mt-4"><Link to="/">Report an Issue</Link></Button>
          </div>
        ) : (
          <Tabs defaultValue="active" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="active">
                Active ({activeComplaints.length})
              </TabsTrigger>
              <TabsTrigger value="resolved" className="flex items-center gap-1">
                <CheckCircle className="w-4 h-4" />
                Resolved ({resolvedComplaints.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="active">
              {activeComplaints.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No active complaints! All issues resolved.
                </div>
              ) : (
                <div className="grid gap-4">
                  {activeComplaints.map((complaint) => (
                    <ComplaintCard 
                      key={complaint.id} 
                      complaint={complaint}
                      onClick={() => setSelectedComplaint(complaint)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="resolved">
              {resolvedComplaints.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No resolved complaints yet.
                </div>
              ) : (
                <div className="grid gap-4">
                  {resolvedComplaints.map((complaint) => (
                    <ComplaintCard 
                      key={complaint.id} 
                      complaint={complaint}
                      onClick={() => setSelectedComplaint(complaint)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>

      {/* Complaint Detail Sheet */}
      <ComplaintDetailSheet
        complaint={selectedComplaint}
        isOpen={!!selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        onDelete={deleteComplaint}
        currentUserId={user?.id}
      />
    </div>
  );
}
