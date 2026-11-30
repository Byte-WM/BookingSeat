# Data model (ER diagram)

Seven tables in the `public` schema, plus Supabase's own `auth.users` for sign-in. Terms follow [CONTEXT.md](../CONTEXT.md); the migrations in `supabase/migrations/` are the source of truth.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has"
    AUTH_USERS ||--o{ BOOKINGS : "makes"
    HALLS ||--|{ SEATS : "contains"
    HALLS ||--o{ SHOWTIMES : "hosts"
    MOVIES ||--o{ SHOWTIMES : "is screened in"
    SHOWTIMES ||--o{ BOOKINGS : "is booked in"
    BOOKINGS ||--|{ BOOKING_SEATS : "holds"
    SEATS ||--o{ BOOKING_SEATS : "is claimed in"
    SHOWTIMES ||--o{ BOOKING_SEATS : "for"

    AUTH_USERS {
        uuid id PK
        text email
    }
    PROFILES {
        uuid id PK, FK "auth.users.id"
        text email
        user_role role "customer | admin"
        timestamptz created_at
    }
    HALLS {
        smallint id PK
        text name UK
        int normal_price "THB"
        int premium_price "THB"
    }
    SEATS {
        int id PK
        smallint hall_id FK
        text row_label "A to Z"
        smallint number
        seat_type seat_type "normal | premium"
        smallint grid_row "seat map position"
        smallint grid_col "gaps are aisles"
    }
    MOVIES {
        int id PK "the TMDB id"
        text title
        text poster_path
        smallint runtime "minutes"
        date release_date
        timestamptz created_at
    }
    SHOWTIMES {
        int id PK
        int movie_id FK
        smallint hall_id FK
        timestamptz starts_at
        timestamptz ends_at "start + runtime + 15 min"
        timestamptz created_at
    }
    BOOKINGS {
        int id PK
        text code UK "Booking Code, 6 chars"
        uuid customer_id FK "auth.users.id"
        int showtime_id FK
        booking_status status "confirmed | cancelled"
        int total_price "THB"
        timestamptz created_at
        timestamptz cancelled_at
    }
    BOOKING_SEATS {
        int booking_id PK, FK
        int seat_id PK, FK
        int showtime_id FK
        seat_type seat_type "at time of booking"
        int price "THB, at time of booking"
        boolean active "false once Cancelled"
    }
```

## The rules the database enforces

| Rule | How |
|---|---|
| A Seat is booked at most once per Showtime ("first Confirm wins") | Partial unique index `booking_seats (showtime_id, seat_id) where active` |
| Showtimes never overlap in a Hall (runtime + 15 minutes' cleaning; touching is fine) | Exclusion constraint on `showtimes (hall_id, tstzrange(starts_at, ends_at, '[)'))` |
| A Booking holds 1 to 8 Seats, all in the Showtime's Hall, and the Showtime hasn't started | `confirm_booking()` |
| Cancelling only by the owner, only while Confirmed, only until 1 hour before | `cancel_booking()` |
| Only Admins schedule, move or delete Showtimes; never one with Confirmed Bookings | `create_showtime()`, `update_showtime()`, `delete_showtime()` with `is_admin()` |
| A Customer sees only their own Bookings; nobody writes tables directly | Row-level security on every table; writes only through the functions above |
| Seat availability is public, but never who booked | `seat_map()` and `showtime_availability()` return taken/free only |

## Functions (called by the website through Supabase RPC)

| Function | Who | Does |
|---|---|---|
| `seat_map(showtime)` | anyone | Every Seat of the Showtime's Hall with price and taken/free |
| `showtime_availability(showtimes[])` | anyone | Capacity and taken count, for "Sold out" |
| `confirm_booking(showtime, seats[])` | Customer | Creates the Booking and its Booking Code, all or nothing |
| `cancel_booking(code)` | the Booking's Customer | Marks it Cancelled and frees its Seats |
| `create_showtime(...)` | Admin | Schedules a Movie in a Hall, storing the Movie the first time |
| `update_showtime(showtime, hall, starts_at)` | Admin | Moves an empty Showtime |
| `delete_showtime(showtime)` | Admin | Deletes an empty Showtime |
| `admin_schedule(from, to)` | Admin | A day's Showtimes with booked-seat counts |
