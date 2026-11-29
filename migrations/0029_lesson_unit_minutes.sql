-- duration stores total minutes; null marks legacy rows. No historical rows are rewritten.
ALTER TABLE lessons ADD COLUMN unit_minutes INTEGER CHECK(unit_minutes IN (30,45,60));
ALTER TABLE schedule_templates ADD COLUMN unit_minutes INTEGER CHECK(unit_minutes IN (30,45,60));
