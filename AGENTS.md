<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep this capstone client-side and browser-persisted; no service connection is required for simulated verification.
- Use business applications as the shared lifecycle record for both roles, with stable worker IDs; this keeps invites, shortlisting, completion, and reviews synchronized.
- Store new ratings by stable target ID while supporting legacy name-based sample reviews; profile edits must not detach new reviews or verification.
- Validate application participants and status transitions in database triggers, and save reviews with their application ID atomically; client controls alone cannot enforce hiring permissions.
