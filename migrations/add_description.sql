-- Adds the full coding problem statement imported from the local solutions dataset.
ALTER TABLE problems
ADD COLUMN IF NOT EXISTS description TEXT;
