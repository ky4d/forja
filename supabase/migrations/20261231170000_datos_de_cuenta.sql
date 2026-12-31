-- Una fila por persona con todos sus datos de Forja. La app los junta en el móvil; aquí solo se guardan.
create table public.datos (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  doc jsonb not null check (jsonb_typeof(doc) = 'object' and octet_length(doc::text) <= 5000000),
  version bigint not null default 1,          -- sube en cada cambio: evita que un móvil pise lo de otro
  consentimiento timestamptz not null default now(), -- cuándo aceptó guardar sus datos en la nube
  actualizado timestamptz not null default now()
);

alter table public.datos enable row level security;

create policy "Cada persona ve lo suyo" on public.datos for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Cada persona crea lo suyo" on public.datos for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Cada persona cambia lo suyo" on public.datos for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Solo se puede escribir el documento: la versión y las fechas las pone la base de datos
revoke all on public.datos from public, anon, authenticated;
grant select on public.datos to authenticated;
grant insert (doc), update (doc) on public.datos to authenticated;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.sube_version() returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.actualizado := now();
  return new;
end $$;
create trigger sube_version before update on public.datos for each row execute function private.sube_version();

-- Borrar la cuenta desde la app: borra a quien llama y, en cascada, sus datos
create function private.borrar_cuenta() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Hay que haber entrado' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;
create function public.borrar_cuenta() returns void language sql security invoker set search_path = '' as $$ select private.borrar_cuenta() $$;
revoke all on function private.borrar_cuenta(), public.borrar_cuenta(), private.sube_version() from public, anon;
grant execute on function private.borrar_cuenta(), public.borrar_cuenta() to authenticated;
