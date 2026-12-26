-- The last update a guest was told about, and how: 'confirmed:email' or 'confirmed:whatsapp'. Null: none yet.
alter table bookings add column told text;
