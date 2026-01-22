-- Fix escalation_history policy to only show history for user's own complaints
DROP POLICY IF EXISTS "Authenticated users can view escalation history" ON public.escalation_history;

CREATE POLICY "Users can view escalation history for their own complaints" 
ON public.escalation_history 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.complaints 
    WHERE complaints.id = escalation_history.complaint_id
    AND (complaints.user_id = auth.uid() OR complaints.user_id IS NULL)
  )
);