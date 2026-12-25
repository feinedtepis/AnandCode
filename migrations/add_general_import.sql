ALTER TABLE problems
ADD COLUMN IF NOT EXISTS judge_quality TEXT NOT NULL DEFAULT 'not_ready';

ALTER TABLE test_cases
ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'rule_checked';

-- Keep previously enabled problems from the five-question importer.
UPDATE problems
SET judge_quality = 'rule_checked'
WHERE judge_ready = TRUE AND judge_quality = 'not_ready';
