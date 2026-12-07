create table if not exists rsvps (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  event_id text not null,
  event_title text not null default '',
  first_name text not null,
  last_name text not null,
  phone text not null default '-',
  status text not null,
  constraint rsvps_status_check check (status in ('מגיע/ה', 'לא מגיע/ה', 'attending', 'not_attending'))
);

create index if not exists rsvps_event_id_created_at_idx on rsvps (event_id, created_at desc);
