create extension if not exists pgcrypto;

create type public.report_type as enum (
  'garbage_pile',
  'clogged_drain',
  'blocked_creek'
);

create type public.report_status as enum (
  'submitted',
  'in_progress',
  'cleaned'
);

create table public.barangays (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text not null default 'Cebu City',
  created_at timestamptz not null default now()
);

create table public.admins (
  id uuid primary key references auth.users (id) on delete cascade,
  barangay_id uuid not null references public.barangays (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  type public.report_type not null,
  note text check (note is null or char_length(note) <= 500),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  photo_url text not null,
  status public.report_status not null default 'submitted',
  created_at timestamptz not null default now(),
  in_progress_at timestamptz,
  cleaned_at timestamptz,
  after_photo_url text,
  barangay_id uuid not null references public.barangays (id) on delete restrict,
  constraint reports_progress_timestamp check (
    (status = 'submitted' and in_progress_at is null and cleaned_at is null)
    or (status = 'in_progress' and in_progress_at is not null and cleaned_at is null)
    or (status = 'cleaned' and in_progress_at is not null and cleaned_at is not null and after_photo_url is not null)
  )
);

create index reports_barangay_created_at_idx on public.reports (barangay_id, created_at desc);
create index reports_status_idx on public.reports (status);
create index reports_location_idx on public.reports (lat, lng);

create function public.set_report_status_timestamps()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'in_progress' then
      new.in_progress_at := coalesce(old.in_progress_at, now());
    elsif new.status = 'cleaned' then
      new.in_progress_at := coalesce(old.in_progress_at, now());
      new.cleaned_at := now();
      if new.after_photo_url is null then
        raise exception 'An after photo is required before a report can be marked cleaned';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger reports_set_status_timestamps
  before update of status on public.reports
  for each row execute function public.set_report_status_timestamps();

create function public.is_barangay_admin(target_barangay_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admins
    where admins.id = (select auth.uid())
      and admins.barangay_id = target_barangay_id
  );
$$;

alter table public.barangays enable row level security;
alter table public.admins enable row level security;
alter table public.reports enable row level security;

create policy "Barangays are readable by everyone"
  on public.barangays for select
  using (true);

create policy "Admins can read their own assignment"
  on public.admins for select
  using (id = (select auth.uid()));

create policy "Admins can read reports in their barangay"
  on public.reports for select
  using (public.is_barangay_admin(barangay_id));

create policy "Admins can update reports in their barangay"
  on public.reports for update
  using (public.is_barangay_admin(barangay_id))
  with check (public.is_barangay_admin(barangay_id));

grant select on public.barangays to anon, authenticated;
grant select on public.admins to authenticated;
grant select, update on public.reports to authenticated;

create function public.submit_report(
  p_id uuid,
  p_type public.report_type,
  p_note text,
  p_lat double precision,
  p_lng double precision,
  p_photo_url text,
  p_barangay_id uuid
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_code text;
begin
  if p_id is null or p_type is null or p_photo_url is null or length(trim(p_photo_url)) = 0 then
    raise exception 'Report id, type, and photo are required';
  end if;
  if p_note is not null and char_length(p_note) > 500 then
    raise exception 'Note must be 500 characters or fewer';
  end if;
  if p_lat is null or p_lat not between -90 and 90 or p_lng is null or p_lng not between -180 and 180 then
    raise exception 'A valid report location is required';
  end if;
  if not exists (select 1 from public.barangays where id = p_barangay_id) then
    raise exception 'Unknown barangay';
  end if;

  insert into public.reports (id, type, note, lat, lng, photo_url, barangay_id)
  values (p_id, p_type, nullif(trim(p_note), ''), p_lat, p_lng, p_photo_url, p_barangay_id)
  returning code into new_code;

  return new_code;
end;
$$;

create function public.get_report_by_code(p_code text)
returns table (
  code text,
  type public.report_type,
  note text,
  lat double precision,
  lng double precision,
  photo_url text,
  status public.report_status,
  created_at timestamptz,
  in_progress_at timestamptz,
  cleaned_at timestamptz,
  after_photo_url text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.code, r.type, r.note, r.lat, r.lng, r.photo_url, r.status,
         r.created_at, r.in_progress_at, r.cleaned_at, r.after_photo_url
  from public.reports r
  where r.code = upper(trim(p_code))
  limit 1;
$$;

create function public.get_public_reports()
returns table (
  id uuid,
  type public.report_type,
  status public.report_status,
  lat double precision,
  lng double precision,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.id, r.type, r.status, r.lat, r.lng, r.created_at
  from public.reports r
  order by r.created_at desc;
$$;

revoke all on function public.submit_report(uuid, public.report_type, text, double precision, double precision, text, uuid) from public;
grant execute on function public.submit_report(uuid, public.report_type, text, double precision, double precision, text, uuid) to anon, authenticated;
revoke all on function public.get_report_by_code(text) from public;
grant execute on function public.get_report_by_code(text) to anon, authenticated;
revoke all on function public.get_public_reports() from public;
grant execute on function public.get_public_reports() to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'report-photos',
  'report-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can upload report photos"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'report-photos'
    and name ~ '^[0-9a-fA-F-]{36}/before\.(jpg|jpeg|png|webp)$'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
  );

create policy "Barangay admins can upload proof photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'report-photos'
    and name ~ '^[0-9a-fA-F-]{36}/after\.(jpg|jpeg|png|webp)$'
    and exists (
      select 1
      from public.reports r
      where r.id::text = (storage.foldername(name))[1]
        and public.is_barangay_admin(r.barangay_id)
    )
  );

create policy "Barangay admins can read report photo objects"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'report-photos'
    and exists (
      select 1
      from public.reports r
      where r.id::text = (storage.foldername(name))[1]
        and public.is_barangay_admin(r.barangay_id)
    )
  );

create policy "Barangay admins can replace proof photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'report-photos'
    and name ~ '^[0-9a-fA-F-]{36}/after\.(jpg|jpeg|png|webp)$'
    and exists (
      select 1
      from public.reports r
      where r.id::text = (storage.foldername(name))[1]
        and public.is_barangay_admin(r.barangay_id)
    )
  )
  with check (
    bucket_id = 'report-photos'
    and name ~ '^[0-9a-fA-F-]{36}/after\.(jpg|jpeg|png|webp)$'
    and exists (
      select 1
      from public.reports r
      where r.id::text = (storage.foldername(name))[1]
        and public.is_barangay_admin(r.barangay_id)
    )
  );
