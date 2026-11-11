ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS shift_date date;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS start_time text;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS end_time text;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS pay_ugx integer;

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parties read messages" ON public.messages FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.applications a WHERE a.id = application_id AND (a.worker_id = auth.uid() OR a.business_id = auth.uid())));
CREATE POLICY "Parties send messages" ON public.messages FOR INSERT TO authenticated
WITH CHECK (sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.applications a WHERE a.id = application_id AND (a.worker_id = auth.uid() OR a.business_id = auth.uid())));
CREATE INDEX messages_app_idx ON public.messages(application_id, created_at);
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

CREATE POLICY "Avatar public read" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Own avatar upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Own avatar update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);