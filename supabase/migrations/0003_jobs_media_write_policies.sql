-- The original schema only gave you SELECT access to your own rows in
-- `jobs` and `media_assets`. The TTS/STT routes insert and update those
-- rows using your own logged-in session (not an admin key), so without
-- these policies every attempt fails with "new row violates row-level
-- security policy" before it ever reaches ElevenLabs.

create policy "Users can create their own jobs"
  on public.jobs for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own jobs"
  on public.jobs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can create their own media assets"
  on public.media_assets for insert
  with check (auth.uid() = user_id);
