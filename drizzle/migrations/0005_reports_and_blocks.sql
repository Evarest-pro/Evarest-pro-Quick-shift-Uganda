CREATE TABLE public.user_blocks (
  blocker_id uuid NOT NULL DEFAULT auth.uid(),
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT user_blocks_not_self CHECK (blocker_id <> blocked_id)
);
CREATE INDEX user_blocks_blocked_id_idx ON public.user_blocks (blocked_id);
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "People read their own blocks" ON public.user_blocks FOR SELECT TO authenticated USING (blocker_id = (select auth.uid()));
CREATE POLICY "People add their own blocks" ON public.user_blocks FOR INSERT TO authenticated WITH CHECK (blocker_id = (select auth.uid()));
CREATE POLICY "People remove their own blocks" ON public.user_blocks FOR DELETE TO authenticated USING (blocker_id = (select auth.uid()));

CREATE TABLE public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid(),
  reported_user_id uuid NOT NULL,
  application_id uuid REFERENCES public.applications(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 60),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_reports_not_self CHECK (reporter_id <> reported_user_id)
);
CREATE INDEX content_reports_reporter_id_idx ON public.content_reports (reporter_id);
CREATE INDEX content_reports_reported_user_id_idx ON public.content_reports (reported_user_id);
CREATE INDEX content_reports_application_id_idx ON public.content_reports (application_id);
GRANT SELECT, INSERT ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "People read reports they filed" ON public.content_reports FOR SELECT TO authenticated USING (reporter_id = (select auth.uid()));
CREATE POLICY "People file their own reports" ON public.content_reports FOR INSERT TO authenticated WITH CHECK (reporter_id = (select auth.uid()));