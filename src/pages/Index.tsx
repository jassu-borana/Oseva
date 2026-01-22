import { useState } from 'react';
import { Camera, FileText, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { ComplaintFeed } from '@/components/ComplaintFeed';
import { CaptureSheet } from '@/components/CaptureSheet';
import { LocationFilterTabs } from '@/components/LocationFilterTabs';
import { CitySelector } from '@/components/CitySelector';
import { EmergencyCapture } from '@/components/EmergencyCapture';
import { ComplaintDetailSheet } from '@/components/ComplaintDetailSheet';
import { useLocation } from '@/hooks/useLocation';
import { useComplaints, LocationFilter } from '@/hooks/useComplaints';
import { useAuth } from '@/hooks/useAuth';
import { GovtSector, Complaint } from '@/types/complaint';
import { Button } from '@/components/ui/button';

const Index = () => {
  const [currentSector, setCurrentSector] = useState<GovtSector | null>(null);
  const [locationFilter, setLocationFilter] = useState<LocationFilter>('all');
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const location = useLocation();
  const { complaints, loading } = useComplaints({
    sectorFilter: currentSector,
    locationFilter,
    userCity: location.city,
    userState: location.state,
    userLat: location.latitude,
    userLng: location.longitude,
    selectedCity,
  });
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <Navbar 
        currentSector={currentSector} 
        onSectorChange={setCurrentSector}
        address={location.address}
      />

      <LocationFilterTabs
        current={locationFilter}
        onChange={(filter) => {
          setLocationFilter(filter);
          if (filter !== 'all_cities') {
            setSelectedCity(null);
          }
        }}
        city={location.city}
        state={location.state}
      />

      {locationFilter === 'all_cities' && (
        <CitySelector
          selectedCity={selectedCity}
          onCityChange={setSelectedCity}
        />
      )}

      <ComplaintFeed 
        complaints={complaints} 
        loading={loading}
        sectorFilter={currentSector}
        onComplaintClick={(complaint) => setSelectedComplaint(complaint)}
      />

      {/* Bottom Action Bar */}
      <div className="fixed bottom-0 inset-x-0 bg-card/95 backdrop-blur-xl border-t p-4 safe-area-bottom">
        <div className="container mx-auto flex items-center justify-center gap-3">
          <Button
            size="lg"
            onClick={() => setCaptureOpen(true)}
            className="flex-1 max-w-[180px] gap-2 bg-secondary hover:bg-secondary/90"
          >
            <Camera className="w-5 h-5" />
            Report Issue
          </Button>
          <Button asChild variant="outline" size="lg" className="gap-2">
            <Link to="/track">
              <Search className="w-5 h-5" />
              Track
            </Link>
          </Button>
          {isAuthenticated && (
            <Button asChild variant="outline" size="lg" className="gap-2">
              <Link to="/my-complaints">
                <FileText className="w-5 h-5" />
                My
              </Link>
            </Button>
          )}
        </div>
      </div>

      <CaptureSheet 
        isOpen={captureOpen}
        onClose={() => setCaptureOpen(false)}
        location={location}
      />

      {/* Complaint Detail Sheet */}
      <ComplaintDetailSheet
        complaint={selectedComplaint}
        isOpen={!!selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />

      {/* Emergency SOS Button */}
      <EmergencyCapture location={location} />

      {/* Spacer for bottom bar */}
      <div className="h-24" />
    </div>
  );
};

export default Index;
