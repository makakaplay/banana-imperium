
create schema banana_coop;
revoke all on schema banana_coop from public, anon, authenticated;
create table banana_coop.rooms (
 code text primary key, host_token text not null, guest_token text,
 host_seen timestamptz not null default now(), guest_seen timestamptz,
 host_state jsonb, guest_state jsonb
);
alter table banana_coop.rooms enable row level security;
revoke all on banana_coop.rooms from public, anon, authenticated;
create function public.bi_coop_exchange(payload jsonb) returns jsonb
language plpgsql security definer set search_path = pg_catalog, banana_coop
as $$
declare
 c text:=payload->>'room'; t text:=payload->>'token'; operation text:=payload->>'op';
 s jsonb:=nullif(payload->'state','null'::jsonb);
 r banana_coop.rooms%rowtype;
 n timestamptz:=clock_timestamp();
 is_host boolean;
begin
 if c is null or t is null or c !~ '^[0-9a-f]{32}$' or t !~ '^[0-9a-f]{32}$'
 or operation is null or operation not in ('host','join','sync','leave')
 or (s is not null and (jsonb_typeof(s)<>'object' or octet_length(s::text)>6000)) then
 return '{"error":"invalid"}'::jsonb; end if;
 if operation='host' then
 perform pg_advisory_xact_lock(72601621);
 delete from banana_coop.rooms where host_seen<n-interval '45 minutes';
 if not exists(select 1 from banana_coop.rooms where code=c) then
   if (select count(*) from banana_coop.rooms)>=32 then return '{"error":"busy"}'::jsonb; end if;
   insert into banana_coop.rooms(code,host_token,host_seen,host_state) values (c,t,n,s);
 end if;
 end if;
 select * into r from banana_coop.rooms where code=c for update;
 if not found or r.host_seen<n-interval '45 minutes' then return '{"error":"missing"}'::jsonb; end if;
 if operation='host' and r.host_token<>t then return '{"error":"forbidden"}'::jsonb; end if;
 if operation='join' then
   if r.host_token=t then return '{"error":"forbidden"}'::jsonb; end if;
   if r.guest_token is not null and r.guest_token<>t and r.guest_seen>=n-interval '40 seconds' then return '{"error":"full"}'::jsonb; end if;
   update banana_coop.rooms set guest_token=t,guest_seen=n,guest_state=case when guest_token=t then coalesce(s,guest_state) else s end where code=c returning * into r;
 end if;
 is_host:=r.host_token=t;
 if not is_host and r.guest_token is distinct from t then return '{"error":"forbidden"}'::jsonb; end if;
 if operation='leave' then
   if is_host then delete from banana_coop.rooms where code=c;
   else update banana_coop.rooms set guest_token=null,guest_state=null,guest_seen=null where code=c; end if;
   return '{"ok":true}'::jsonb;
 end if;
 if is_host then
   update banana_coop.rooms set host_seen=n,host_state=coalesce(s,host_state) where code=c returning * into r;
 elsif operation='sync' then
   update banana_coop.rooms set guest_seen=n,guest_state=coalesce(s,guest_state) where code=c returning * into r;
 end if;
 return jsonb_build_object('role',case when is_host then 'host' else 'guest' end,'peer',
  case when is_host and r.guest_seen>=n-interval '12 seconds' then r.guest_state
       when not is_host and r.host_seen>=n-interval '12 seconds' then r.host_state
       else null end);
end $$;
revoke all on function public.bi_coop_exchange(jsonb) from public;
grant execute on function public.bi_coop_exchange(jsonb) to anon,authenticated;
