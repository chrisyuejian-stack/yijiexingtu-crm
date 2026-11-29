-- duration stores total minutes; null marks legacy rows. No historical rows are rewritten.
ALTER TABLE lessons ADD COLUMN unit_minutes INTEGER CHECK(unit_minutes IN (30,45,60));
ALTER TABLE schedule_templates ADD COLUMN unit_minutes INTEGER CHECK(unit_minutes IN (30,45,60));
DROP TRIGGER course_limits_lessons_insert;
CREATE TRIGGER course_limits_lessons_insert BEFORE INSERT ON lessons WHEN NOT EXISTS(SELECT 1 FROM trusted_imports WHERE tenant_id=NEW.tenant_id) AND (NEW.units<1 OR typeof(NEW.duration)<>'integer' OR NEW.duration<1 OR NEW.duration>1440) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
DROP TRIGGER course_limits_lessons_update;
CREATE TRIGGER course_limits_lessons_update BEFORE UPDATE ON lessons WHEN ((NEW.units IS NOT OLD.units AND NEW.units<1) OR (NEW.duration IS NOT OLD.duration AND (typeof(NEW.duration)<>'integer' OR NEW.duration<1 OR NEW.duration>1440))) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
DROP TRIGGER course_limits_schedule_templates_insert;
CREATE TRIGGER course_limits_schedule_templates_insert BEFORE INSERT ON schedule_templates WHEN NOT EXISTS(SELECT 1 FROM trusted_imports WHERE tenant_id=NEW.tenant_id) AND (NEW.units<1 OR typeof(NEW.duration)<>'integer' OR NEW.duration<1 OR NEW.duration>1440) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
DROP TRIGGER course_limits_schedule_templates_update;
CREATE TRIGGER course_limits_schedule_templates_update BEFORE UPDATE ON schedule_templates WHEN ((NEW.units IS NOT OLD.units AND NEW.units<1) OR (NEW.duration IS NOT OLD.duration AND (typeof(NEW.duration)<>'integer' OR NEW.duration<1 OR NEW.duration>1440))) BEGIN SELECT RAISE(ABORT,'course_duration_or_units'); END;
-- 回滚说明：恢复原四个触发器会重新限制为 30/45/60。须先处理其他时长的现有课次；保留可空列以免丢失编辑选择。
