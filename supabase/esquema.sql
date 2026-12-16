-- Bitácora Altamar: base de datos en Supabase.
-- Pegar TODO esto en Supabase → SQL Editor → New query → Run.
-- Antes de correrlo, cambiar el mail de abajo por el del tatuador (el que va a usar para entrar al panel).
-- Se puede volver a correr sin perder datos.

create table if not exists staff (email text primary key);
insert into staff (email) values ('CAMBIAR@mail.com') on conflict do nothing;

create table if not exists clientes (
  id bigint generated always as identity primary key,
  nombre text not null check (length(nombre) between 1 and 80),
  telefono text not null default '' check (length(telefono) <= 30),
  cumple date,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  creado timestamptz not null default now(),
  tarjeta int not null default 1 check (tarjeta between 1 and 3),
  inicio timestamptz not null default now(),   -- cuándo empezó la tarjeta actual
  sellos int not null default 0 check (sellos between 0 and 4)
);

create table if not exists sellos (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references clientes(id) on delete cascade,
  fecha timestamptz not null default now(),
  tarjeta int not null
);
create index if not exists sellos_cliente on sellos (cliente_id, fecha);

create table if not exists premios (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references clientes(id) on delete cascade,
  premio text not null,
  ganado timestamptz not null default now(),
  usado timestamptz
);
create index if not exists premios_cliente on premios (cliente_id);

-- ¿El que está logueado es del local?
create or replace function es_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- Solo el local ve y toca los datos. Nadie de afuera puede leer la tabla staff.
alter table staff enable row level security;
alter table clientes enable row level security;
alter table sellos enable row level security;
alter table premios enable row level security;

drop policy if exists staff_todo on clientes;
create policy staff_todo on clientes for all to authenticated using (es_staff()) with check (es_staff());
drop policy if exists staff_todo on sellos;
create policy staff_todo on sellos for all to authenticated using (es_staff()) with check (es_staff());
drop policy if exists staff_todo on premios;
create policy staff_todo on premios for all to authenticated using (es_staff()) with check (es_staff());

-- Las reglas de la tarjeta (también explicadas en README.md):
-- 5 sellos completan la tarjeta. Tarjeta 1 → 30%, tarjeta 2 → 50%, tarjeta 3 → tatuaje gratis.
-- Si se completa dentro del plazo (12, 18 y 24 meses) se pasa a la siguiente; si no, se vuelve a la 1.
create or replace function sumar_sello(p_cliente bigint) returns json
language plpgsql security definer set search_path = public as $$
declare
  c clientes;
  ahora timestamptz := now();
  v_premio text;
  plazo int;
  nueva int;
begin
  if not es_staff() then raise exception 'Sin permiso'; end if;
  select * into c from clientes where id = p_cliente for update;
  if not found then raise exception 'No existe ese cliente'; end if;

  insert into sellos (cliente_id, fecha, tarjeta) values (c.id, ahora, c.tarjeta);

  if c.sellos + 1 < 5 then
    update clientes set sellos = sellos + 1 where id = c.id;
    return json_build_object('premio', null);
  end if;

  v_premio := case c.tarjeta when 1 then '30% de descuento' when 2 then '50% de descuento'
                             else 'tatuaje chico o mediano gratis' end;
  plazo := case c.tarjeta when 1 then 12 when 2 then 18 else 24 end;
  nueva := case when ahora <= c.inicio + make_interval(months => plazo) and c.tarjeta < 3
                then c.tarjeta + 1 else 1 end;

  update clientes set tarjeta = nueva, inicio = ahora, sellos = 0 where id = c.id;
  insert into premios (cliente_id, premio, ganado) values (c.id, v_premio, ahora);
  return json_build_object('premio', v_premio);
end;
$$;

-- Lo que ve el cliente desde su link (sin loguearse): solo su tarjeta.
create or replace function ver_tarjeta(p_token text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'nombre', c.nombre,
    'tarjeta', c.tarjeta,
    'inicio', c.inicio,
    'sellos', c.sellos,
    'fechas', coalesce((select json_agg(s.fecha order by s.fecha) from sellos s
                        where s.cliente_id = c.id and s.fecha > c.inicio), '[]'::json),
    'premios', coalesce((select json_agg(p.premio order by p.ganado) from premios p
                         where p.cliente_id = c.id and p.usado is null), '[]'::json)
  )
  from clientes c where c.token = p_token;
$$;

revoke all on function sumar_sello(bigint) from public, anon;
grant execute on function sumar_sello(bigint) to authenticated;
revoke all on function ver_tarjeta(text) from public;
grant execute on function ver_tarjeta(text) to anon, authenticated;
revoke all on function es_staff() from public, anon;
grant execute on function es_staff() to authenticated;
