-- =====================================================
-- NagarSeva Complete Database Schema
-- For Google Cloud SQL (PostgreSQL) Replication
-- =====================================================

-- =====================================================
-- 1. ENUMS (Custom Types)
-- =====================================================

CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TYPE public.complaint_status AS ENUM ('pending', 'in_progress', 'escalated', 'resolved');

CREATE TYPE public.govt_sector AS ENUM (
  'police_station',
  'water_department', 
  'electricity_board',
  'municipal_corporation',
  'road_transport',
  'health_department',
  'fire_department',
  'circuit_house',
  'panchayat',
  'education_department'
);

-- =====================================================
-- 2. TABLES
-- =====================================================

-- Profiles Table (User Information)
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE, -- References auth.users(id) in Supabase
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User Roles Table
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, -- References auth.users(id) in Supabase
  role public.app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Complaints Table (Main Table)
CREATE TABLE public.complaints (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID, -- References auth.users(id) in Supabase (nullable for anonymous)
  title TEXT NOT NULL,
  description TEXT,
  sector public.govt_sector NOT NULL,
  status public.complaint_status NOT NULL DEFAULT 'pending',
  
  -- Location Fields
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  address TEXT,
  city TEXT,
  state TEXT,
  
  -- Contact
  contact_phone TEXT,
  
  -- Media
  image_url TEXT,
  video_url TEXT,
  
  -- AI Analysis
  ai_analysis TEXT,
  
  -- Escalation
  escalation_level INTEGER NOT NULL DEFAULT 0,
  escalated_at TIMESTAMP WITH TIME ZONE,
  
  -- Resolution
  resolved_at TIMESTAMP WITH TIME ZONE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Escalation History Table
CREATE TABLE public.escalation_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  from_level INTEGER NOT NULL,
  to_level INTEGER NOT NULL,
  reason TEXT,
  escalated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- =====================================================
-- 3. INDEXES (For Performance)
-- =====================================================

CREATE INDEX idx_complaints_user_id ON public.complaints(user_id);
CREATE INDEX idx_complaints_status ON public.complaints(status);
CREATE INDEX idx_complaints_sector ON public.complaints(sector);
CREATE INDEX idx_complaints_city ON public.complaints(city);
CREATE INDEX idx_complaints_created_at ON public.complaints(created_at DESC);
CREATE INDEX idx_complaints_escalation_level ON public.complaints(escalation_level);
CREATE INDEX idx_escalation_history_complaint_id ON public.escalation_history(complaint_id);
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);

-- =====================================================
-- 4. DATABASE FUNCTIONS
-- =====================================================

-- Function: Check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
END;
$$;

-- Function: Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Function: Auto-create profile on user signup
-- (For Supabase Auth - modify for Google Cloud Identity Platform)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name');
  
  -- Assign default 'user' role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- =====================================================
-- 5. TRIGGERS
-- =====================================================

-- Trigger: Auto-update updated_at for complaints
CREATE TRIGGER update_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Auto-update updated_at for profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Auto-create profile on new user signup
-- (This trigger is for Supabase Auth - for Google Cloud, connect to your auth system)
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW
--   EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escalation_history ENABLE ROW LEVEL SECURITY;

-- ----- COMPLAINTS POLICIES -----

-- Anyone can view all complaints (public feed)
CREATE POLICY "Anyone can view complaints"
  ON public.complaints
  FOR SELECT
  USING (true);

-- Authenticated users can create their own complaints
CREATE POLICY "Authenticated users can create complaints"
  ON public.complaints
  FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Users can update their own complaints
CREATE POLICY "Users can update own complaints"
  ON public.complaints
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own complaints
CREATE POLICY "Users can delete own complaints"
  ON public.complaints
  FOR DELETE
  USING (auth.uid() = user_id);

-- Admins can update any complaint
CREATE POLICY "Admins can update any complaint"
  ON public.complaints
  FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

-- ----- PROFILES POLICIES -----

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- ----- USER ROLES POLICIES -----

-- Users can view their own role
CREATE POLICY "Users can view own role"
  ON public.user_roles
  FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can manage all roles
CREATE POLICY "Admins can manage roles"
  ON public.user_roles
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- ----- ESCALATION HISTORY POLICIES -----

-- Anyone can view escalation history
CREATE POLICY "Anyone can view escalation history"
  ON public.escalation_history
  FOR SELECT
  USING (true);

-- Only system/admin can insert escalation history
CREATE POLICY "Admin can insert escalation history"
  ON public.escalation_history
  FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- 7. STORAGE BUCKETS (For Supabase Storage)
-- =====================================================

-- Create storage bucket for complaint images
-- INSERT INTO storage.buckets (id, name, public) VALUES ('complaints', 'complaints', true);

-- Storage policy: Anyone can view complaint images
-- CREATE POLICY "Public can view complaint images"
--   ON storage.objects FOR SELECT
--   USING (bucket_id = 'complaints');

-- Storage policy: Authenticated users can upload images
-- CREATE POLICY "Authenticated users can upload images"
--   ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'complaints' AND auth.role() = 'authenticated');

-- =====================================================
-- 8. SAMPLE DATA (Optional - for testing)
-- =====================================================

-- Insert sample admin user role (replace with actual user_id)
-- INSERT INTO public.user_roles (user_id, role) VALUES ('your-admin-user-id', 'admin');

-- Insert sample complaint
-- INSERT INTO public.complaints (
--   title, description, sector, latitude, longitude, address, city, state, contact_phone
-- ) VALUES (
--   'Pothole on Main Road',
--   'Large pothole causing accidents',
--   'road_transport',
--   28.6139,
--   77.2090,
--   'Main Road, Sector 15',
--   'Delhi',
--   'Delhi',
--   '9876543210'
-- );

-- =====================================================
-- END OF SCHEMA
-- =====================================================
