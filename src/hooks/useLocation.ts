import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  city: string | null;
  state: string | null;
  loading: boolean;
  error: string | null;
}

interface GeoData {
  display_name: string;
  address: {
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    state_district?: string;
    county?: string;
    postcode?: string;
    country?: string;
  };
}

export function useLocation() {
  const [location, setLocation] = useState<LocationState>({
    latitude: null,
    longitude: null,
    address: null,
    city: null,
    state: null,
    loading: true,
    error: null,
  });

  const getAddressDetails = useCallback(async (lat: number, lng: number) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=en&addressdetails=1&zoom=18`
      );
      const data: GeoData = await response.json();
      
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.village || addr.state_district || null;
      const state = addr.state || null;
      
      // Build detailed address with all available parts
      const addressParts = [
        addr.road,
        addr.neighbourhood,
        addr.suburb,
        city,
        addr.county,
        state,
        addr.postcode,
        addr.country
      ].filter(Boolean);
      
      const detailedAddress = addressParts.length > 0 
        ? addressParts.join(', ')
        : data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      
      return {
        address: detailedAddress,
        city,
        state,
      };
    } catch (error) {
      console.error('Error getting address:', error);
      return {
        address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        city: null,
        state: null,
      };
    }
  }, []);

  const requestLocation = useCallback(() => {
    setLocation(prev => ({ ...prev, loading: true, error: null }));

    if (!navigator.geolocation) {
      setLocation(prev => ({
        ...prev,
        loading: false,
        error: 'Geolocation is not supported by your browser',
      }));
      toast.error('Location not supported', {
        description: 'Your browser does not support location services',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const { address, city, state } = await getAddressDetails(latitude, longitude);
        
        setLocation({
          latitude,
          longitude,
          address,
          city,
          state,
          loading: false,
          error: null,
        });
        
        toast.success('Location detected', {
          description: city ? `${city}, ${state}` : address.substring(0, 50) + '...',
        });
      },
      (error) => {
        let errorMessage = 'Unable to get your location';
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. Please enable location access.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out.';
            break;
        }
        
        setLocation(prev => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }));
        
        toast.error('Location Error', {
          description: errorMessage,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 0, // Always get fresh location
      }
    );
  }, [getAddressDetails]);

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  return {
    ...location,
    refreshLocation: requestLocation,
  };
}
