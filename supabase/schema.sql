-- =====================================================================
-- Casa de la Identidad Regional · Registro de visitantes
-- Pega TODO este archivo en Supabase > SQL Editor > New query > Run
-- Se puede ejecutar más de una vez sin problema.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Tablas ----------
create table if not exists public.perfiles (
  id      uuid primary key references auth.users(id) on delete cascade,
  usuario text unique not null,
  nombre  text not null,
  rol     text not null check (rol in ('admin','guardia')),
  turno   text check (turno in ('Mañana','Tarde')),
  activo  boolean not null default true
);

create table if not exists public.visitas (
  id            uuid primary key default gen_random_uuid(),
  codigo        text unique not null,
  tipo          text not null check (tipo in ('individual','grupal')),
  nombre        text, edad int, ocupacion text,
  institucion   text, responsable text, cantidad int, nivel text,
  procedencia   text not null,
  motivo        text not null,
  fecha         date not null,
  consentimiento_at timestamptz not null default now(),
  creado_at     timestamptz not null default now(),
  ingreso_at    timestamptz,
  ingreso_turno text,
  ingreso_por   text
);
create index if not exists visitas_fecha_idx on public.visitas(fecha);

create table if not exists public.bitacora (
  id      bigserial primary key,
  t       timestamptz not null default now(),
  usuario text,
  accion  text,
  detalle text
);

alter table public.perfiles  enable row level security;
alter table public.visitas   enable row level security;
alter table public.bitacora  enable row level security;

-- ---------- Funciones auxiliares ----------
create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = public as
$$ select rol from public.perfiles where id = auth.uid() and activo $$;

create or replace function public.mi_turno() returns text
language sql stable security definer set search_path = public as
$$ select turno from public.perfiles where id = auth.uid() and activo $$;

create or replace function public.mi_usuario() returns text
language sql stable security definer set search_path = public as
$$ select usuario from public.perfiles where id = auth.uid() and activo $$;

create or replace function public.hoy_lima() returns date
language sql stable as $$ select (now() at time zone 'America/Lima')::date $$;

-- ---------- Políticas (quién puede leer / modificar directamente) ----------
-- El público y los guardias NO pueden leer la tabla: solo usan las funciones de abajo.
drop policy if exists perfiles_select on public.perfiles;
create policy perfiles_select on public.perfiles for select to authenticated
  using (id = auth.uid() or public.mi_rol() = 'admin');
drop policy if exists perfiles_admin on public.perfiles;
create policy perfiles_admin on public.perfiles for update to authenticated
  using (public.mi_rol() = 'admin') with check (public.mi_rol() = 'admin');

drop policy if exists visitas_admin on public.visitas;
create policy visitas_admin on public.visitas for all to authenticated
  using (public.mi_rol() = 'admin') with check (public.mi_rol() = 'admin');

drop policy if exists bitacora_admin on public.bitacora;
create policy bitacora_admin on public.bitacora for select to authenticated
  using (public.mi_rol() = 'admin');

revoke all on public.perfiles, public.visitas, public.bitacora from anon;

-- Permisos de tabla para usuarios con sesión (las políticas de arriba limitan QUÉ filas ven y modifican)
grant usage on schema public to anon, authenticated;
grant select, update on public.perfiles to authenticated;
grant select, insert, update, delete on public.visitas to authenticated;
grant select on public.bitacora to authenticated;

-- ---------- 1) Registro público (cualquier visitante) ----------
create or replace function public.registrar_visita(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_tipo text := p->>'tipo';
  v_codigo text; v_fecha date; v_try int := 0;
  alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if v_tipo not in ('individual','grupal') then raise exception 'tipo_invalido'; end if;
  if coalesce((p->>'consent')::boolean, false) is not true then raise exception 'sin_consentimiento'; end if;
  v_fecha := (p->>'fecha')::date;
  if v_fecha > public.hoy_lima() or v_fecha < public.hoy_lima() - 7 then raise exception 'fecha_invalida'; end if;
  if length(trim(coalesce(p->>'procedencia',''))) < 2 or length(trim(coalesce(p->>'motivo',''))) < 2 then raise exception 'datos_incompletos'; end if;

  if v_tipo = 'individual' then
    if length(trim(coalesce(p->>'nombre',''))) < 3 or length(trim(coalesce(p->>'ocupacion',''))) < 2
       or (p->>'edad')::int not between 0 and 120 then raise exception 'datos_incompletos'; end if;
  else
    if length(trim(coalesce(p->>'institucion',''))) < 2 or length(trim(coalesce(p->>'responsable',''))) < 3
       or length(trim(coalesce(p->>'nivel',''))) < 2 or (p->>'cantidad')::int not between 1 and 1000 then raise exception 'datos_incompletos'; end if;
  end if;

  loop
    v_codigo := 'CIR-' || (select string_agg(substr(alfabeto, 1 + floor(random()*length(alfabeto))::int, 1), '') from generate_series(1,5));
    begin
      insert into public.visitas(codigo,tipo,nombre,edad,ocupacion,institucion,responsable,cantidad,nivel,procedencia,motivo,fecha)
      values (v_codigo, v_tipo,
        left(trim(p->>'nombre'),90), nullif(p->>'edad','')::int, left(trim(p->>'ocupacion'),50),
        left(trim(p->>'institucion'),100), left(trim(p->>'responsable'),90), nullif(p->>'cantidad','')::int, left(trim(p->>'nivel'),40),
        left(trim(p->>'procedencia'),60), left(trim(p->>'motivo'),40), v_fecha);
      return v_codigo;
    exception when unique_violation then
      v_try := v_try + 1; if v_try > 10 then raise exception 'sin_codigo'; end if;
    end;
  end loop;
end $$;

-- ---------- 2) Guardias: ver lista del día ----------
create or replace function public.lista_guardia() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare cols text := 'codigo,tipo,nombre,edad,ocupacion,institucion,responsable,cantidad,nivel,procedencia,motivo,fecha,ingreso_at,ingreso_turno,ingreso_por';
begin
  if public.mi_rol() <> 'guardia' then raise exception 'no_autorizado'; end if;
  return jsonb_build_object(
    'mios', coalesce((select jsonb_agg(to_jsonb(v) order by v.ingreso_at desc) from (
        select codigo,tipo,nombre,edad,ocupacion,institucion,responsable,cantidad,nivel,procedencia,motivo,fecha,ingreso_at,ingreso_turno,ingreso_por
        from public.visitas where ingreso_turno = public.mi_turno() and (ingreso_at at time zone 'America/Lima')::date = public.hoy_lima()) v), '[]'::jsonb),
    'pendientes', coalesce((select jsonb_agg(to_jsonb(v) order by coalesce(v.nombre, v.institucion)) from (
        select codigo,tipo,nombre,edad,ocupacion,institucion,responsable,cantidad,nivel,procedencia,motivo,fecha,ingreso_at,ingreso_turno,ingreso_por
        from public.visitas where fecha = public.hoy_lima() and ingreso_at is null) v), '[]'::jsonb));
end $$;

-- ---------- 3) Guardias: verificar un código ----------
create or replace function public.verificar_codigo(p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  if public.mi_rol() <> 'guardia' then raise exception 'no_autorizado'; end if;
  select codigo,tipo,nombre,edad,ocupacion,institucion,responsable,cantidad,nivel,procedencia,motivo,fecha,ingreso_at,ingreso_turno,ingreso_por
    into r from public.visitas where codigo = upper(trim(p_codigo));
  if not found then return jsonb_build_object('encontrado', false); end if;
  return jsonb_build_object('encontrado', true, 'registro', to_jsonb(r), 'hoy', public.hoy_lima());
end $$;

-- ---------- 4) Guardias: confirmar ingreso ----------
create or replace function public.confirmar_ingreso(p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.visitas; v_cod text := upper(trim(p_codigo));
begin
  if public.mi_rol() <> 'guardia' then raise exception 'no_autorizado'; end if;
  select * into r from public.visitas where codigo = v_cod;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'no_encontrado'); end if;
  if r.ingreso_at is not null then return jsonb_build_object('ok', false, 'motivo', 'ya_ingreso'); end if;
  if r.fecha <> public.hoy_lima() then return jsonb_build_object('ok', false, 'motivo', 'otra_fecha'); end if;
  update public.visitas set ingreso_at = now(), ingreso_turno = public.mi_turno(), ingreso_por = public.mi_usuario()
    where codigo = v_cod and ingreso_at is null;
  insert into public.bitacora(usuario, accion, detalle)
    values (public.mi_usuario(), 'Ingreso confirmado', v_cod || ' · ' || coalesce(r.nombre, r.institucion));
  return jsonb_build_object('ok', true, 'ingreso_at', now(), 'turno', public.mi_turno());
end $$;

-- ---------- 5) Bitácora (usuarios con sesión) ----------
create or replace function public.registrar_bitacora(p_accion text, p_detalle text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.mi_rol() is null then raise exception 'no_autorizado'; end if;
  insert into public.bitacora(usuario, accion, detalle) values (public.mi_usuario(), left(p_accion,80), left(coalesce(p_detalle,''),300));
end $$;

-- ---------- Permisos de ejecución ----------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.registrar_visita(jsonb)         to anon, authenticated;
grant execute on function public.lista_guardia()                 to authenticated;
grant execute on function public.verificar_codigo(text)          to authenticated;
grant execute on function public.confirmar_ingreso(text)         to authenticated;
grant execute on function public.registrar_bitacora(text, text)  to authenticated;
grant execute on function public.mi_rol(), public.mi_turno(), public.mi_usuario(), public.hoy_lima() to authenticated;

-- ---------- Perfiles del personal ----------
-- Antes crea los 3 usuarios en Authentication > Users (con "Auto Confirm User").
-- Luego ejecuta (o vuelve a ejecutar) este bloque:
insert into public.perfiles(id, usuario, nombre, rol, turno)
select id, 'asesora', 'Asesora (Administración)', 'admin', null from auth.users where email = 'asesora@cir.pe'
on conflict (id) do update set rol = 'admin', activo = true;

insert into public.perfiles(id, usuario, nombre, rol, turno)
select id, 'guardia.manana', 'Guardia · turno mañana', 'guardia', 'Mañana' from auth.users where email = 'guardia.manana@cir.pe'
on conflict (id) do update set rol = 'guardia', turno = 'Mañana', activo = true;

insert into public.perfiles(id, usuario, nombre, rol, turno)
select id, 'guardia.tarde', 'Guardia · turno tarde', 'guardia', 'Tarde' from auth.users where email = 'guardia.tarde@cir.pe'
on conflict (id) do update set rol = 'guardia', turno = 'Tarde', activo = true;

select usuario, rol, turno from public.perfiles order by rol, usuario;
