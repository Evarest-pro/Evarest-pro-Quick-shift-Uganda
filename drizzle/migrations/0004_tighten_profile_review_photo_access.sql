DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
CREATE POLICY "Users view own and counterpart profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (select auth.uid())
    OR ((select public.has_role((select auth.uid()), 'business'::public.app_role)) AND public.has_role(id, 'worker'::public.app_role))
    OR ((select public.has_role((select auth.uid()), 'worker'::public.app_role)) AND public.has_role(id, 'business'::public.app_role))
  );

DROP POLICY IF EXISTS "Authenticated users can view ratings" ON public.ratings;
CREATE POLICY "Users view relevant ratings" ON public.ratings
  FOR SELECT TO authenticated
  USING (
    rater_id = (select auth.uid())
    OR target_id = (select auth.uid())
    OR (target = 'worker' AND (select public.has_role((select auth.uid()), 'business'::public.app_role)))
    OR (target = 'business' AND (select public.has_role((select auth.uid()), 'worker'::public.app_role)))
  );

DROP POLICY IF EXISTS "Avatar public read" ON storage.objects;
CREATE POLICY "Signed-in users read permitted avatars" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      (storage.foldername(name))[1] = (select auth.uid())::text
      OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id::text = (storage.foldername(name))[1])
    )
  );