-- Extensão necessária para usar '=' de tipos btree no GiST
create extension if not exists btree_gist;

-- Índice auxiliar (opcional; idempotente)
create index if not exists booking_status_idx on "Booking"(status);

-- Impede sobreposição para o MESMO prestador quando status=CONFIRMED
alter table "Booking"
add constraint booking_no_overlap
exclude using gist (
  "providerId" with =,
  tsrange("startAt", "endAt", '[)') with &&  -- ← usa tsrange (timestamp sem TZ)
)
where (status = 'CONFIRMED');
