import { LocationFilter } from '@/hooks/useComplaints';
import { Globe, MapPin, Building2, Map, Building } from 'lucide-react';

interface LocationFilterTabsProps {
  current: LocationFilter;
  onChange: (filter: LocationFilter) => void;
  city?: string | null;
  state?: string | null;
}

const FILTER_OPTIONS: { value: LocationFilter; label: string; icon: React.ReactNode }[] = [
  { value: 'all', label: 'All India', icon: <Globe className="w-4 h-4" /> },
  { value: 'all_cities', label: 'All Cities', icon: <Building className="w-4 h-4" /> },
  { value: 'nearby', label: 'Nearby', icon: <MapPin className="w-4 h-4" /> },
  { value: 'city', label: 'My City', icon: <Building2 className="w-4 h-4" /> },
  { value: 'state', label: 'My State', icon: <Map className="w-4 h-4" /> },
];

export function LocationFilterTabs({ current, onChange, city, state }: LocationFilterTabsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 px-4 scrollbar-hide">
      {FILTER_OPTIONS.map((option) => {
        const isActive = current === option.value;
        const displayLabel = option.value === 'city' && city 
          ? city 
          : option.value === 'state' && state 
            ? state 
            : option.label;

        return (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-all ${
              isActive
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {option.icon}
            {displayLabel}
          </button>
        );
      })}
    </div>
  );
}
