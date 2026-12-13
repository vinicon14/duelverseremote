\set ON_ERROR_STOP 1
\pset pager off

-- Regression: the creation UI and RPC support Swiss + Top 4, so the table
-- constraint must accept that exact persisted value without dropping legacy formats.
DO $$
DECLARE
  v_definition text;
BEGIN
  SELECT pg_get_constraintdef(c.oid)
    INTO v_definition
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
   WHERE n.nspname = 'public'
     AND t.relname = 'tournaments'
     AND c.conname = 'tournaments_tournament_type_check';

  IF v_definition IS NULL THEN
    RAISE EXCEPTION 'tournaments_tournament_type_check is missing';
  END IF;

  IF v_definition NOT LIKE '%swiss_top4%' THEN
    RAISE EXCEPTION 'Swiss + Top 4 is rejected by %', v_definition;
  END IF;

  IF v_definition NOT LIKE '%single_elimination%'
     OR v_definition NOT LIKE '%double_elimination%'
     OR v_definition NOT LIKE '%swiss%'
     OR v_definition NOT LIKE '%round_robin%' THEN
    RAISE EXCEPTION 'A legacy tournament format was removed: %', v_definition;
  END IF;
END;
$$;

SELECT 'PASS: Swiss + Top 4 accepted and legacy tournament formats preserved' AS result;
