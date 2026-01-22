import { useState, useRef } from 'react';
import { Phone, AlertTriangle, X, Camera, Upload, Video, Send, Loader2, MapPin, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { EMERGENCY_NUMBERS } from '@/types/complaint';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface EmergencyCaptureProps {
  location: {
    latitude: number | null;
    longitude: number | null;
    address: string | null;
    city: string | null;
    state: string | null;
    refreshLocation?: () => void;
  };
}

export function EmergencyCapture({ location }: EmergencyCaptureProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'menu' | 'capture' | 'sending'>('menu');
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [description, setDescription] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Validate phone number (Indian format)
  const isValidPhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length === 10 && /^[6-9]/.test(cleaned);
  };

  const handleCall = (number: string) => {
    window.location.href = `tel:${number}`;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMediaType(type);
    const reader = new FileReader();
    reader.onload = (event) => {
      setMediaPreview(event.target?.result as string);
      setMode('capture');
    };
    reader.readAsDataURL(file);
  };

  const handleEmergencySubmit = async () => {
    if (!location.latitude || !location.longitude) {
      toast.error('Location आवश्यक है!', {
        description: 'कृपया location access enable करें',
      });
      return;
    }

    // Mobile number is MANDATORY
    if (!contactPhone || !isValidPhone(contactPhone)) {
      toast.error('Mobile number required', {
        description: 'कृपया valid 10-digit mobile number दर्ज करें',
      });
      return;
    }

    setSending(true);
    setMode('sending');

    try {
      // Create emergency complaint with police_station sector
      const { error } = await supabase
        .from('complaints')
        .insert([{
          title: '🚨 EMERGENCY: तत्काल सहायता आवश्यक',
          description: description || 'Emergency situation reported - immediate police attention required',
          image_url: mediaType === 'image' ? mediaPreview : null,
          video_url: mediaType === 'video' ? mediaPreview : null,
          sector: 'police_station',
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address,
          city: location.city,
          state: location.state,
          status: 'escalated',
          escalation_level: 5, // Highest priority
          escalated_at: new Date().toISOString(),
          contact_phone: contactPhone,
        }]);

      if (error) throw error;

      toast.success('🚨 Emergency Alert भेजा गया!', {
        description: 'Police को सूचित किया जा रहा है। कृपया 100 पर भी कॉल करें।',
        duration: 10000,
      });

      // Auto-dial police after submission
      setTimeout(() => {
        const shouldCall = window.confirm('Police (100) को कॉल करें?');
        if (shouldCall) {
          window.location.href = 'tel:100';
        }
      }, 1000);

      // Reset state
      setMediaPreview(null);
      setDescription('');
      setContactPhone('');
      setMode('menu');
      setIsOpen(false);
    } catch (err) {
      console.error('Emergency submit error:', err);
      toast.error('Error! कृपया 100 पर कॉल करें', {
        description: 'Manual call करें - यह बहुत जरूरी है',
      });
    } finally {
      setSending(false);
    }
  };

  const resetCapture = () => {
    setMediaPreview(null);
    setDescription('');
    setContactPhone('');
    setMode('menu');
  };

  return (
    <>
      {/* Floating Emergency Button */}
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-28 right-4 z-40 h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 shadow-2xl border-4 border-destructive-foreground/20"
        size="icon"
      >
        <div className="flex flex-col items-center">
          <AlertTriangle className="w-6 h-6 animate-pulse" />
          <span className="text-[10px] font-bold">SOS</span>
        </div>
      </Button>

      {/* Emergency Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-destructive p-4 flex items-center justify-between sticky top-0">
              <div className="flex items-center gap-2 text-destructive-foreground">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
                <h2 className="font-display font-bold text-lg">
                  {mode === 'menu' ? 'Emergency SOS' : mode === 'capture' ? 'Emergency Report' : 'Sending...'}
                </h2>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => { setIsOpen(false); resetCapture(); }}
                className="text-destructive-foreground hover:bg-destructive-foreground/20"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {mode === 'menu' && (
              <div className="p-4 space-y-4">
                {/* Quick Capture Section */}
                <div className="bg-destructive/10 border-2 border-destructive/30 rounded-xl p-4">
                  <h3 className="font-semibold text-destructive mb-3 flex items-center gap-2">
                    <Video className="w-5 h-5" />
                    तुरंत रिपोर्ट करें
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    मारपीट, छेड़छाड़, या कोई अपराध हो रहा है? Video/Photo लें और Police को भेजें
                  </p>
                  
                  {/* Separate inputs for iOS camera compatibility */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => handleFileSelect(e, 'image')}
                    className="hidden"
                    id="emergency-camera-input"
                  />
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/*"
                    capture="environment"
                    onChange={(e) => handleFileSelect(e, 'video')}
                    className="hidden"
                    id="emergency-video-input"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      onClick={() => videoInputRef.current?.click()}
                      variant="destructive"
                      className="gap-2"
                    >
                      <Video className="w-4 h-4" />
                      Video
                    </Button>
                    <Button 
                      onClick={() => fileInputRef.current?.click()}
                      variant="outline"
                      className="gap-2 border-destructive text-destructive hover:bg-destructive/10"
                    >
                      <Camera className="w-4 h-4" />
                      Photo
                    </Button>
                  </div>
                </div>

                {/* Location Status */}
                <div className="bg-muted/50 border rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">📍 Live Location</span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => location.refreshLocation?.()}
                      className="h-7 px-2"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </Button>
                  </div>
                  {location.latitude ? (
                    <div className="space-y-1">
                      <div className="text-xs text-muted-foreground">
                        {location.latitude.toFixed(6)}, {location.longitude?.toFixed(6)}
                      </div>
                      <div className="text-sm text-green-600">
                        {location.address || `${location.city}, ${location.state}`}
                      </div>
                      <a
                        href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        🗺️ View on Map
                      </a>
                    </div>
                  ) : (
                    <div className="text-sm text-warning">
                      Location access आवश्यक है
                    </div>
                  )}
                </div>

                {/* Emergency Numbers */}
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Emergency Numbers</h3>
                  {Object.entries(EMERGENCY_NUMBERS).map(([key, { number, label, icon }]) => (
                    <button
                      key={key}
                      onClick={() => handleCall(number)}
                      className="w-full flex items-center justify-between p-3 rounded-xl bg-muted hover:bg-muted/80 transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{icon}</span>
                        <div className="text-left">
                          <p className="font-medium text-sm">{label}</p>
                          <p className="text-xs text-muted-foreground">{number}</p>
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Phone className="w-4 h-4 text-primary-foreground" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'capture' && (
              <div className="p-4 space-y-4">
                {/* Media Preview */}
                <div className="relative rounded-xl overflow-hidden bg-black">
                  {mediaType === 'image' ? (
                    <img src={mediaPreview!} alt="Evidence" className="w-full h-48 object-cover" />
                  ) : (
                    <video src={mediaPreview!} controls className="w-full h-48 object-cover" />
                  )}
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={resetCapture}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                  <div className="absolute bottom-2 left-2 bg-destructive text-destructive-foreground px-2 py-1 rounded text-xs font-bold">
                    🚨 EMERGENCY
                  </div>
                </div>

                {/* Location in Capture Mode */}
                <div className="bg-muted p-3 rounded-lg space-y-1">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-destructive" />
                    <span className="font-medium">📍 Live Location</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {location.latitude?.toFixed(6)}, {location.longitude?.toFixed(6)}
                  </div>
                  <div className="text-sm truncate">{location.address || `${location.city}, ${location.state}`}</div>
                </div>

                {/* Mobile Number - MANDATORY */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-destructive" />
                    <span className="font-medium text-destructive">Mobile Number *</span>
                  </div>
                  <Input
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className={`border-destructive/50 ${contactPhone && !isValidPhone(contactPhone) ? 'border-destructive' : ''}`}
                    required
                  />
                  {contactPhone && !isValidPhone(contactPhone) && (
                    <p className="text-xs text-destructive">Valid 10-digit number दर्ज करें</p>
                  )}
                </div>

                {/* Description */}
                <Textarea
                  placeholder="क्या हो रहा है? (Optional)"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="border-destructive/50"
                />

                {/* Submit */}
                <Button
                  onClick={handleEmergencySubmit}
                  disabled={sending || !location.latitude || !contactPhone || !isValidPhone(contactPhone)}
                  className="w-full gap-2 bg-destructive hover:bg-destructive/90"
                  size="lg"
                >
                  <Send className="w-5 h-5" />
                  🚨 Police को भेजें
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  यह automatically escalated होगा और Police को notify करेगा
                </p>
              </div>
            )}

            {mode === 'sending' && (
              <div className="p-8 flex flex-col items-center justify-center gap-4">
                <Loader2 className="w-12 h-12 text-destructive animate-spin" />
                <p className="font-semibold">Emergency Report भेज रहे हैं...</p>
                <p className="text-sm text-muted-foreground text-center">
                  Police को आपकी location और evidence भेजी जा रही है
                </p>
              </div>
            )}

            {/* Warning */}
            <div className="p-4 bg-warning/10 border-t border-warning/30">
              <p className="text-sm text-warning text-center font-medium">
                ⚠️ केवल वास्तविक आपातकाल में उपयोग करें
              </p>
              <p className="text-xs text-muted-foreground text-center mt-1">
                झूठी रिपोर्ट दंडनीय अपराध है
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}