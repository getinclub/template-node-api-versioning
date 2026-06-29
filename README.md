# Challenge: The Breaking API Change

Welcome to your GetIn Club Sandbox!

## P0 INCIDENT — 30,000 mobile apps crash on startup

**#mobile-alerts:** iOS v2.1.0 and Android v3.0.1 crash because `/api/users/profile` now returns `{ data: { fullName, ... } }` instead of `{ name, email }`. `response.name` is `undefined`.

**Root cause:** A field rename was deployed without API versioning. Mobile clients built against V1 cannot parse the new shape.

---

## The trap

```javascript
// Last night's deploy — no version bump
app.get('/api/users/profile', (req, res) => {
  res.json(formatUserV2(user)); // 🚨 breaking change on existing route
});
```

---

## Your task

Implement **`createVersionedServer()`** in **`server.js`**:

1. **`GET /api/v1/users/profile`** — V1 format `{ name, email, createdAt }` + deprecation headers
2. **`GET /api/v2/users/profile`** — V2 format `{ data: { fullName, emailAddress, memberSince } }` + `X-API-Version: 2`
3. **`GET /api/users/profile`** — header versioning via `Accept-Version: 1|2` (default `2`)
4. **`GET /api/versions`** — version manifest with deprecated/current status

**V1 deprecation headers:**

```text
Deprecation: true
Sunset: Sat, 01 Mar 2025 00:00:00 GMT
Link: </api/v2/users/profile>; rel="successor-version"
X-API-Warning: This version is deprecated. Please upgrade to v2.
```

Do **not** modify `usersDB`, `formatUserV1`, `formatUserV2`, or `createBrokenServer()`.

---

## Expected result (after fix)

```text
GET /api/v1/users/profile?userId=1
✅ Mobile app: "Alice Johnson" <alice@example.com>
⚠️  Deprecation headers present — migrate to v2 by March 2025

GET /api/v2/users/profile?userId=1
✅ { data: { fullName, emailAddress, memberSince } }
```

---

## Local setup

```bash
npm install
npm test
```

---

## Workflow

1. Fix `createVersionedServer()` in `server.js`.
2. Run `npm test`.
3. Commit, push, open a PR against `main`.

## Push as GitHub template

Repo name: **`template-node-api-versioning`**

Enable **Settings → Template repository** after pushing to your org.

---

## Book vs Prod

| Book | Prod |
|------|------|
| Never break existing API contracts | 30k apps crashed from an unversioned field rename |
| URL + header versioning | Deprecation/Sunset headers communicate migration |
| V1 deprecated, V2 current | Mobile teams migrate on their schedule |
