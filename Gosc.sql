-- Publiczny odczyt danych technicznych wszystkich urządzeń.
begin;
revoke all privileges on public.records, public.profiles from anon;
do $$
begin
 if exists(select 1 from (values ('public.records'),('public.profiles')) t(n)
 where has_any_column_privilege('anon',n,'SELECT,INSERT,UPDATE') or has_table_privilege('anon',n,'DELETE,TRUNCATE'))
 then raise exception 'Rola anon dziedziczy dodatkowe prawa do tabel. Przerwano instalację.'; end if;
end $$;
create or replace function public.nawoje_guest_222(category text, skip_rows integer default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(item order by stamp desc, rid),'[]'::jsonb)
 from (
 select r.created_at stamp,r.id rid,
 (select jsonb_object_agg(k,v) from jsonb_each(r.data::jsonb) e(k,v)
 where k in ('type','power','rpm','frequency','current','voltage','slots','fingers','coils','winding','connection','phase','front','rear','size','wire','turns')
 and jsonb_typeof(v) in ('string','number'))
 as technical, r.data::jsonb as raw
 from public.records r where category in ('motor','auma','brake') and r.kind::text=category
 order by r.created_at desc,r.id limit 250 offset greatest(skip_rows,0)
 ) p cross join lateral (
 select coalesce(p.technical,'{}'::jsonb) || (select jsonb_object_agg(k,coalesce((
 select jsonb_agg(jsonb_build_object('wire',case when jsonb_typeof(x->'wire') in ('string','number') then x->>'wire' end,'turns',case when jsonb_typeof(x->'turns') in ('string','number') then x->>'turns' end) order by ord)
 from jsonb_array_elements(case when jsonb_typeof(raw->k)='array' then raw->k else '[]'::jsonb end) with ordinality as a(x,ord)
 where jsonb_typeof(x)='object'),'[]'::jsonb)) from (values ('work'),('start')) fields(k)) as item
 ) filtered;
$$;
revoke all on function public.nawoje_guest_222(text,integer) from public;
grant execute on function public.nawoje_guest_222(text,integer) to anon;
notify pgrst,'reload schema';
commit;
