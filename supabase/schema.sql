-- ============================================================================
-- AARU INDIA — Production PostgreSQL + Supabase Auth Schema
-- Strict Row-Level Security (RLS) & Zero-Public-Disclosure Tenant Isolation
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. PROFILES (Linked 1:1 with auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null unique,
    full_name text,
    avatar_url text,
    company_name text,
    role_title text,
    target_industry text,
    system_role text not null default 'user'
        check (system_role in ('user', 'founder_admin')),
    is_suspended boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles (lower(email));
create index if not exists idx_profiles_system_role on public.profiles (system_role);

-- ----------------------------------------------------------------------------
-- 2. USER SUBSCRIPTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.user_subscriptions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null unique references public.profiles(id) on delete cascade,
    plan_tier text not null default 'free'
        check (plan_tier in ('free', 'pro', 'business', 'enterprise', 'founder_pro')),
    status text not null default 'active'
        check (status in ('active', 'past_due', 'canceled')),
    provider text not null default 'manual'
        check (provider in ('razorpay', 'stripe', 'manual')),
    provider_sub_id text,
    current_period_start timestamptz not null default now(),
    current_period_end timestamptz not null default (now() + interval '30 days'),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_user_subscriptions_user_id on public.user_subscriptions (user_id);
create index if not exists idx_user_subscriptions_provider_sub_id on public.user_subscriptions (provider_sub_id);

-- ----------------------------------------------------------------------------
-- 3. USAGE CREDITS
-- ----------------------------------------------------------------------------
create table if not exists public.usage_credits (
    user_id uuid primary key references public.profiles(id) on delete cascade,
    simulations_remaining integer not null default 2 check (simulations_remaining >= 0),
    interviews_remaining integer not null default 10 check (interviews_remaining >= 0),
    focus_groups_remaining integer not null default 1 check (focus_groups_remaining >= 0),
    reset_at timestamptz not null default (now() + interval '30 days'),
    updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. SIMULATIONS (Strictly Private Per user_id)
-- ----------------------------------------------------------------------------
create table if not exists public.simulations (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    title text not null,
    product_specs jsonb not null default '{}'::jsonb,
    pillar_outputs jsonb not null default '{}'::jsonb,
    status text not null default 'pending'
        check (status in ('pending', 'completed', 'failed')),
    created_at timestamptz not null default now()
);

create index if not exists idx_simulations_user_created on public.simulations (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 5. INTERVIEW CHATS (Strictly Private Per user_id)
-- ----------------------------------------------------------------------------
create table if not exists public.interview_chats (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    simulation_id uuid references public.simulations(id) on delete set null,
    persona_profile jsonb not null default '{}'::jsonb,
    messages jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_interview_chats_user_updated on public.interview_chats (user_id, updated_at desc);
create index if not exists idx_interview_chats_simulation_id on public.interview_chats (simulation_id);

-- ----------------------------------------------------------------------------
-- 6. FOCUS GROUPS (Strictly Private Per user_id)
-- ----------------------------------------------------------------------------
create table if not exists public.focus_groups (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    simulation_id uuid references public.simulations(id) on delete set null,
    config jsonb not null default '{}'::jsonb,
    transcript jsonb not null default '[]'::jsonb,
    summary jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create index if not exists idx_focus_groups_user_created on public.focus_groups (user_id, created_at desc);
create index if not exists idx_focus_groups_simulation_id on public.focus_groups (simulation_id);

-- ----------------------------------------------------------------------------
-- 7. AUDIT LOGS
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
    id uuid primary key default gen_random_uuid(),
    actor_id uuid references public.profiles(id) on delete set null,
    action text not null,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_actor_created on public.audit_logs (actor_id, created_at desc);

-- ----------------------------------------------------------------------------
-- PRIVATE SECURITY SCHEMA (Hidden from PostgREST API) & TRIGGERS
-- ----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch
before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists trg_subscriptions_touch on public.user_subscriptions;
create trigger trg_subscriptions_touch
before update on public.user_subscriptions
for each row execute function public.touch_updated_at();

drop trigger if exists trg_credits_touch on public.usage_credits;
create trigger trg_credits_touch
before update on public.usage_credits
for each row execute function public.touch_updated_at();

drop trigger if exists trg_interview_chats_touch on public.interview_chats;
create trigger trg_interview_chats_touch
before update on public.interview_chats
for each row execute function public.touch_updated_at();

-- Helper: returns true only when caller is an active, unsuspended founder_admin
create or replace function private.is_founder_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and p.system_role = 'founder_admin'
          and p.is_suspended = false
    );
$$;

revoke all on function private.is_founder_admin() from public, anon;
grant execute on function private.is_founder_admin() to authenticated, service_role;

-- Prevent regular users from self-modifying system_role or is_suspended
create or replace function private.guard_profile_privilege_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if current_user not in ('postgres', 'service_role', 'supabase_admin')
       and not private.is_founder_admin() then
        new.system_role := old.system_role;
        new.is_suspended := old.is_suspended;
    end if;
    return new;
end;
$$;

revoke all on function private.guard_profile_privilege_columns() from public, anon, authenticated;

drop trigger if exists trg_profiles_privilege_guard on public.profiles;
create trigger trg_profiles_privilege_guard
before update on public.profiles
for each row execute function private.guard_profile_privilege_columns();

-- ----------------------------------------------------------------------------
-- AUTH SIGNUP TRIGGER: private.handle_new_user()
-- Auto-populates profile from Google OAuth / Auth metadata, detects founders,
-- and provisions initial free tier subscription & usage credits.
-- ----------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_email text;
    v_name text;
    v_avatar text;
    v_role text;
begin
    v_email := lower(coalesce(new.email, ''));
    v_name := coalesce(
        nullif(new.raw_user_meta_data ->> 'full_name', ''),
        nullif(new.raw_user_meta_data ->> 'name', ''),
        split_part(v_email, '@', 1)
    );
    v_avatar := coalesce(
        nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
        nullif(new.raw_user_meta_data ->> 'picture', '')
    );

    if v_email in ('raaylucifer1@gmail.com', 'kumarikashish627@gmail.com') then
        v_role := 'founder_admin';
    else
        v_role := 'user';
    end if;

    insert into public.profiles (id, email, full_name, avatar_url, system_role)
    values (new.id, v_email, v_name, v_avatar, v_role)
    on conflict (id) do update
        set email = excluded.email,
            full_name = coalesce(public.profiles.full_name, excluded.full_name),
            avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);

    insert into public.user_subscriptions (user_id, plan_tier, status, provider)
    values (new.id, 'free', 'active', 'manual')
    on conflict (user_id) do nothing;

    insert into public.usage_credits (user_id, simulations_remaining, interviews_remaining, focus_groups_remaining)
    values (new.id, 2, 10, 1)
    on conflict (user_id) do nothing;

    insert into public.audit_logs (actor_id, action, metadata)
    values (
        new.id,
        'user.registered',
        jsonb_build_object(
            'provider', coalesce(new.raw_app_meta_data ->> 'provider', 'email'),
            'assigned_role', v_role
        )
    );

    return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- ----------------------------------------------------------------------------
-- ATOMIC CREDIT CONSUMPTION RPC (Service Role / Trusted Backend Only)
-- ----------------------------------------------------------------------------
create or replace function public.consume_credit(p_user_id uuid, p_credit_type text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_email text;
    v_suspended boolean;
    v_remaining integer;
begin
    select lower(email), is_suspended into v_email, v_suspended
    from public.profiles
    where id = p_user_id;

    if v_suspended is null then
        return jsonb_build_object('ok', false, 'error', 'profile_not_found');
    end if;

    if v_suspended then
        return jsonb_build_object('ok', false, 'error', 'account_suspended');
    end if;

    if v_email in ('raaylucifer1@gmail.com', 'kumarikashish627@gmail.com') then
        return jsonb_build_object('ok', true, 'remaining', 999999, 'unlimited', true);
    end if;

    if p_credit_type = 'simulation' then
        update public.usage_credits
        set simulations_remaining = simulations_remaining - 1
        where user_id = p_user_id and simulations_remaining > 0
        returning simulations_remaining into v_remaining;
    elsif p_credit_type = 'interview' then
        update public.usage_credits
        set interviews_remaining = interviews_remaining - 1
        where user_id = p_user_id and interviews_remaining > 0
        returning interviews_remaining into v_remaining;
    elsif p_credit_type = 'focus_group' then
        update public.usage_credits
        set focus_groups_remaining = focus_groups_remaining - 1
        where user_id = p_user_id and focus_groups_remaining > 0
        returning focus_groups_remaining into v_remaining;
    else
        return jsonb_build_object('ok', false, 'error', 'invalid_credit_type');
    end if;

    if v_remaining is null then
        return jsonb_build_object('ok', false, 'error', 'insufficient_credits');
    end if;

    return jsonb_build_object('ok', true, 'remaining', v_remaining);
end;
$$;

revoke all on function public.consume_credit(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_credit(uuid, text) to service_role;

-- ----------------------------------------------------------------------------
-- PRIVACY-SAFE AGGREGATE METADATA VIEW FOR FOUNDERS ADMIN PANEL
-- Exposes profile/plan/credit metadata ONLY (security_invoker = true).
-- Simulation specs/outputs remain isolated; service-role admin API fetches counts.
-- ----------------------------------------------------------------------------
create or replace view public.founder_workspace_telemetry
with (security_invoker = true) as
select
    p.id as user_id,
    p.email,
    p.full_name,
    p.company_name,
    p.system_role,
    p.is_suspended,
    p.created_at as joined_at,
    s.plan_tier,
    s.status as subscription_status,
    c.simulations_remaining,
    c.interviews_remaining,
    c.focus_groups_remaining
from public.profiles p
left join public.user_subscriptions s on s.user_id = p.id
left join public.usage_credits c on c.user_id = p.id;

revoke all on public.founder_workspace_telemetry from public, anon;
grant select on public.founder_workspace_telemetry to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- STRICT ROW-LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.usage_credits enable row level security;
alter table public.simulations enable row level security;
alter table public.interview_chats enable row level security;
alter table public.focus_groups enable row level security;
alter table public.audit_logs enable row level security;

-- PROFILES: User owns their profile; founder_admin can inspect/moderate profile metadata.
drop policy if exists "profiles_select_own_or_founder" on public.profiles;
create policy "profiles_select_own_or_founder"
on public.profiles for select to authenticated
using ((select auth.uid()) = id or (select private.is_founder_admin()));

drop policy if exists "profiles_update_own_or_founder" on public.profiles;
create policy "profiles_update_own_or_founder"
on public.profiles for update to authenticated
using ((select auth.uid()) = id or (select private.is_founder_admin()))
with check ((select auth.uid()) = id or (select private.is_founder_admin()));

-- USER SUBSCRIPTIONS: User reads own; founder_admin reads/manages metadata (split to avoid duplicate SELECT policies).
drop policy if exists "subscriptions_select_own_or_founder" on public.user_subscriptions;
create policy "subscriptions_select_own_or_founder"
on public.user_subscriptions for select to authenticated
using ((select auth.uid()) = user_id or (select private.is_founder_admin()));

drop policy if exists "subscriptions_admin_manage" on public.user_subscriptions;
drop policy if exists "subscriptions_admin_insert" on public.user_subscriptions;
create policy "subscriptions_admin_insert"
on public.user_subscriptions for insert to authenticated
with check ((select private.is_founder_admin()));

drop policy if exists "subscriptions_admin_update" on public.user_subscriptions;
create policy "subscriptions_admin_update"
on public.user_subscriptions for update to authenticated
using ((select private.is_founder_admin()))
with check ((select private.is_founder_admin()));

drop policy if exists "subscriptions_admin_delete" on public.user_subscriptions;
create policy "subscriptions_admin_delete"
on public.user_subscriptions for delete to authenticated
using ((select private.is_founder_admin()));

-- USAGE CREDITS: User reads own; founder_admin reads/grants credits (split to avoid duplicate SELECT policies).
drop policy if exists "credits_select_own_or_founder" on public.usage_credits;
create policy "credits_select_own_or_founder"
on public.usage_credits for select to authenticated
using ((select auth.uid()) = user_id or (select private.is_founder_admin()));

drop policy if exists "credits_admin_manage" on public.usage_credits;
drop policy if exists "credits_admin_insert" on public.usage_credits;
create policy "credits_admin_insert"
on public.usage_credits for insert to authenticated
with check ((select private.is_founder_admin()));

drop policy if exists "credits_admin_update" on public.usage_credits;
create policy "credits_admin_update"
on public.usage_credits for update to authenticated
using ((select private.is_founder_admin()))
with check ((select private.is_founder_admin()));

drop policy if exists "credits_admin_delete" on public.usage_credits;
create policy "credits_admin_delete"
on public.usage_credits for delete to authenticated
using ((select private.is_founder_admin()));

-- SIMULATIONS: STRICT 100% USER ISOLATION (Not even founder_admin can read other users' product_specs or pillar_outputs)
drop policy if exists "simulations_strict_owner_select" on public.simulations;
create policy "simulations_strict_owner_select"
on public.simulations for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "simulations_strict_owner_insert" on public.simulations;
create policy "simulations_strict_owner_insert"
on public.simulations for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "simulations_strict_owner_update" on public.simulations;
create policy "simulations_strict_owner_update"
on public.simulations for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "simulations_strict_owner_delete" on public.simulations;
create policy "simulations_strict_owner_delete"
on public.simulations for delete to authenticated
using ((select auth.uid()) = user_id);

-- INTERVIEW CHATS: STRICT 100% USER ISOLATION (Zero cross-user or founder read of messages/specs)
drop policy if exists "interviews_strict_owner_select" on public.interview_chats;
create policy "interviews_strict_owner_select"
on public.interview_chats for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "interviews_strict_owner_insert" on public.interview_chats;
create policy "interviews_strict_owner_insert"
on public.interview_chats for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "interviews_strict_owner_update" on public.interview_chats;
create policy "interviews_strict_owner_update"
on public.interview_chats for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "interviews_strict_owner_delete" on public.interview_chats;
create policy "interviews_strict_owner_delete"
on public.interview_chats for delete to authenticated
using ((select auth.uid()) = user_id);

-- FOCUS GROUPS: STRICT 100% USER ISOLATION
drop policy if exists "focus_groups_strict_owner_select" on public.focus_groups;
create policy "focus_groups_strict_owner_select"
on public.focus_groups for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "focus_groups_strict_owner_insert" on public.focus_groups;
create policy "focus_groups_strict_owner_insert"
on public.focus_groups for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "focus_groups_strict_owner_update" on public.focus_groups;
create policy "focus_groups_strict_owner_update"
on public.focus_groups for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "focus_groups_strict_owner_delete" on public.focus_groups;
create policy "focus_groups_strict_owner_delete"
on public.focus_groups for delete to authenticated
using ((select auth.uid()) = user_id);

-- AUDIT LOGS: Users can read their own activity; founder_admin can inspect platform logs.
drop policy if exists "audit_logs_select_own_or_founder" on public.audit_logs;
create policy "audit_logs_select_own_or_founder"
on public.audit_logs for select to authenticated
using ((select auth.uid()) = actor_id or (select private.is_founder_admin()));

drop policy if exists "audit_logs_insert_authenticated" on public.audit_logs;
create policy "audit_logs_insert_authenticated"
on public.audit_logs for insert to authenticated
with check ((select auth.uid()) = actor_id or (select private.is_founder_admin()));
