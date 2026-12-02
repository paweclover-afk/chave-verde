-- Ativação individual. Não copia nem altera registros de outras contas.
begin;
insert into public.ritmo_members(user_id,active)
select id,true from auth.users where lower(email)='adilsonmbatista12@icloud.com' and email_confirmed_at is not null
on conflict(user_id) do update set active=true;
insert into public.ritmo_plans(user_id,payload)
select id,'{"profile":{"name":"Adilson","fullName":"Adilson","legacyRoutine":false,"countdown":false},"workouts":[],"meals":[],"mobility":[],"guide":{}}'::jsonb
from auth.users where lower(email)='adilsonmbatista12@icloud.com' and email_confirmed_at is not null
on conflict(user_id) do nothing;
commit;
