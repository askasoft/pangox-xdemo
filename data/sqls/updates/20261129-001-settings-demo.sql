UPDATE "SCHEMA".settings SET name = 'demo_pets_reset_schedule' WHERE name = 'schedule_pets_reset';
UPDATE "SCHEMA".settings SET name = ('demo_' || name) WHERE name LIKE 'sample_%';
