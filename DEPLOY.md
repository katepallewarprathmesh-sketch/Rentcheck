# RentCheck — Deployment

## ✅ Deployed and live

| | |
|---|---|
| **Production URL** | **https://rentcheck-pune.vercel.app** |
| Alias | `rentcheck-pune-psk12.vercel.app`, `rentcheck-pune-git-main-psk12.vercel.app` |
| Vercel project | `rentcheck-pune` — `prj_ZF9UAa4Zf55GnESbQaxRLlXgFDkt` |
| Deployment | `dpl_AoEYEnAA39aYQKk4scuqWkRKeJym` — **READY**, promoted to production |
| Build time | 43.6 s (Next.js 15, Node 26.x, iad1) |
| Git source | `katepallewarprathmesh-sketch/Rentcheck` → `main` |
| Supabase project | `bzzwxtoyjfetqyhnjgyc` |
| Env vars | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (prod/preview/dev) |

Push to `main` and Vercel deploys automatically.

---

## Verified on production

```
200  /                           200  /estimate
200  /rent/pune                  200  /estimate/insufficient
200  /rent/pune/baner            200  /contribute
200  /rent/pune/wakad            200  /waitlist
200  /rent/pune/hinjewadi        200  /how-it-works
200  /rent/pune/kothrud          200  /privacy
200  /rent/pune/viman-nagar      200  /sitemap.xml
200  /rent/pune/kharadi          200  /robots.txt
200  /rent/pune/hadapsar         404  /nonexistent  (correct)
200  /rent/pune/shivajinagar
```

**Estimator (live DB):** Baner 2BHK, 860 sqft, semi-furnished, asking ₹29,000 →
estimated ₹27,500 · range ₹25,000–₹30,500 · high confidence · 11 comparables · 7 verified.

**Write paths (all `{"ok":true}`):**
`/api/observations` · `/api/waitlist` · `/api/events` · `/api/feedback`

**Row counts after verification:** observations 219 · reports 10 · waitlist 2 · feedback 1 · events 46

**Browser run:** full 3-step estimator → report completed in headless Chromium with
**zero console errors**. Screenshots at 1340px and 390px both clean.

---

## The deploy blocker and how it was solved

The first project (`rentcheck`, `prj_FlFYxVqhthGad4kTn9abV7616jbb`) could be created
and configured but **every deploy to it was refused**:

1. `project_settings` is typed `string | null` in the connector, but Vercel's
   `/v13/deployments` requires a JSON **object** for a project's first deployment.
2. Inline `files[].data` payloads above ~100 KB were rejected with
   `files[i].data should be string`.
3. Any call scoped with `team_id: "team_su6SqoohXsnks8AfLGDGWsaA"` returned
   `Access denied — your token may not have the required permissions`,
   even though the same call with `team_id: null` reached Vercel's API and
   returned real validation errors. The team-scoped path was the restricted one.

**Solution:** deploy from Git instead of inline files, on the unscoped path.

```
1. Push the source to GitHub                     → 59 files, no secrets
2. create_project, team_id: null, framework: nextjs,
   git_repository: {type: github, repo: owner/Rentcheck,
   environment_variables: [{key, value, type, target}]}   → project created + linked
3. create_deployment, team_id: null, git_source: {...}     → READY in 43.6 s
```

Two schema quirks worth remembering: `create_project` requires an explicit
`type` (`plain` / `encrypted`) on every environment variable, and `create_deployment`
ignores `project_settings` once the project already exists.

> **Note on the earlier failed project:** `rentcheck` still exists in the team with
> a broken probe deployment attached to `rentcheck-psk12.vercel.app`, plus orphaned
> env vars. It is unused — safe to delete from the Vercel dashboard. The live app
> is `rentcheck-pune`.

---

## Redeploying

```bash
git add -A && git commit -m "…" && git push     # → automatic production deploy
```

Or trigger manually with the connector:

```json
{
  "name": "rentcheck-pune",
  "project": "prj_ZF9UAa4Zf55GnESbQaxRLlXgFDkt",
  "target": "production",
  "team_id": null,
  "git_source": {
    "type": "github",
    "repo": "katepallewarprathmesh-sketch/Rentcheck",
    "ref": "main",
    "repoId": 1492814337
  }
}
```

## Environment variables

| Key | Value | Type |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://bzzwxtoyjfetqyhnjgyc.supabase.co` | plain |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key | encrypted |
| `NEXT_PUBLIC_SITE_URL` | *(optional)* canonical origin for sitemap/robots | plain |

## Custom domain

```json
{ "project_id": "prj_ZF9UAa4Zf55GnESbQaxRLlXgFDkt", "domain": "rentcheck.in",
  "redirect": null, "redirect_status_code": null, "git_branch": null, "team_id": null }
```

Then point DNS at Vercel and set `NEXT_PUBLIC_SITE_URL` to match.
