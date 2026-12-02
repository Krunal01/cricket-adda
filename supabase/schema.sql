-- Cricket Adda database. Run once in the Supabase SQL editor.
create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- Settings (change prices and rules here, no code change needed)
create table settings (key text primary key, value jsonb not null);
insert into settings values
 ('pricing', '{"day_rate":800,"night_rate":1000,"day_from":6,"night_from":18,"discount_percent":10,"discount_min_hours":2}'),
 ('hours',   '{"open":18,"close":25,"max_days_ahead":7,"hold_minutes":10,"request_hold_minutes":120,"event_hold_hours":48}');
-- "close":25 means 1 AM the next day. Start times run from "open" up to close-1.

create table sports (id serial primary key, name text unique not null, active boolean default true);
insert into sports(name) values ('Cricket'), ('Football');

create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text unique not null, created_at timestamptz default now()
);

create table admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null, role text not null check (role in ('owner','staff'))
);

-- Close a date or change its hours
create table date_overrides (
  date date primary key, is_closed boolean default false, open_hour int, close_hour int, note text
);

-- One table for bookings, admin blocks and events, so a single rule can stop any overlap.
create table bookings (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'booking' check (kind in ('booking','block','event')),
  title text,
  customer_id uuid references customers(id),
  sport_id int references sports(id),
  business_date date not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_hours int not null,
  source text not null default 'online' check (source in ('online','offline','request','admin')),
  subtotal int not null default 0, discount int not null default 0, amount int not null default 0,
  payment_method text check (payment_method in ('razorpay','cash','upi')),
  status text not null check (status in ('held','confirmed','used','cancelled','refunded','expired')),
  code text unique, code_used_at timestamptz, used_by uuid,
  hold_expires_at timestamptz,
  razorpay_order_id text unique,
  notes text,
  created_at timestamptz default now(),
  check (end_at > start_at),
  constraint no_overlap exclude using gist (tstzrange(start_at, end_at) with &&)
    where (status in ('held','confirmed','used'))
);
create index on bookings (business_date);

create table payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings(id),
  razorpay_order_id text, razorpay_payment_id text unique,
  amount int not null, status text not null, refund_id text, created_at timestamptz default now()
);

-- Requests (outside-hours times and events)
create table time_requests (
  id uuid primary key default gen_random_uuid(), customer_id uuid references customers(id), sport_id int references sports(id),
  business_date date not null, start_hour int not null, duration_hours int not null, notes text,
  status text not null default 'pending',  -- pending | approved | rejected | paid
  quoted_amount int, payment_link text, booking_id uuid references bookings(id), created_at timestamptz default now()
);
create table event_requests (
  id uuid primary key default gen_random_uuid(), name text not null, phone text not null, type text not null,
  event_date date not null, start_hour int not null, hours int not null, guests text, notes text,
  status text not null default 'pending',  -- pending | accepted | declined | awaiting_payment | confirmed
  payment_mode text, amount int, payment_link text, booking_id uuid references bookings(id), created_at timestamptz default now()
);
create table notifications_log (
  id uuid primary key default gen_random_uuid(), to_phone text, template text, payload jsonb, channel text,
  status text, sent_at timestamptz default now()
);

-- Nobody can read or write directly from the browser. Only the server (service role) touches data.
alter table settings enable row level security;
alter table sports enable row level security;
alter table customers enable row level security;
alter table admin_users enable row level security;
alter table date_overrides enable row level security;
alter table bookings enable row level security;
alter table payments enable row level security;
alter table time_requests enable row level security;
alter table event_requests enable row level security;
alter table notifications_log enable row level security;

-- Booking code: 6 characters, no look-alikes (no 0, O, 1, I)
create or replace function gen_code() returns text language plpgsql as $$
declare c text; chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  loop
    c := '';
    for i in 1..6 loop c := c || substr(chars, 1 + floor(random() * 32)::int, 1); end loop;
    exit when not exists (select 1 from bookings where code = c);
  end loop;
  return c;
end $$;

create or replace function expire_holds() returns void language sql as $$
  update bookings set status = 'expired' where status = 'held' and hold_expires_at < now();
$$;

-- Reserve a slot while the customer pays. Raises error 23P01 if the time is already taken.
create or replace function create_hold(
  p_name text, p_phone text, p_sport int, p_date date, p_start timestamptz, p_end timestamptz,
  p_dur int, p_sub int, p_disc int, p_amt int, p_hold int
) returns uuid language plpgsql security definer as $$
declare cid uuid; bid uuid;
begin
  perform expire_holds();
  insert into customers(name, phone) values (p_name, p_phone)
    on conflict (phone) do update set name = excluded.name returning id into cid;
  insert into bookings(customer_id, sport_id, business_date, start_at, end_at, duration_hours, source,
                       subtotal, discount, amount, payment_method, status, hold_expires_at)
  values (cid, p_sport, p_date, p_start, p_end, p_dur, 'online', p_sub, p_disc, p_amt, 'razorpay', 'held',
          now() + make_interval(mins => p_hold))
  returning id into bid;
  return bid;
end $$;

-- Called only from the Razorpay webhook. Safe to call twice for the same payment.
-- Returns: confirmed | already | needs_refund | amount_mismatch | unknown_order
create or replace function confirm_online_payment(p_order text, p_payment text, p_amount int)
returns text language plpgsql security definer as $$
declare b bookings;
begin
  select * into b from bookings where razorpay_order_id = p_order for update;
  if not found then return 'unknown_order'; end if;
  insert into payments(booking_id, razorpay_order_id, razorpay_payment_id, amount, status)
    values (b.id, p_order, p_payment, p_amount, 'captured') on conflict (razorpay_payment_id) do nothing;
  if b.status in ('confirmed','used') then return 'already'; end if;
  if p_amount <> b.amount * 100 then
    update payments set status = 'amount_mismatch' where razorpay_payment_id = p_payment;
    return 'amount_mismatch';
  end if;
  begin
    update bookings set status = 'confirmed', code = gen_code(), hold_expires_at = null
      where id = b.id and status in ('held','expired');
    if not found then
      update payments set status = 'needs_refund' where razorpay_payment_id = p_payment;
      return 'needs_refund';
    end if;
    return 'confirmed';
  exception when exclusion_violation then
    update payments set status = 'needs_refund' where razorpay_payment_id = p_payment;
    return 'needs_refund';
  end;
end $$;

-- Same as above, for payments made through a Razorpay Payment Link (time requests and events).
create or replace function confirm_link_payment(p_booking uuid, p_payment text, p_amount int)
returns text language plpgsql security definer as $$
declare b bookings;
begin
  select * into b from bookings where id = p_booking for update;
  if not found then return 'unknown_order'; end if;
  insert into payments(booking_id, razorpay_payment_id, amount, status)
    values (b.id, p_payment, p_amount, 'captured') on conflict (razorpay_payment_id) do nothing;
  if b.status in ('confirmed','used') then return 'already'; end if;
  if p_amount <> b.amount * 100 then
    update payments set status = 'amount_mismatch' where razorpay_payment_id = p_payment;
    return 'amount_mismatch';
  end if;
  begin
    update bookings set status = 'confirmed', hold_expires_at = null,
      code = case when kind = 'booking' then gen_code() else null end
      where id = b.id and status in ('held','expired');
    if not found then
      update payments set status = 'needs_refund' where razorpay_payment_id = p_payment;
      return 'needs_refund';
    end if;
    return 'confirmed';
  exception when exclusion_violation then
    update payments set status = 'needs_refund' where razorpay_payment_id = p_payment;
    return 'needs_refund';
  end;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;

-- After creating your admin user in Supabase > Authentication, run:
-- insert into admin_users(id, name, role) values ('<that user id>', 'Owner', 'owner');
