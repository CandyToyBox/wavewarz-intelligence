-- ============================================================================
-- MEDIA CONSENT — sign-off for the AI vs HumanZ video series.
-- DRAFT, NOT APPLIED. Additive only: two new tables, nothing existing is changed.
--
-- Access model (same as form_submissions and the Playbook): the browser never touches these
-- tables. POST /api/consent validates and inserts with the service role; /admin/consent reads
-- with the service role behind the admin sign-in. RLS is on with NO policies and the public
-- roles have no grants, so nobody can read or change another person's signature.
--
-- A new signature is 'pending' until an admin sees the signer's code posted or sent from that
-- X account. Pending does not count as consent.
-- ============================================================================

create table if not exists public.media_consent_signatures (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  handle          text not null check (handle ~ '^[A-Za-z0-9_]{1,15}$'),
  signer_name     text not null check (char_length(signer_name) between 2 and 120),
  agreed          boolean not null check (agreed),
  is_adult        boolean not null check (is_adult),
  is_authorized   boolean not null check (is_authorized),
  allow_music     boolean not null default false,
  allow_ai_art    boolean not null default false,
  allow_ads       boolean not null default false,
  notes           text check (char_length(notes) <= 1000),
  -- The exact words this person agreed to, plus their fingerprint
  consent_version text not null,
  consent_text    text not null,
  consent_sha256  text not null check (consent_sha256 = encode(sha256(convert_to(consent_text, 'UTF8')), 'hex')),
  code            text not null unique,
  ip_hash         text,
  -- Filled in by an admin
  status          text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected', 'withdrawn')),
  proof_method    text check (proof_method in ('x_post', 'x_dm')),
  proof_url       text,
  status_at       timestamptz,
  check (status <> 'confirmed' or (proof_method is not null and status_at is not null)),
  check (proof_method is distinct from 'x_post' or proof_url is not null)
);
create index if not exists media_consent_signatures_handle_idx on public.media_consent_signatures (lower(handle), created_at desc);
create index if not exists media_consent_signatures_ip_idx on public.media_consent_signatures (ip_hash, created_at desc);
alter table public.media_consent_signatures enable row level security;
revoke all on public.media_consent_signatures from anon, authenticated;

-- What was signed can never be edited afterwards. Only the admin columns can change.
create or replace function public.media_consent_lock_signed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (to_jsonb(new) - array['status', 'proof_method', 'proof_url', 'status_at'])
     is distinct from
     (to_jsonb(old) - array['status', 'proof_method', 'proof_url', 'status_at']) then
    raise exception 'A signed consent cannot be edited. Ask the person to sign again.';
  end if;
  return new;
end $$;
drop trigger if exists media_consent_lock_signed on public.media_consent_signatures;
create trigger media_consent_lock_signed before update on public.media_consent_signatures
  for each row execute function public.media_consent_lock_signed();

-- The team's private checklist: who is in the series, and who already signed off before this form.
-- Seeded from the CONSENT folder, not from this repo, because it shows who has not signed.
create table if not exists public.media_consent_people (
  handle   text primary key check (handle = lower(handle)),
  name     text not null,
  team     text not null check (team in ('HumanZ', 'AI', 'none')),
  prior    text not null check (prior in ('on_file', 'needed', 'unknown')),
  note     text
);
alter table public.media_consent_people enable row level security;
revoke all on public.media_consent_people from anon, authenticated;
