# Dev's Bach

Local bachelor-party site for a photography and hiking weekend on Hawaiʻi Island.

## Open locally

```bash
npm run dev -- --port 3002
```

Then visit [http://192.168.2.12:3002](http://192.168.2.12:3002).

## Trip content

Muse should edit the YAML files in `content/`:

- `trip.yaml`
- `people.yaml`
- `locations.yaml`
- `activities.yaml`
- `accommodations.yaml`
- `flights.yaml`
- `itinerary.yaml`

The 3D island map reads `locations.yaml`. Activities read photos from `activities.yaml`. The accommodations page reads `accommodations.yaml`. See `AGENTS.md`.

The published site is a static export on Cloudflare Pages. Muse should edit those YAML files in the repo, or edit them locally. After a content change, rebuild with `npm run build` and deploy `./out`. A local edit or a GitHub push does not change the live site by itself.

## Publish

```bash
npm run build
npx wrangler pages deploy ./out --project-name devs-bach
```

## Calendar

The availability calendar is rebuilt in this site. It covers March–June 2027, uses Toronto time, and matches the group calendar: drag a range, multi-select, Available / Maybe / Unavailable, optional times, and live refresh.
