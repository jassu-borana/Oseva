-- Add city and state columns to complaints table
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS state text;

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_complaints_city ON public.complaints(city);
CREATE INDEX IF NOT EXISTS idx_complaints_state ON public.complaints(state);