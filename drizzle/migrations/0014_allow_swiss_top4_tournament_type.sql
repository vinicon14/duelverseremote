ALTER TABLE public.tournaments
  DROP CONSTRAINT tournaments_tournament_type_check;

ALTER TABLE public.tournaments
  ADD CONSTRAINT tournaments_tournament_type_check
  CHECK (tournament_type = ANY (ARRAY[
    'single_elimination'::text,
    'double_elimination'::text,
    'swiss'::text,
    'swiss_top4'::text,
    'round_robin'::text
  ]));