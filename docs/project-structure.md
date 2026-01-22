# NagarSeva Project Structure

```
nagarseva/
├── docs/                              # Documentation
│   ├── complete-database-schema.sql   # Full PostgreSQL schema
│   ├── api-documentation.md           # API endpoints documentation
│   ├── google-cloud-deployment-guide.md # GCP deployment guide
│   ├── environment-variables.env.example # Environment template
│   └── project-structure.md           # This file
│
├── public/                            # Static assets
│   ├── favicon.ico
│   ├── robots.txt
│   └── placeholder.svg
│
├── src/
│   ├── assets/                        # Images, fonts, etc.
│   │
│   ├── components/                    # React Components
│   │   ├── ui/                        # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── toast.tsx
│   │   │   └── ... (50+ components)
│   │   │
│   │   ├── CaptureSheet.tsx           # Main complaint form modal
│   │   ├── CitySelector.tsx           # City filter dropdown
│   │   ├── ComplaintCard.tsx          # Individual complaint card
│   │   ├── ComplaintFeed.tsx          # Complaints list view
│   │   ├── EmergencyCapture.tsx       # Emergency SOS capture
│   │   ├── LocationFilterTabs.tsx     # Location-based filters
│   │   ├── Navbar.tsx                 # Navigation bar
│   │   └── NavLink.tsx                # Navigation link component
│   │
│   ├── hooks/                         # Custom React Hooks
│   │   ├── useAIAnalysis.ts           # AI image analysis hook
│   │   ├── useAdminComplaints.ts      # Admin complaint management
│   │   ├── useAuth.ts                 # Authentication hook
│   │   ├── useComplaints.ts           # Complaint CRUD operations
│   │   ├── useLocation.ts             # Geolocation hook
│   │   ├── useMobile.tsx              # Mobile detection
│   │   ├── useStatistics.ts           # Dashboard statistics
│   │   ├── useToast.ts                # Toast notifications
│   │   └── useUserRole.ts             # User role management
│   │
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts              # Supabase client (auto-generated)
│   │       └── types.ts               # Database types (auto-generated)
│   │
│   ├── lib/
│   │   └── utils.ts                   # Utility functions (cn, etc.)
│   │
│   ├── pages/                         # Page Components
│   │   ├── Index.tsx                  # Home page with complaint feed
│   │   ├── Auth.tsx                   # Login/Signup page
│   │   ├── AdminDashboard.tsx         # Admin control panel
│   │   ├── MyComplaints.tsx           # User's complaints list
│   │   ├── TrackComplaint.tsx         # Track complaint status
│   │   └── NotFound.tsx               # 404 page
│   │
│   ├── types/
│   │   └── complaint.ts               # TypeScript type definitions
│   │
│   ├── App.tsx                        # Main App component with routes
│   ├── App.css                        # Global styles
│   ├── index.css                      # Tailwind CSS imports
│   ├── main.tsx                       # React entry point
│   └── vite-env.d.ts                  # Vite type declarations
│
├── supabase/
│   ├── config.toml                    # Supabase configuration
│   │
│   ├── functions/                     # Edge Functions (Serverless)
│   │   ├── analyze-image/
│   │   │   └── index.ts               # AI image analysis
│   │   ├── auto-escalate/
│   │   │   └── index.ts               # Auto-escalation cron
│   │   ├── get-complaint-details/
│   │   │   └── index.ts               # Complaint details API
│   │   ├── get-statistics/
│   │   │   └── index.ts               # Dashboard statistics
│   │   └── update-complaint-status/
│   │       └── index.ts               # Status update (admin)
│   │
│   └── migrations/                    # Database migrations
│       └── *.sql                      # Migration files
│
├── .env                               # Environment variables (not in git)
├── .gitignore                         # Git ignore rules
├── eslint.config.js                   # ESLint configuration
├── index.html                         # HTML entry point
├── package.json                       # NPM dependencies
├── postcss.config.js                  # PostCSS configuration
├── tailwind.config.ts                 # Tailwind CSS configuration
├── tsconfig.json                      # TypeScript configuration
├── vite.config.ts                     # Vite build configuration
└── README.md                          # Project readme
```

---

## Key Files Explained

### Frontend

| File | Purpose |
|------|---------|
| `src/App.tsx` | Main router and app structure |
| `src/pages/Index.tsx` | Home page with complaint feed |
| `src/components/CaptureSheet.tsx` | Main complaint submission form |
| `src/hooks/useComplaints.ts` | All complaint CRUD operations |
| `src/hooks/useLocation.ts` | GPS and reverse geocoding |

### Backend (Edge Functions)

| Function | Purpose |
|----------|---------|
| `analyze-image` | AI-powered image analysis |
| `get-statistics` | Dashboard analytics |
| `get-complaint-details` | Single complaint with history |
| `update-complaint-status` | Admin status management |
| `auto-escalate` | Automated escalation cron |

### Database

| Table | Purpose |
|-------|---------|
| `complaints` | Main complaints data |
| `profiles` | User profile information |
| `user_roles` | Admin/moderator roles |
| `escalation_history` | Escalation audit trail |

---

## Technology Stack

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                         │
├─────────────────────────────────────────────────────┤
│  React 18 + TypeScript + Vite                       │
│  Tailwind CSS + shadcn/ui                           │
│  React Router DOM + TanStack Query                  │
│  Lucide Icons + Recharts                            │
└─────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                   BACKEND                           │
├─────────────────────────────────────────────────────┤
│  Supabase / Google Cloud                            │
│  PostgreSQL Database                                │
│  Edge Functions (Deno) / Cloud Functions (Node.js)  │
│  Row Level Security (RLS)                           │
└─────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                 EXTERNAL APIs                       │
├─────────────────────────────────────────────────────┤
│  OpenStreetMap Nominatim (Geocoding)                │
│  Google Gemini (AI Analysis)                        │
│  Resend (Email Notifications)                       │
│  Google Maps (Optional)                             │
└─────────────────────────────────────────────────────┘
```

---

## Data Flow

```
User Action → React Component → Custom Hook → Supabase Client → Database
                                     │
                                     ▼
                              Edge Function (if needed)
                                     │
                                     ▼
                              External API (AI, Email, etc.)
```

---

## Authentication Flow

```
1. User clicks Login/Signup
2. Auth.tsx renders form
3. useAuth hook calls Supabase Auth
4. Supabase creates session
5. Trigger creates profile in profiles table
6. User redirected to home
7. useAuth provides user context app-wide
```

---

## Complaint Submission Flow

```
1. User clicks "Report Issue" button
2. CaptureSheet modal opens
3. useLocation fetches GPS coordinates
4. User captures/uploads image
5. useAIAnalysis sends to analyze-image function
6. AI returns sector, description, urgency
7. User confirms and submits
8. useComplaints.createComplaint inserts to DB
9. Success toast shown
10. Complaint appears in feed
```
