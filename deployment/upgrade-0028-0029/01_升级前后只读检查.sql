SELECT name,sql FROM sqlite_master WHERE type='trigger' AND name IN ('course_limits_lessons_insert','course_limits_lessons_update','course_limits_schedule_templates_insert','course_limits_schedule_templates_update') ORDER BY name;
PRAGMA table_info(lessons);
PRAGMA table_info(schedule_templates);
