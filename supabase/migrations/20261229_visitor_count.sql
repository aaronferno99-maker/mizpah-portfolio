-- Visitor count for the public site.
-- Only daily totals are kept: nothing here says who visited. The browser remembers that it was
-- counted, so one browser is one visitor, and at most one visit a day.

create table if not exists private.site_visits (
  day date primary key, -- India time
  visits integer not null default 0,
  new_visitors integer not null default 0
);
alter table private.site_visits enable row level security;
revoke all on private.site_visits from public, anon, authenticated;

-- { total, since }: all visitors so far, and the first day that was counted (null before that)
create or replace function public.visitor_count()
returns json
language sql
stable security definer
set search_path = ''
as $$
  select json_build_object('total', coalesce(sum(v.new_visitors), 0), 'since', min(v.day))
  from private.site_visits v;
$$;
revoke all on function public.visitor_count() from public;
grant execute on function public.visitor_count() to anon, authenticated;

-- Counts one visit and returns the same as visitor_count(). The professor is never counted.
-- A whole college or mobile network can share one address, so the limit per address is generous;
-- it only stops one computer from pushing the number up without end.
create or replace function public.record_visit(first_visit boolean)
returns json
language plpgsql
volatile security definer
set search_path = ''
as $$
declare
  ip text := private.visitor_ip();
  today date := (now() at time zone 'Asia/Kolkata')::date;
  added integer := case when first_visit then 1 else 0 end;
begin
  if ip is not null
     and not private.is_professor()
     and private.take_rate_limit('visit', ip, 60, 3600) then
    insert into private.site_visits as v (day, visits, new_visitors)
    values (today, 1, added)
    on conflict (day) do update
      set visits = v.visits + 1, new_visitors = v.new_visitors + added;
  end if;
  return public.visitor_count();
end;
$$;
revoke all on function public.record_visit(boolean) from public;
grant execute on function public.record_visit(boolean) to anon, authenticated;
