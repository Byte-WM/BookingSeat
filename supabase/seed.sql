-- Halls and their Seats: safe on any project, local or cloud, and safe to run again. (The local-only Admin is in seeds/local-admin.sql.)

-- ---------------------------------------------------------------- Halls and their Seats
-- Three Halls of different sizes. Aisles are gaps in grid_col; the back rows are Premium.
insert into public.halls (name, normal_price, premium_price)
overriding system value
values ('Hall 1', 220, 320), ('Hall 2', 200, 300), ('Hall 3', 240, 350)
on conflict (name) do nothing;

-- seats(hall, rows, seats per row, aisle positions (an aisle comes after these seat numbers), premium rows)
with layout(hall_name, row_count, per_row, aisles_after, premium_rows) as (
  values
    ('Hall 1', 10, 14, array[4, 10], array['I', 'J']),
    ('Hall 2',  8, 12, array[6],     array['G', 'H']),
    ('Hall 3',  6, 10, array[5],     array['F'])
),
grid as (
  select h.id as hall_id,
         chr(64 + r) as row_label,
         n as number,
         r as grid_row,
         n + (select count(*) from unnest(l.aisles_after) a where a < n) as grid_col,
         case when chr(64 + r) = any (l.premium_rows) then 'premium' else 'normal' end::public.seat_type as seat_type
  from layout l
  join public.halls h on h.name = l.hall_name
  cross join generate_series(1, l.row_count) r
  cross join generate_series(1, l.per_row) n
)
insert into public.seats (hall_id, row_label, number, seat_type, grid_row, grid_col)
select hall_id, row_label, number, seat_type, grid_row, grid_col from grid
on conflict (hall_id, row_label, number) do nothing;

