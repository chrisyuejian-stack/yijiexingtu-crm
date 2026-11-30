-- First inspect and handle rows with durations outside 30/45/60. Nullable unit_minutes columns are intentionally retained.
SELECT tenant_id,id,duration FROM lessons WHERE duration NOT IN (30,45,60);
SELECT tenant_id,id,duration FROM schedule_templates WHERE duration NOT IN (30,45,60);
DROP TRIGGER course_limits_lessons_insert;
CREATE TRIGGER course_limits_lessons_insert BEFORE INSERT ON lessons WHEN NOT EXISTS(SELECT 1 FROM trusted_imports WHERE tenant_id=NEW.tenant_id) AND ((NEW.units<1 OR NEW.duration NOT IN (30,45,60))) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
DROP TRIGGER course_limits_lessons_update;
CREATE TRIGGER course_limits_lessons_update BEFORE UPDATE ON lessons WHEN ((NEW.units IS NOT OLD.units AND NEW.units<1) OR (NEW.duration IS NOT OLD.duration AND NEW.duration NOT IN (30,45,60))) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
DROP TRIGGER course_limits_schedule_templates_insert;
CREATE TRIGGER course_limits_schedule_templates_insert BEFORE INSERT ON schedule_templates WHEN NOT EXISTS(SELECT 1 FROM trusted_imports WHERE tenant_id=NEW.tenant_id) AND ((NEW.units<1 OR NEW.duration NOT IN (30,45,60))) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
DROP TRIGGER course_limits_schedule_templates_update;
CREATE TRIGGER course_limits_schedule_templates_update BEFORE UPDATE ON schedule_templates WHEN ((NEW.units IS NOT OLD.units AND NEW.units<1) OR (NEW.duration IS NOT OLD.duration AND NEW.duration NOT IN (30,45,60))) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
