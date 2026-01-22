-- Create indexes for faster queries on complaints table
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON public.complaints(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_sector ON public.complaints(sector);
CREATE INDEX IF NOT EXISTS idx_complaints_city ON public.complaints(city);
CREATE INDEX IF NOT EXISTS idx_complaints_state ON public.complaints(state);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);

-- Composite index for common query patterns
CREATE INDEX IF NOT EXISTS idx_complaints_sector_created ON public.complaints(sector, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_city_created ON public.complaints(city, created_at DESC);