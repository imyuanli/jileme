begin;

create table public.checkin_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  measurement_kind text not null check (measurement_kind in ('numeric', 'status')),
  unit_code text check (unit_code is null or unit_code in ('times', 'cups', 'pills', 'items', 'books', 'pages', 'milliliters', 'liters', 'meters', 'kilometers', 'minutes', 'hours', 'days', 'yuan', 'jin', 'kilograms')),
  step_value numeric not null default 1 check (step_value > 0),
  target_value numeric check (target_value is null or target_value > 0),
  cycle_kind text not null check (cycle_kind in ('daily', 'weekly', 'biweekly', 'monthly', 'custom')),
  cycle_config jsonb,
  threshold_value numeric check (threshold_value is null or threshold_value > 0),
  reminder_times text[] not null default '{}',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((measurement_kind = 'numeric' and unit_code is not null) or (measurement_kind = 'status' and unit_code is null and target_value is null and threshold_value is null)),
  check ((cycle_kind = 'custom' and cycle_config is not null) or (cycle_kind <> 'custom' and cycle_config is null))
);

create table public.checkin_records (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.checkin_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  occurred_on date not null,
  value numeric,
  status_value text check (status_value is null or status_value in ('completed', 'failed')),
  note text not null default '',
  location_label text not null default '',
  client_event_id text,
  created_at timestamptz not null default now(),
  check ((value is not null and value > 0 and status_value is null) or (value is null and status_value is not null)),
  unique (item_id, client_event_id)
);

create unique index checkin_status_day_unique on public.checkin_records(item_id, occurred_on) where status_value is not null;
create index checkin_items_user_idx on public.checkin_items(user_id, archived);
create index checkin_records_item_date_idx on public.checkin_records(item_id, occurred_on);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '',
  progress_kind text not null check (progress_kind in ('numeric', 'percentage')),
  unit_code text check (unit_code is null or unit_code in ('times', 'cups', 'pills', 'items', 'books', 'pages', 'milliliters', 'liters', 'meters', 'kilometers', 'minutes', 'hours', 'days', 'yuan', 'jin', 'kilograms')),
  target_value numeric not null check (target_value > 0),
  current_value numeric not null default 0 check (current_value >= 0),
  starts_on date not null,
  ends_on date not null,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check ((progress_kind = 'percentage' and unit_code is null and target_value = 100) or (progress_kind = 'numeric' and unit_code is not null))
);

create table public.goal_progress_entries (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  value numeric not null check (value >= 0),
  note text not null default '',
  recorded_on date not null,
  created_at timestamptz not null default now()
);

create table public.goal_checkins (
  goal_id uuid not null references public.goals(id) on delete cascade,
  checkin_id uuid not null references public.checkin_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (goal_id, checkin_id)
);

create index goals_user_idx on public.goals(user_id, status);
create index goal_progress_goal_date_idx on public.goal_progress_entries(goal_id, recorded_on);

alter table public.checkin_items enable row level security;
alter table public.checkin_records enable row level security;
alter table public.goals enable row level security;
alter table public.goal_progress_entries enable row level security;
alter table public.goal_checkins enable row level security;

create policy "checkin items owner access" on public.checkin_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "checkin records owner access" on public.checkin_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals owner access" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goal progress owner access" on public.goal_progress_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goal checkins owner access" on public.goal_checkins for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

commit;
