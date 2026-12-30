import Image from "next/image";
import Link from "next/link";
import { getActivities, getItinerary, getLocations, mapsUrl } from "@/lib/content";

const ISLANDS = [
  { name: "Big Island", id: "big-island", blurb: "Volcano, manta rays, black sand. Fly KOA." },
  { name: "Maui", id: "maui", blurb: "Haleakala, Road to Hana, upcountry. Fly OGG." },
  { name: "O\u02bbahu", id: "oahu", blurb: "Honolulu, Diamond Head, North Shore. Fly HNL." },
  { name: "Kaua\u02bbi", id: "kauai", blurb: "Napali Coast, Waimea Canyon, slow towns. Fly LIH." },
];

export default function ActivitiesPage() {
  const activities = getActivities();
  const itinerary = getItinerary();
  const locations = Object.fromEntries(getLocations().map((location) => [location.id, location]));

  return (
    <main className="page paper" id="activities">
      <p className="section-kicker">Activities</p>
      <h1>Options by island</h1>
      <p className="lede">Four islands, nothing locked. Pick a section.</p>
      <nav className="island-jump" aria-label="Islands">
        {ISLANDS.map((island) => (
          <a key={island.id} href={`#${island.id}`}>
            {island.name} ({activities.filter((a) => (a.island ?? "Big Island") === island.name).length})
          </a>
        ))}
      </nav>

      {ISLANDS.map((island) => (
        <section className="island-section" key={island.id} id={island.id}>
          <div className="island-head">
            <h2>{island.name}</h2>
            <p>{island.blurb}</p>
          </div>
          <div className="card-grid">
            {activities
              .filter((activity) => (activity.island ?? "Big Island") === island.name)
              .map((activity) => {
                const location = activity.locationId ? locations[activity.locationId] : undefined;
                return (
                  <article className="card activity-card" key={activity.id} data-activity-id={activity.id}>
                    {activity.photo ? (
                      <div className="activity-photo">
                        <Image src={activity.photo} alt={activity.photoAlt || activity.name} fill sizes="(max-width: 900px) 100vw, 360px" />
                      </div>
                    ) : null}
                    <p className="caption">{activity.kind}</p>
                    <h3>{activity.name}</h3>
                    <p>{activity.duration}, {activity.difficulty}</p>
                    <p>{activity.notes}</p>
                    <p className="stop-links">
                      {activity.link ? (
                        <a className="maps" href={activity.link} target="_blank" rel="noreferrer">
                          {activity.linkLabel || "Official page"}
                        </a>
                      ) : null}
                      {location ? (
                        <Link className="maps" href={`/places?place=${location.id}`}>Show on the map</Link>
                      ) : null}
                    </p>
                  </article>
                );
              })}
          </div>
        </section>
      ))}

      <details className="loop-details">
        <summary>Big Island draft loop, day by day</summary>
        <p>Only if Big Island wins. 12 nights, Kona to Volcano and back.</p>
        {itinerary.days.map((day) => (
          <section className="day-block" key={day.id} id={day.id} data-day-id={day.id}>
            <h2>{day.title}</h2>
            <p>{day.summary}</p>
            {day.stops.map((stop) => {
              const location = stop.locationId ? locations[stop.locationId] : undefined;
              return (
                <div className="stop" key={`${day.id}-${stop.title}`}>
                  <span className="mono">{stop.time}</span>
                  <div>
                    <strong>{stop.title}</strong>
                    {stop.notes ? <p>{stop.notes}</p> : null}
                    {location ? (
                      <p className="stop-links">
                        <Link className="maps" href={`/places?place=${location.id}`}>Show on the map</Link>
                        <a className="maps" href={mapsUrl(location.mapsQuery)} target="_blank" rel="noreferrer">Open in Maps</a>
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </section>
        ))}
      </details>

      <p className="photo-credits">
        Place photographs from Wikimedia Commons, including work by Famartin, Farragutful, and other credited photographers.
      </p>
    </main>
  );
}
