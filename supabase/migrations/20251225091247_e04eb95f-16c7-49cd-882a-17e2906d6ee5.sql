-- Drop existing permissive policies on complaints
DROP POLICY IF EXISTS "Anyone can view complaints" ON public.complaints;
DROP POLICY IF EXISTS "Anyone can create complaints" ON public.complaints;

-- Create more secure policies for complaints
-- Allow viewing complaints but user_id should be hidden in application layer
CREATE POLICY "Authenticated users can view all complaints" 
ON public.complaints 
FOR SELECT 
TO authenticated
USING (true);

-- Allow anonymous users to view complaints (for public feed) but app should not expose user_id
CREATE POLICY "Anonymous users can view complaints" 
ON public.complaints 
FOR SELECT 
TO anon
USING (true);

-- Only authenticated users can create complaints  
CREATE POLICY "Authenticated users can create complaints" 
ON public.complaints 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow anonymous complaint submission (user_id will be null)
CREATE POLICY "Anonymous users can create complaints" 
ON public.complaints 
FOR INSERT 
TO anon
WITH CHECK (user_id IS NULL);

-- Drop existing escalation history policy
DROP POLICY IF EXISTS "Anyone can view escalation history" ON public.escalation_history;

-- Only complaint owners and authenticated users can view escalation history
CREATE POLICY "Authenticated users can view escalation history" 
ON public.escalation_history 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.complaints 
    WHERE complaints.id = escalation_history.complaint_id
  )
);

-- Enable leaked password protection by updating auth settings
-- Note: This is done via auth configuration, not SQL