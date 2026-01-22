import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Building2, X, Check, ChevronsUpDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';

// All major Indian cities
const INDIAN_CITIES = [
  "Agra", "Ahmedabad", "Ajmer", "Aligarh", "Allahabad", "Amravati", "Amritsar", "Aurangabad",
  "Bangalore", "Bareilly", "Belgaum", "Bhavnagar", "Bhilai", "Bhopal", "Bhubaneswar", "Bikaner",
  "Chandigarh", "Chennai", "Coimbatore", "Cuttack",
  "Dehradun", "Delhi", "Dhanbad", "Durgapur",
  "Faridabad", "Firozabad",
  "Ghaziabad", "Gorakhpur", "Guntur", "Gurgaon", "Guwahati", "Gwalior",
  "Hubli-Dharwad", "Hyderabad",
  "Indore",
  "Jabalpur", "Jaipur", "Jalandhar", "Jammu", "Jamnagar", "Jamshedpur", "Jhansi", "Jodhpur",
  "Kanpur", "Kochi", "Kolhapur", "Kolkata", "Kota", "Kozhikode",
  "Lucknow", "Ludhiana",
  "Madurai", "Mangalore", "Meerut", "Moradabad", "Mumbai", "Mysore",
  "Nagpur", "Nashik", "Navi Mumbai", "Noida",
  "Patna", "Pondicherry", "Pune",
  "Raipur", "Rajkot", "Ranchi",
  "Saharanpur", "Salem", "Sangli", "Siliguri", "Solapur", "Srinagar", "Surat",
  "Thane", "Thiruvananthapuram", "Thrissur", "Tiruchirappalli", "Tirupati", "Tiruppur", "Udaipur", "Ujjain",
  "Vadodara", "Varanasi", "Vasai-Virar", "Vijayawada", "Visakhapatnam",
  "Warangal"
];

interface CitySelectorProps {
  selectedCity: string | null;
  onCityChange: (city: string | null) => void;
}

export function CitySelector({ selectedCity, onCityChange }: CitySelectorProps) {
  const [complaintsWithCities, setComplaintsWithCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const fetchComplaintCities = async () => {
      try {
        const { data, error } = await supabase
          .from('complaints')
          .select('city')
          .not('city', 'is', null);

        if (error) throw error;

        // Get unique cities from complaints
        const uniqueCities = [...new Set(data.map(c => c.city).filter(Boolean))] as string[];
        setComplaintsWithCities(uniqueCities);
      } catch (err) {
        console.error('Error fetching cities:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchComplaintCities();
  }, []);

  // Merge Indian cities with cities that have complaints
  const allCities = [...new Set([...INDIAN_CITIES, ...complaintsWithCities])].sort();

  if (loading) return null;

  return (
    <div className="px-4 pb-2">
      <div className="flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="w-full max-w-xs justify-between bg-card border-border"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-muted-foreground" />
                <span className={cn(!selectedCity && "text-muted-foreground")}>
                  {selectedCity || "Select a city"}
                </span>
              </div>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0 bg-card border-border z-50" align="start">
            <Command>
              <CommandInput placeholder="Search city..." />
              <CommandList>
                <CommandEmpty>No city found.</CommandEmpty>
                <CommandGroup>
                  {allCities.map((city) => (
                    <CommandItem
                      key={city}
                      value={city}
                      onSelect={() => {
                        onCityChange(city);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedCity === city ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {city}
                      {complaintsWithCities.includes(city) && (
                        <span className="ml-auto text-xs text-muted-foreground">
                          (has complaints)
                        </span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {selectedCity && (
          <button
            onClick={() => onCityChange(null)}
            className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
