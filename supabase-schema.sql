-- Run this whole script in Supabase SQL Editor.
-- It creates the gifts and reservations tables, public read access to active gifts,
-- secure anonymous reservation/release RPCs, and admin-only management policies.

create extension if not exists pgcrypto;

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Dining & Tableware','Kitchen','Home & Living')),
  brand text,
  price text,
  image_url text,
  shop_url text,
  is_active boolean not null default true,
  is_reserved boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null unique references public.gifts(id) on delete cascade,
  guest_name text,
  created_at timestamptz not null default now(),
  constraint guest_name_length check (guest_name is null or char_length(guest_name) <= 100)
);

alter table public.gifts enable row level security;
alter table public.reservations enable row level security;

-- Anyone can see active gifts, but cannot query reservations or guest names.
drop policy if exists "Public can read active gifts" on public.gifts;
create policy "Public can read active gifts" on public.gifts
for select to anon, authenticated using (is_active = true);

-- Only signed-in admins may manage gifts.
drop policy if exists "Admins manage gifts" on public.gifts;
create policy "Admins manage gifts" on public.gifts
for all to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'registry_admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'registry_admin');

-- Only admins can read reservation rows; guests cannot see names.
drop policy if exists "Admins read reservations" on public.reservations;
create policy "Admins read reservations" on public.reservations
for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'registry_admin');

drop policy if exists "Admins delete reservations" on public.reservations;
create policy "Admins delete reservations" on public.reservations
for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'registry_admin');

-- Public RPC: accepts an optional name; no email is collected.
create or replace function public.reserve_gift(p_gift_id uuid, p_guest_name text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare new_reservation_id uuid;
begin
  if p_guest_name is not null then
    p_guest_name := nullif(trim(p_guest_name), '');
    if char_length(p_guest_name) > 100 then raise exception 'Name is too long'; end if;
  end if;
  update public.gifts
    set is_reserved = true
    where id = p_gift_id and is_active = true and is_reserved = false;
  if not found then raise exception 'This gift is already reserved or unavailable'; end if;
  insert into public.reservations(gift_id, guest_name)
    values (p_gift_id, p_guest_name)
    returning id into new_reservation_id;
  return new_reservation_id;
exception when unique_violation then
  update public.gifts set is_reserved = true where id = p_gift_id;
  raise exception 'This gift has already been reserved';
end;
$$;

-- Admin-only release RPC.
create or replace function public.release_reservation(p_reservation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare target_gift_id uuid;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'registry_admin' then
    raise exception 'Not authorized';
  end if;
  select gift_id into target_gift_id from public.reservations where id = p_reservation_id;
  if target_gift_id is null then raise exception 'Reservation not found'; end if;
  delete from public.reservations where id = p_reservation_id;
  update public.gifts set is_reserved = false where id = target_gift_id;
end;
$$;

revoke all on function public.reserve_gift(uuid,text) from public;
grant execute on function public.reserve_gift(uuid,text) to anon, authenticated;
revoke all on function public.release_reservation(uuid) from public;
grant execute on function public.release_reservation(uuid) to authenticated;

-- Optional demo products; delete these rows once you add your own wishlist.
insert into public.gifts(name,category,brand,price,image_url,shop_url,sort_order) values
('Porcelain Dinner Set','Dining & Tableware','Villeroy & Boch · Timeless white','€149','https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80','https://www.villeroy-boch.com/',1),
('Wine Glass Set','Dining & Tableware','RIEDEL · Set of 4','€65','https://images.unsplash.com/photo-1516594798947-e65505dbb29d?auto=format&fit=crop&w=900&q=80','https://www.riedel.com/',2),
('Cast Iron Dutch Oven','Kitchen','Le Creuset · 24 cm','€279','https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80','https://www.lecreuset.de/',3),
('Chef''s Knife','Kitchen','ZWILLING · Kitchen essential','€89','https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80','https://www.zwilling.com/',4),
('Handcrafted Ceramic Vase','Home & Living','Ferm Living · Natural finish','€79','https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=80','https://fermliving.com/',5),
('Linen Throw','Home & Living','Natural linen · Soft neutral tone','€95','https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80','https://www.hessnatur.com/',6)
on conflict do nothing;
