export type GovtSector = 
  | 'police_station'
  | 'water_department'
  | 'electricity_board'
  | 'municipal_corporation'
  | 'road_transport'
  | 'health_department'
  | 'fire_department'
  | 'circuit_house'
  | 'panchayat'
  | 'education_department';

export type ComplaintStatus = 'pending' | 'in_progress' | 'escalated' | 'resolved';

export interface Complaint {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  image_url: string | null;
  video_url: string | null;
  ai_analysis: string | null;
  sector: GovtSector;
  status: ComplaintStatus;
  latitude: number;
  longitude: number;
  address: string | null;
  city: string | null;
  state: string | null;
  escalation_level: number;
  escalated_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  contact_phone: string | null;
}

// Emergency contact numbers
export const EMERGENCY_NUMBERS = {
  police: { number: '100', label: 'Police', icon: '🚔' },
  ambulance: { number: '102', label: 'Ambulance', icon: '🚑' },
  fire: { number: '101', label: 'Fire', icon: '🚒' },
  women_helpline: { number: '1091', label: 'Women Helpline', icon: '👩' },
  child_helpline: { number: '1098', label: 'Child Helpline', icon: '👶' },
  emergency: { number: '112', label: 'Emergency', icon: '🆘' },
};

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIAnalysisResult {
  sector: GovtSector;
  title: string;
  description: string;
  urgency: number;
  detected_issues: string[];
}

export const SECTOR_INFO: Record<GovtSector, { 
  label: string; 
  icon: string; 
  color: string;
  labelHi: string;
}> = {
  police_station: { 
    label: 'Police Station', 
    labelHi: 'थाना',
    icon: '🚔', 
    color: 'bg-sector-police' 
  },
  water_department: { 
    label: 'Water Department', 
    labelHi: 'जल विभाग',
    icon: '💧', 
    color: 'bg-sector-water' 
  },
  electricity_board: { 
    label: 'Electricity Board', 
    labelHi: 'बिजली विभाग',
    icon: '⚡', 
    color: 'bg-sector-electricity' 
  },
  municipal_corporation: { 
    label: 'Municipal Corporation', 
    labelHi: 'नगर निगम',
    icon: '🏛️', 
    color: 'bg-sector-municipal' 
  },
  road_transport: { 
    label: 'Road Transport', 
    labelHi: 'सड़क परिवहन',
    icon: '🛣️', 
    color: 'bg-sector-road' 
  },
  health_department: { 
    label: 'Health Department', 
    labelHi: 'स्वास्थ्य विभाग',
    icon: '🏥', 
    color: 'bg-sector-health' 
  },
  fire_department: { 
    label: 'Fire Department', 
    labelHi: 'दमकल विभाग',
    icon: '🚒', 
    color: 'bg-sector-fire' 
  },
  circuit_house: { 
    label: 'Circuit House', 
    labelHi: 'सर्किट हाउस',
    icon: '🏢', 
    color: 'bg-sector-circuit' 
  },
  panchayat: { 
    label: 'Panchayat', 
    labelHi: 'पंचायत',
    icon: '🏘️', 
    color: 'bg-sector-panchayat' 
  },
  education_department: { 
    label: 'Education', 
    labelHi: 'शिक्षा विभाग',
    icon: '📚', 
    color: 'bg-sector-education' 
  },
};

export const STATUS_INFO: Record<ComplaintStatus, { 
  label: string; 
  labelHi: string;
  className: string;
}> = {
  pending: { 
    label: 'Pending', 
    labelHi: 'लंबित',
    className: 'status-pending' 
  },
  in_progress: { 
    label: 'In Progress', 
    labelHi: 'प्रगति में',
    className: 'status-in-progress' 
  },
  escalated: { 
    label: 'Escalated', 
    labelHi: 'बढ़ाया गया',
    className: 'status-escalated' 
  },
  resolved: { 
    label: 'Resolved', 
    labelHi: 'हल किया',
    className: 'status-resolved' 
  },
};
