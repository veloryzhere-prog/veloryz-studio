-- V2 combined onboarding: private durable outbox, no public table permissions.
create table if not exists veloryz_studio.studio_v2_onboarding_jobs (
 request_id text primary key references veloryz_studio.studio_enquiries(id),
 reference text not null unique,
 state text not null default 'pending' check(state in ('pending','processing','sending','sent','uncertain','failed')),
 attempts integer not null default 0,
 lease uuid,
 invite_id text not null default gen_random_uuid()::text,
 project_id text,
 provider_message_id text not null default '',
 error_label text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table veloryz_studio.studio_v2_onboarding_jobs enable row level security;
revoke all on veloryz_studio.studio_v2_onboarding_jobs from public,anon,authenticated;
grant select,insert,update on veloryz_studio.studio_v2_onboarding_jobs to service_role;

create or replace function public.veloryz_v2_onboarding_claim(p_reference text,p_lease uuid)
returns jsonb language plpgsql set search_path='' as $$
declare j veloryz_studio.studio_v2_onboarding_jobs;
begin
 update veloryz_studio.studio_v2_onboarding_jobs set state='uncertain',error_label='Worker stopped after send began; check provider before any resend',updated_at=now()
 where state='sending' and updated_at<now()-interval '5 minutes';
 update veloryz_studio.studio_v2_onboarding_jobs set state='failed',error_label='Preparation retry limit reached',updated_at=now() where state='processing' and attempts>=5 and updated_at<now()-interval '5 minutes';
 select * into j from veloryz_studio.studio_v2_onboarding_jobs
 where (p_reference='' or reference=p_reference) and attempts<5
 and ((state='pending' and (attempts=0 or updated_at<now()-interval '1 minute')) or (state='processing' and updated_at<now()-interval '5 minutes'))
 order by created_at for update skip locked limit 1;
 if not found then return jsonb_build_object('claimed',false);end if;
 update veloryz_studio.studio_v2_onboarding_jobs set state='processing',lease=p_lease,attempts=attempts+1,updated_at=now() where request_id=j.request_id;
 return jsonb_build_object('claimed',true,'request_id',j.request_id,'reference',j.reference,'invite_id',j.invite_id);
end $$;
create or replace function public.veloryz_v2_onboarding_prepare(p_reference text,p_lease uuid,p_project text,p_hash text,p_expires text)
returns boolean language plpgsql set search_path='' as $$
declare j veloryz_studio.studio_v2_onboarding_jobs;
begin
 select * into j from veloryz_studio.studio_v2_onboarding_jobs where reference=p_reference and lease=p_lease and state='processing' for update;
 if not found then return false;end if;
 if p_hash !~ '^[0-9a-f]{64}$' or not exists(select 1 from veloryz_studio.studio_client_projects where id=p_project and enquiry_id=j.request_id) then raise exception 'Invalid onboarding linkage';end if;
 insert into veloryz_studio.studio_client_invites(id,project_id,token_hash,expires_at,revoked_at,created_at)
 values(j.invite_id,p_project,p_hash,p_expires,'',now()::text)
 on conflict(id) do update set token_hash=excluded.token_hash,expires_at=excluded.expires_at,revoked_at='';
 update veloryz_studio.studio_v2_onboarding_jobs set state='sending',project_id=p_project,updated_at=now() where request_id=j.request_id;
 return true;
end $$;
create or replace function public.veloryz_v2_onboarding_finish(p_reference text,p_lease uuid,p_state text,p_message text,p_provider text)
returns boolean language plpgsql set search_path='' as $$
declare n integer;
begin
 if p_state not in ('pending','sent','uncertain','failed') then raise exception 'Invalid state';end if;
 update veloryz_studio.studio_v2_onboarding_jobs set state=case when p_state='pending' and attempts>=5 then 'failed' else p_state end,
 error_label=left(p_message,180),provider_message_id=left(p_provider,180),updated_at=now()
 where reference=p_reference and lease=p_lease and ((state='processing' and p_state in ('pending','failed')) or (state='sending' and p_state in ('sent','uncertain')));
 get diagnostics n=row_count;return n=1;
end $$;
revoke all on function public.veloryz_v2_onboarding_claim(text,uuid),public.veloryz_v2_onboarding_prepare(text,uuid,text,text,text),public.veloryz_v2_onboarding_finish(text,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.veloryz_v2_onboarding_claim(text,uuid),public.veloryz_v2_onboarding_prepare(text,uuid,text,text,text),public.veloryz_v2_onboarding_finish(text,uuid,text,text,text) to service_role;

-- Route new V2 registrations into one outbox rather than legacy receipt+detail emails.
create or replace function veloryz_studio.queue_legacy_project_receipt_v1()
returns trigger language plpgsql set search_path='pg_catalog' as $$
begin
 if new.reference ~ '^VZ-[A-F0-9]{12}$' and (new.service='Custom project' or new.service like 'Design request:%') then
 if new.message like '%Source: VELORYZ Studio Blueprint V2%' or new.message like '%Source: VELORYZ V2 quick enquiry%' then
 insert into veloryz_studio.studio_v2_onboarding_jobs(request_id,reference) values(new.id,new.reference) on conflict do nothing;
 else
 insert into veloryz_studio.studio_legacy_receipt_jobs(request_id,reference,recipient,snapshot)
 values(new.id,new.reference,new.email,jsonb_build_object('name',new.name,'email',new.email,'company',new.company,'phone',new.phone,'service',new.service,'budget',new.budget,'brief',new.message,'registered_at',new.created_at)) on conflict do nothing;
 end if;end if;
 return new;
end $$;

INSERT INTO veloryz_studio.query_contracts(key,query) VALUES ('93e5bd8a077184eaac295ccdd5defb220657a431309e71cf25fe2a634889d009','INSERT INTO veloryz_studio.studio_client_email_events (id,project_id,kind,recipient,sender,transport,state,provider_message_id,error_label,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id') ON CONFLICT(key) DO NOTHING;

INSERT INTO veloryz_studio.query_contracts(key,query) VALUES ('df7ddf913ce557ca72558c8393a3d0d9f4b877629a3d3128e863ec58bd67c1d4','SELECT id,kind,recipient,sender,transport,state,error_label,created_at FROM veloryz_studio.studio_client_email_events WHERE project_id=? ORDER BY created_at DESC LIMIT 35') ON CONFLICT(key) DO NOTHING;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create table if not exists veloryz_studio.v2_worker_config(id boolean primary key default true check(id),token_hash text not null);
alter table veloryz_studio.v2_worker_config enable row level security;
revoke all on veloryz_studio.v2_worker_config from public,anon,authenticated;
grant select on veloryz_studio.v2_worker_config to service_role;
do $$declare token text;begin
 if not exists(select 1 from vault.secrets where name='veloryz_v2_onboarding_worker') then
 token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 perform vault.create_secret(token,'veloryz_v2_onboarding_worker','Private cron-to-onboarding authentication');
 insert into veloryz_studio.v2_worker_config values(true,encode(sha256(convert_to(token,'UTF8')),'hex')) on conflict(id) do update set token_hash=excluded.token_hash;
 end if;
end $$;
create or replace function public.veloryz_v2_worker_authorized(p_token text) returns boolean language sql stable set search_path='' as $$
 select coalesce(length(p_token)=64 and exists(select 1 from veloryz_studio.v2_worker_config where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')),false)
$$;
revoke all on function public.veloryz_v2_worker_authorized(text) from public,anon,authenticated;
grant execute on function public.veloryz_v2_worker_authorized(text) to service_role;


select cron.schedule('veloryz-v2-combined-onboarding','* * * * *',$cron$
 select net.http_post(
 url:='https://vgxdfjlqstpbtezxmxtq.supabase.co/functions/v1/veloryz-v2-intake/drain',
 headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZneGRmamxxc3RwYnRlenhteHRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ1NjQyNzIsImV4cCI6MjExMDE0MDI3Mn0.oq06su1V97mPRR3WOd-U4BxC2xOnB4g6EG4cJ93QUDI','x-onboarding-worker',(select decrypted_secret from vault.decrypted_secrets where name='veloryz_v2_onboarding_worker')),
 body:='{}'::jsonb,timeout_milliseconds:=10000
 ) where exists(select 1 from veloryz_studio.studio_v2_onboarding_jobs where state in ('pending','processing','sending'));
$cron$);
alter table veloryz_studio.studio_client_email_events drop constraint studio_client_email_events_kind_check; alter table veloryz_studio.studio_client_email_events add constraint studio_client_email_events_kind_check check(kind in ('acceptance','invitation','client-message','studio-message','onboarding')); alter table veloryz_studio.studio_client_email_events drop constraint studio_client_email_events_state_check; alter table veloryz_studio.studio_client_email_events add constraint studio_client_email_events_state_check check(state in ('pending','sent','not-configured','failed','uncertain')); insert into veloryz_studio.studio_client_email_events(id,project_id,kind,recipient,sender,transport,state,provider_message_id,error_label,created_at,updated_at) select 'onboarding-'||j.request_id,j.project_id,'onboarding',p.client_email,'veloryz.here@gmail.com','gmail-smtp-465','sent',j.provider_message_id,'',j.updated_at::text,j.updated_at::text from veloryz_studio.studio_v2_onboarding_jobs j join veloryz_studio.studio_client_projects p on p.id=j.project_id where j.state='sent' and not exists(select 1 from veloryz_studio.studio_client_email_events e where e.project_id=j.project_id and e.kind='onboarding') on conflict(id) do nothing;
grant select,insert on veloryz_studio.studio_client_email_events to service_role;

