import { useState, useRef, useEffect } from 'react';
import { Camera, Upload, X, Loader2, Send, Phone, MapPin, RefreshCw, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useAIAnalysis } from '@/hooks/useAIAnalysis';
import { useCreateComplaint } from '@/hooks/useComplaints';
import { useAuth } from '@/hooks/useAuth';
import { SECTOR_INFO, GovtSector } from '@/types/complaint';
import { toast } from 'sonner';

interface CaptureSheetProps {
  isOpen: boolean;
  onClose: () => void;
  location: { 
    latitude: number | null; 
    longitude: number | null; 
    address: string | null;
    city: string | null;
    state: string | null;
    refreshLocation?: () => void;
  };
}

export function CaptureSheet({ isOpen, onClose, location }: CaptureSheetProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [selectedSector, setSelectedSector] = useState<GovtSector | null>(null);
  const [contactPhone, setContactPhone] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { analyzeImage, analyzing, result } = useAIAnalysis();
  const { createComplaint, submitting } = useCreateComplaint();
  const { user } = useAuth();

  // Sync manual address with location address
  useEffect(() => {
    if (location.address && !manualAddress) {
      setManualAddress(location.address);
    }
  }, [location.address]);

  // Validate phone number (Indian format)
  const isValidPhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length === 10 && /^[6-9]/.test(cleaned);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      setImagePreview(base64);
      
      const analysis = await analyzeImage(base64);
      if (analysis) {
        setSelectedSector(analysis.sector);
        setDescription(analysis.description);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    // Location is required
    if (!location.latitude || !location.longitude) {
      toast.error('Location required', {
        description: 'Please enable location access to submit a complaint',
      });
      return;
    }
    if (!selectedSector) {
      toast.error('Please select a department');
      return;
    }

    // Mobile number is MANDATORY for all users
    const phoneToValidate = user ? contactPhone : contactPhone;
    if (!contactPhone || !isValidPhone(contactPhone)) {
      toast.error('Mobile number required', {
        description: 'कृपया valid 10-digit mobile number दर्ज करें',
      });
      return;
    }

    const { data } = await createComplaint({
      user_id: user?.id,
      title: result?.title || 'Civic Issue Reported',
      description,
      image_url: imagePreview || undefined,
      ai_analysis: result ? JSON.stringify(result) : undefined,
      sector: selectedSector,
      latitude: location.latitude,
      longitude: location.longitude,
      address: manualAddress || location.address || undefined,
      city: location.city || undefined,
      state: location.state || undefined,
      contact_phone: contactPhone,
    });

    if (data) {
      setImagePreview(null);
      setDescription('');
      setSelectedSector(null);
      setContactPhone('');
      setManualAddress('');
      setIsEditingAddress(false);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm fade-in">
      <div className="fixed inset-x-0 bottom-0 bg-card rounded-t-3xl max-h-[90vh] overflow-y-auto slide-up">
        <div className="sticky top-0 bg-card p-4 border-b flex items-center justify-between">
          <h2 className="font-display font-semibold text-lg">Report Issue</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          {/* Live Location Display */}
          <div className="bg-muted/50 border rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                <span className="font-medium text-sm">📍 Live Location</span>
              </div>
              <div className="flex gap-1">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => location.refreshLocation?.()}
                  className="h-8 px-2"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsEditingAddress(!isEditingAddress)}
                  className="h-8 px-2"
                >
                  <Edit2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            {location.latitude && location.longitude ? (
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground">
                  Coordinates: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                </div>
                {isEditingAddress ? (
                  <div className="space-y-2">
                    <Input
                      placeholder="Enter complete address"
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                      className="text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      ✏️ Address edit करें या GPS address use करें
                    </p>
                  </div>
                ) : (
                  <div className="text-sm text-foreground">
                    {manualAddress || location.address || 'Fetching address...'}
                  </div>
                )}
                {location.city && (
                  <div className="text-xs text-primary font-medium">
                    🏙️ {location.city}{location.state ? `, ${location.state}` : ''}
                  </div>
                )}
                <a
                  href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  🗺️ View on Google Maps
                </a>
              </div>
            ) : (
              <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-sm text-warning">
                📍 Location required - please enable location access
              </div>
            )}
          </div>

          {!imagePreview ? (
            <div className="border-2 border-dashed border-muted rounded-xl p-8 text-center">
              {/* Camera input - separate for iOS compatibility */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelect}
                className="hidden"
                id="camera-input"
              />
              {/* Gallery input - no capture attribute */}
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
                id="gallery-input"
              />
              <div className="flex flex-col items-center gap-4">
                <div className="flex gap-3">
                  <Button onClick={() => fileInputRef.current?.click()} className="gap-2">
                    <Camera className="w-4 h-4" /> Camera
                  </Button>
                  <Button variant="outline" onClick={() => document.getElementById('gallery-input')?.click()} className="gap-2">
                    <Upload className="w-4 h-4" /> Upload
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">Take a photo or upload an image of the issue</p>
              </div>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden">
              <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover" />
              {analyzing && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-8 h-8 text-white animate-spin" />
                  <span className="text-white text-sm">AI analyzing...</span>
                </div>
              )}
              <Button
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2"
                onClick={() => { setImagePreview(null); setSelectedSector(null); setDescription(''); }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* AI detected info */}
          {result && (
            <div className="bg-accent/10 border border-accent/30 rounded-lg p-3">
              <p className="text-sm font-medium text-accent">🤖 AI Detected:</p>
              <p className="text-sm text-muted-foreground mt-1">{result.title}</p>
              <div className="flex flex-wrap gap-1 mt-2">
                {result.detected_issues.map((issue, i) => (
                  <span key={i} className="text-xs bg-accent/20 px-2 py-0.5 rounded">{issue}</span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(SECTOR_INFO) as GovtSector[]).map((sector) => (
              <button
                key={sector}
                onClick={() => setSelectedSector(sector)}
                className={`p-3 rounded-lg text-left transition-all ${
                  selectedSector === sector
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted hover:bg-muted/80'
                }`}
              >
                <span className="text-lg">{SECTOR_INFO[sector].icon}</span>
                <span className="ml-2 text-sm font-medium">{SECTOR_INFO[sector].label}</span>
              </button>
            ))}
          </div>

          <Textarea
            placeholder="Describe the issue (optional - AI will help)..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />

          {/* Phone number - MANDATORY for all users */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-primary" />
              <span className="font-medium">Mobile Number <span className="text-destructive">*</span></span>
            </div>
            <Input
              type="tel"
              placeholder="10-digit mobile number"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className={contactPhone && !isValidPhone(contactPhone) ? 'border-destructive' : ''}
              required
            />
            {contactPhone && !isValidPhone(contactPhone) && (
              <p className="text-xs text-destructive">Please enter a valid 10-digit number starting with 6-9</p>
            )}
            {!contactPhone && (
              <p className="text-xs text-muted-foreground">📱 आपकी complaint track करने के लिए mobile number जरूरी है</p>
            )}
          </div>

          <Button
            onClick={handleSubmit}
            disabled={submitting || !selectedSector || analyzing || !location.latitude}
            className="w-full gap-2"
            size="lg"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Submit Complaint
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            🔒 Mobile number से track करें • Location-based submission
          </p>
        </div>
      </div>
    </div>
  );
}
