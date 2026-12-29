-- Automatischer Start des Instagram-Abgleichs: jede Stunde.
-- Erst ausführen, wenn die Funktion "insta-sync" und ihre beiden Secrets eingerichtet sind.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Zufälliges Kennwort zwischen Zeitplan und Funktion (muss niemand kennen)
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'insta_sync') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'insta_sync');
  end if;
end $$;

create or replace function public.insta_sync_secret() returns text
language sql stable security definer set search_path = ''
as $$ select decrypted_secret from vault.decrypted_secrets where name = 'insta_sync' $$;
revoke all on function public.insta_sync_secret() from public, anon, authenticated;
grant execute on function public.insta_sync_secret() to service_role;

select cron.schedule('insta-sync', '17 * * * *', $$
  select net.http_post(
    url := 'https://sbnlipedesqxpehxxxlq.supabase.co/functions/v1/insta-sync',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-sync-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'insta_sync')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000);
$$);
