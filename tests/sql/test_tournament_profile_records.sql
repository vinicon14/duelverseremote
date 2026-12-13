-- Integration regression, run only against an isolated test database with migrations applied.
-- These three expectations were also exercised against temporary account fixtures via Cloud tools.
BEGIN;
-- Prerequisite: a temporary account fixture with this user_id and zero wins/losses exists.
-- Create that fixture through the auth test tooling, never by editing auth.users.
INSERT INTO public.tournaments(id,name,max_participants,start_date,end_date,created_by,tcg_type)
VALUES ('20a50b08-1e5e-4e50-a002-9190a9a0de51','Regression',2,now(),now()+interval '1 day','60efaf46-c70f-4303-a653-8ece0ff67cd7','yugioh');
INSERT INTO public.tournament_matches(id,tournament_id,round,player1_id,status,winner_id,player1_result)
VALUES ('20a50b08-1e5e-4e50-a002-9190a9a0de52','20a50b08-1e5e-4e50-a002-9190a9a0de51',1,'60efaf46-c70f-4303-a653-8ece0ff67cd7','completed','60efaf46-c70f-4303-a653-8ece0ff67cd7','win');
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id='60efaf46-c70f-4303-a653-8ece0ff67cd7' AND wins=1 AND losses=0) THEN RAISE EXCEPTION 'Bye must award one win'; END IF; END $$;
UPDATE public.tournament_matches SET status='completed',player1_result='win' WHERE id='20a50b08-1e5e-4e50-a002-9190a9a0de52';
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id='60efaf46-c70f-4303-a653-8ece0ff67cd7' AND wins=1 AND losses=0) THEN RAISE EXCEPTION 'Repeated outcome must be idempotent'; END IF; END $$;
UPDATE public.tournament_matches SET winner_id=null,player1_result='loss' WHERE id='20a50b08-1e5e-4e50-a002-9190a9a0de52';
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id='60efaf46-c70f-4303-a653-8ece0ff67cd7' AND wins=0 AND losses=1) THEN RAISE EXCEPTION 'Edited outcome must reverse previous score'; END IF; END $$;
ROLLBACK;
