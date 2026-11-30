alter table public.reports
  add column reporter_name text check (reporter_name is null or char_length(reporter_name) <= 100),
  add column reporter_contact text check (reporter_contact is null or char_length(reporter_contact) <= 100);

drop function public.submit_report(
  uuid, public.report_type, text, double precision, double precision, text, uuid
);

create function public.submit_report(
  p_id uuid,
  p_type public.report_type,
  p_note text,
  p_reporter_name text,
  p_reporter_contact text,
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
  if p_reporter_name is not null and char_length(p_reporter_name) > 100 then
    raise exception 'Name must be 100 characters or fewer';
  end if;
  if p_reporter_contact is not null and char_length(p_reporter_contact) > 100 then
    raise exception 'Contact must be 100 characters or fewer';
  end if;
  if p_lat is null or p_lat not between -90 and 90 or p_lng is null or p_lng not between -180 and 180 then
    raise exception 'A valid report location is required';
  end if;
  if not exists (select 1 from public.barangays where id = p_barangay_id) then
    raise exception 'Unknown barangay';
  end if;

  insert into public.reports (
    id, type, note, reporter_name, reporter_contact, lat, lng, photo_url, barangay_id
  )
  values (
    p_id, p_type, nullif(trim(p_note), ''), nullif(trim(p_reporter_name), ''),
    nullif(trim(p_reporter_contact), ''), p_lat, p_lng, p_photo_url, p_barangay_id
  )
  returning code into new_code;

  return new_code;
end;
$$;

revoke all on function public.submit_report(
  uuid, public.report_type, text, text, text, double precision, double precision, text, uuid
) from public;
grant execute on function public.submit_report(
  uuid, public.report_type, text, text, text, double precision, double precision, text, uuid
) to anon, authenticated;
