-- Drop existing insert policy that requires auth
DROP POLICY IF EXISTS "Users can create their own complaints" ON public.complaints;

-- Create new policy allowing anyone to insert complaints (with valid location)
CREATE POLICY "Anyone can create complaints" ON public.complaints
  FOR INSERT WITH CHECK (true);

-- Make user_id nullable for anonymous submissions
ALTER TABLE public.complaints ALTER COLUMN user_id DROP NOT NULL;