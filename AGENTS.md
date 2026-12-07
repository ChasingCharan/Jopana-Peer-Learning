<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Repo is two apps: `client/` (React + Vite, JavaScript) and `server/` (Node + Express, MVC, JavaScript, PostgreSQL via `pg`). Why: user wants separate front end and back end, hosted separately (Vercel/Netlify + Render/Railway).
- Server layers: routes → controllers → services → models (SQL only); access rules live only in `server/src/policies/visibility.js`. Why: MVC with one visibility gate.
- Identity comes from the JWT issued by `POST /api/v1/session`, never from request bodies. Why: user switcher must not allow spoofing.
- Domain events go through `emitEvent` (signed HMAC webhook to `/api/v1/webhooks/notifications`) with inline fallback. Why: notifications via webhooks, never lost.
- IDs are validated with a hex-UUID regex, not `z.string().uuid()`. Why: seeded IDs are not RFC-version UUIDs.
- Schema and mock data live in `server/db/schema.sql` + `seed.sql`; the Lovable Cloud database is not used by this app. Why: an external Express server cannot reach Cloud's database.
- Root `dev` script runs only the client on port 8080 for the Lovable preview; it needs a hosted API (`VITE_API_URL`) to show data. Why: Lovable cannot host the Express server.
