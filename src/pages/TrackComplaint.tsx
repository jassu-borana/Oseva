import { useState } from 'react';
import { Search, Phone, Loader2, AlertCircle, CheckCircle2, Clock, ArrowUpCircle, MapPin, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { SECTOR_INFO, STATUS_INFO, GovtSector, ComplaintStatus } from '@/types/complaint';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface TrackedComplaint {
  id: string;
  title: string;
  description: string | null;
  status: ComplaintStatus;
  sector: GovtSector;
  escalation_level: number;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  address: string | null;
  city: string | null;
  image_url: string | null;
}

const TrackComplaint = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [complaints, setComplaints] = useState<TrackedComplaint[]>([]);
  const [searched, setSearched] = useState(false);

  const isValidPhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length === 10 && /^[6-9]/.test(cleaned);
  };

  const handleSearch = async () => {
    if (!isValidPhone(phoneNumber)) {
      toast.error('Invalid phone number', {
        description: 'Please enter a valid 10-digit mobile number',
      });
      return;
    }

    setLoading(true);
    setSearched(true);

    try {
      const { data, error } = await supabase
        .from('complaints')
        .select('id, title, description, status, sector, escalation_level, created_at, updated_at, resolved_at, address, city, image_url')
        .eq('contact_phone', phoneNumber)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setComplaints(data || []);
      
      if (!data || data.length === 0) {
        toast.info('No complaints found', {
          description: 'इस नंबर से कोई complaint नहीं मिली',
        });
      }
    } catch (err) {
      console.error('Search error:', err);
      toast.error('Search failed', {
        description: 'Please try again later',
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: ComplaintStatus) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'in_progress':
        return <Loader2 className="w-4 h-4" />;
      case 'escalated':
        return <ArrowUpCircle className="w-4 h-4" />;
      case 'resolved':
        return <CheckCircle2 className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-xl border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-bold text-xl">Track Complaint</h1>
              <p className="text-sm text-muted-foreground">अपनी शिकायत का status देखें</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/">Back</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Search Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Phone className="w-5 h-5 text-primary" />
              Mobile Number से Search करें
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                type="tel"
                placeholder="10-digit mobile number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className={phoneNumber && !isValidPhone(phoneNumber) ? 'border-destructive' : ''}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={handleSearch} disabled={loading || !isValidPhone(phoneNumber)} className="gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Search
              </Button>
            </div>
            {phoneNumber && !isValidPhone(phoneNumber) && (
              <p className="text-xs text-destructive">Please enter a valid 10-digit number starting with 6-9</p>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {searched && (
          <div className="space-y-4">
            {complaints.length > 0 ? (
              <>
                <h2 className="font-semibold text-lg">
                  Found {complaints.length} complaint{complaints.length > 1 ? 's' : ''}
                </h2>
                {complaints.map((complaint) => (
                  <Card key={complaint.id} className="overflow-hidden">
                    {complaint.image_url && (
                      <div className="h-32 overflow-hidden">
                        <img 
                          src={complaint.image_url} 
                          alt={complaint.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold">{complaint.title}</h3>
                          {complaint.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2">{complaint.description}</p>
                          )}
                        </div>
                        <Badge 
                          variant={complaint.status === 'resolved' ? 'default' : complaint.status === 'escalated' ? 'destructive' : 'secondary'}
                          className="gap-1 shrink-0"
                        >
                          {getStatusIcon(complaint.status)}
                          {STATUS_INFO[complaint.status]?.label || complaint.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2 text-sm">
                        <Badge variant="outline" className="gap-1">
                          <span>{SECTOR_INFO[complaint.sector]?.icon}</span>
                          {SECTOR_INFO[complaint.sector]?.label}
                        </Badge>
                        {complaint.escalation_level > 1 && (
                          <Badge variant="destructive" className="gap-1">
                            <ArrowUpCircle className="w-3 h-3" />
                            Level {complaint.escalation_level}
                          </Badge>
                        )}
                      </div>

                      <div className="text-xs text-muted-foreground space-y-1">
                        {complaint.address && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate">{complaint.city || complaint.address}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>Submitted: {format(new Date(complaint.created_at), 'dd MMM yyyy, hh:mm a')}</span>
                        </div>
                        {complaint.resolved_at && (
                          <div className="flex items-center gap-1 text-green-600">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Resolved: {format(new Date(complaint.resolved_at), 'dd MMM yyyy, hh:mm a')}</span>
                          </div>
                        )}
                      </div>

                      {/* Status Timeline */}
                      <div className="pt-2 border-t">
                        <div className="flex items-center justify-between text-xs">
                          <div className={`flex flex-col items-center ${['pending', 'in_progress', 'escalated', 'resolved'].includes(complaint.status) ? 'text-primary' : 'text-muted-foreground'}`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${['pending', 'in_progress', 'escalated', 'resolved'].includes(complaint.status) ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                              <Clock className="w-3 h-3" />
                            </div>
                            <span className="mt-1">Pending</span>
                          </div>
                          <div className="flex-1 h-0.5 bg-muted mx-1" />
                          <div className={`flex flex-col items-center ${['in_progress', 'escalated', 'resolved'].includes(complaint.status) ? 'text-primary' : 'text-muted-foreground'}`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${['in_progress', 'escalated', 'resolved'].includes(complaint.status) ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                              <Loader2 className="w-3 h-3" />
                            </div>
                            <span className="mt-1">In Progress</span>
                          </div>
                          <div className="flex-1 h-0.5 bg-muted mx-1" />
                          <div className={`flex flex-col items-center ${complaint.status === 'resolved' ? 'text-green-600' : 'text-muted-foreground'}`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${complaint.status === 'resolved' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                              <CheckCircle2 className="w-3 h-3" />
                            </div>
                            <span className="mt-1">Resolved</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold text-lg">No complaints found</h3>
                  <p className="text-muted-foreground">इस mobile number से कोई complaint register नहीं है</p>
                  <Button asChild className="mt-4">
                    <Link to="/">Report New Issue</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Help Section */}
        {!searched && (
          <Card className="bg-muted/50">
            <CardContent className="p-6 text-center">
              <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold">अपनी Complaint Track करें</h3>
              <p className="text-sm text-muted-foreground mt-2">
                जब आपने complaint submit की थी तब जो mobile number दिया था, वही number enter करें
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default TrackComplaint;