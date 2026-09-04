begin;

alter table public.checkin_items
  add column goal_rule text,
  add column starts_on date;

alter table public.checkin_items
  drop constraint checkin_items_check,
  drop constraint checkin_items_target_value_check,
  alter column measurement_kind drop not null;

alter table public.checkin_records
  drop constraint checkin_records_check;

update public.checkin_items as item
set
  goal_rule = case
    when item.measurement_kind = 'numeric' and item.target_value is null then 'none'
    else 'at_least'
  end,
  unit_code = case
    when item.measurement_kind = 'status' then 'times'
    else item.unit_code
  end,
  target_value = case
    when item.measurement_kind = 'status' then 1
    else item.target_value
  end,
  starts_on = coalesce(
    (
      select min(record.occurred_on)
      from public.checkin_records as record
      where record.item_id = item.id
    ),
    (item.created_at at time zone 'UTC')::date
  );

update public.checkin_records
set value = 1
where status_value = 'completed' and value is null;

alter table public.checkin_items
  alter column goal_rule set not null,
  alter column unit_code set not null,
  alter column starts_on set not null,
  add constraint checkin_items_goal_rule_check
    check (goal_rule in ('at_least', 'at_most', 'none')),
  add constraint checkin_items_goal_target_check
    check (
      (goal_rule = 'at_least' and target_value is not null and target_value > 0) or
      (goal_rule = 'at_most' and target_value is not null and target_value >= 0) or
      (goal_rule = 'none' and target_value is null)
    );

alter table public.checkin_records
  add constraint checkin_records_value_status_check
    check (
      (
        value is not null and
        value > 0 and
        (status_value is null or status_value = 'completed')
      ) or
      (value is null and status_value = 'failed')
    );

commit;
