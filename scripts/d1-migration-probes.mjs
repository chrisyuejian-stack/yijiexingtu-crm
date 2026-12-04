// One read-only probe per migration newer than the verified 0001–0028 baseline.
// Signatures locate a candidate version; the core must still verify its entire schema.
export const migrationProbes=[{
 number:29,
 sql:`WITH footprint AS (
  SELECT
   (SELECT COUNT(*) FROM pragma_table_info('lessons') WHERE name='unit_minutes') +
   (SELECT COUNT(*) FROM pragma_table_info('schedule_templates') WHERE name='unit_minutes') AS unit_columns,
   (SELECT COUNT(*) FROM sqlite_master WHERE type='trigger'
    AND name IN ('course_limits_lessons_insert','course_limits_lessons_update',
                 'course_limits_schedule_templates_insert','course_limits_schedule_templates_update')
    AND instr(lower(replace(replace(replace(replace(sql,' ',''),char(9),''),char(10),''),char(13),'')),
              'typeof(new.duration)')>0) AS duration_triggers
 )
 SELECT 29 AS number,unit_columns,duration_triggers,
  CASE WHEN unit_columns=2 AND duration_triggers=4 THEN 'applied'
       WHEN unit_columns=0 AND duration_triggers=0 THEN 'absent'
       ELSE 'partial' END AS state
 FROM footprint`,
}];
