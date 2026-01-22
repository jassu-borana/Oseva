-- Add contact_phone column to complaints table for anonymous users
ALTER TABLE public.complaints 
ADD COLUMN contact_phone text;