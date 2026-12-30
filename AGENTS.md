# Agent notes

This is a local Hawaiʻi Island bachelor-party site for Dev's Bach. Muse should update trip planning content, not restyle the UI unless asked.

## Edit these files

- `content/trip.yaml` — island, dates, lodging summary, packing
- `content/people.yaml` — crew
- `content/locations.yaml` — places, coordinates, and notes
- `content/activities.yaml` — hikes, photo stops, water, and each activity photo
- `content/accommodations.yaml` — lodging needs and house ideas
- `content/flights.yaml` — suggested routing and each person's flight
- `content/itinerary.yaml` — draft days

Keep ids stable. `activityId` and `locationId` in the itinerary must match the other files.

## Map

The 3D terrain map reads `content/locations.yaml`. Every place with `lat` and `lng` gets a pin and a map label. Add a location with coordinates and the pin appears on the next page load. Terrain height comes from `public/data/hawaii-height.png`. Trail paths for Kīlauea Iki, Halemaʻumaʻu, Pololū, and ʻAkaka Falls come from OpenStreetMap and live in `src/data/hawaii-trails.json`. Opening one of those places zooms the map and draws the trail. Island chapters live in `src/data/hawaii-chapters.ts` and fly the camera the way the NYC AI Atlas flies between neighborhoods.

## Cloudflare Pages

The published site is a root static export on Cloudflare Pages. Muse should edit `content/` in the GitHub repo `parekhn188/Devs_Bach`, or edit the local folder. Rebuild with `npm run build` and deploy `./out`. A GitHub push or a local-only edit does not change the live site.

## Do not

- Put confirmation numbers, door codes, Wi-Fi passwords, or phone numbers in `content/`
- Rebuild the availability calendar unless the behavior needs to change

## Preview

```bash
npm run dev -- --port 3002
```

Open http://192.168.2.12:3002
