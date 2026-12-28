-- How many rooms of the same kind a booking takes, and how many of the guests are children under 12.
-- guests stays the total, children included. Earlier bookings are for one room.
alter table bookings
  add column rooms    int not null default 1 check (rooms between 1 and 10),
  add column children int not null default 0 check (children >= 0),
  drop constraint bookings_guests_check,
  add constraint bookings_guests_check check (guests between 1 and 40),
  add constraint bookings_children_fit check (children < guests);
