-- Remove legacy photo-wall resources without silently deleting uploaded data.
-- This migration aborts if either the table or Storage bucket contains data.
do $$
declare
  photo_row_count bigint := 0;
  storage_object_count bigint := 0;
begin
  if to_regclass('public.photos') is not null then
    execute 'select count(*) from public.photos' into photo_row_count;
  end if;

  select count(*)
    into storage_object_count
    from storage.objects
   where bucket_id = 'wedding-photos';

  if photo_row_count > 0 or storage_object_count > 0 then
    raise exception 'Photo wall cleanup stopped: found % photo rows and % stored objects.',
      photo_row_count,
      storage_object_count
      using hint = 'Back up or explicitly delete the existing photos before running this migration again.';
  end if;

  drop table if exists public.photos cascade;
  delete from storage.buckets where id = 'wedding-photos';
end
$$;
