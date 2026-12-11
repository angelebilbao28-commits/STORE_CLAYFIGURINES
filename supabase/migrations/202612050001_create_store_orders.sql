create table if not exists public.orders (
  order_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_number text not null unique,
  status text not null default 'Pending'
    check (status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  customer_name text not null,
  customer_email text not null,
  customer_mobile text not null,
  delivery_address text not null,
  barangay text not null,
  city text not null,
  province text not null,
  postal_code text not null,
  delivery_instructions text,
  payment_method text not null
    check (payment_method in ('Cash on Delivery', 'GCash', 'Maya', 'Credit/Debit Card', 'Bank Transfer')),
  payment_reference text,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  shipping numeric(12, 2) not null default 0 check (shipping >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  order_item_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(order_id) on delete cascade,
  product_id bigint not null references public.products(product_id),
  product_name text not null,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  customization text,
  created_at timestamptz not null default now()
);

create index if not exists orders_user_id_created_at_idx
  on public.orders (user_id, created_at desc);

create index if not exists order_items_order_id_idx
  on public.order_items (order_id);

create or replace function public.set_order_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
before update on public.orders
for each row execute function public.set_order_updated_at();

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "Customers can read their own orders"
on public.orders for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Customers can create their own orders"
on public.orders for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Customers can read their own order items"
on public.order_items for select
to authenticated
using (
  exists (
    select 1
    from public.orders
    where orders.order_id = order_items.order_id
      and orders.user_id = (select auth.uid())
  )
);

create policy "Customers can create their own order items"
on public.order_items for insert
to authenticated
with check (
  exists (
    select 1
    from public.orders
    where orders.order_id = order_items.order_id
      and orders.user_id = (select auth.uid())
  )
);

grant select, insert on public.orders to authenticated;
grant select, insert on public.order_items to authenticated;
