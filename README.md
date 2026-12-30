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

GitHub Pages rebuilds from `content/` when `main` is pushed. Muse should edit those YAML files in the repo, or edit them locally and push.

## Calendar

The availability calendar is rebuilt in this site. It covers March–June 2027, uses Toronto time, and matches the group calendar: drag a range, multi-select, Available / Maybe / Unavailable, optional times, and live refresh.
