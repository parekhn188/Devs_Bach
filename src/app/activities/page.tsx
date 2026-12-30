import Image from "next/image";
import Link from "next/link";
import { getActivities, getItinerary, getLocations, mapsUrl } from "@/lib/content";

export default function ActivitiesPage() {
  const activities = getActivities();
  const itinerary = getItinerary();
  const locations = Object.fromEntries(getLocations().map((location) => [location.id, location]));

  return (
    <main className="page paper" id="activities">
      <p className="section-kicker">Activities</p>
      <h1>Options by island</h1>
      <p className="lede">
        Big Island loop first, other islands below. Nothing is locked.
      </p>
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
                      <Link className="maps" href={`/places?place=${location.id}`}>
                        {location.kind === "trail" || location.kind === "overlook" ? "See the trail" : "Show on the map"}
                      </Link>
                      <a className="maps" href={mapsUrl(location.mapsQuery)} target="_blank" rel="noreferrer">
                        Open in Maps
                      </a>
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </section>
      ))}
      <div className="card-grid">
        {activities.filter((activity) => (activity.island ?? "Big Island") === "Big Island").map((activity) => {
          const location = activity.locationId ? locations[activity.locationId] : undefined;
          return (
            <article className="card activity-card" key={activity.id} data-activity-id={activity.id}>
              {activity.photo ? (
                <div className="activity-photo">
                  <Image
                    src={activity.photo}
                    alt={activity.photoAlt || activity.name}
                    fill
                    sizes="(max-width: 900px) 100vw, 360px"
                  />
                </div>
              ) : null}
              <p className="caption">{activity.kind}</p>
              <h3>{activity.name}</h3>
              <p>{activity.photoNote}</p>
              <p>{activity.duration}, {activity.difficulty}</p>
              <p>{activity.notes}</p>
              <p className="stop-links">
                {activity.link ? (
                  <a className="maps" href={activity.link} target="_blank" rel="noreferrer">
                    {activity.linkLabel || "Official page"}
                  </a>
                ) : null}
                {location ? (
                  <Link className="maps" href={`/places?place=${location.id}`}>
                    {location.kind === "trail" || location.kind === "overlook" ? "See the trail" : "Show on the map"}
                  </Link>
                ) : null}
              </p>
            </article>
          );
        })}
      </div>
      {["Maui", "Oʻahu", "Kauaʻi"].map((island) => (
        <section key={island}>
          <h2>{island}</h2>
          <div className="card-grid">
            {activities.filter((activity) => activity.island === island).map((activity) => (
              <article className="card activity-card" key={activity.id} data-activity-id={activity.id}>
                <p className="caption">{activity.kind}</p>
                <h3>{activity.name}</h3>
                <p>{activity.duration}, {activity.difficulty}</p>
                <p>{activity.notes}</p>
                {activity.link ? (
                  <p className="stop-links">
                    <a className="maps" href={activity.link} target="_blank" rel="noreferrer">
                      {activity.linkLabel || "Official page"}
                    </a>
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ))}
      <p className="photo-credits">
        Place photographs from Wikimedia Commons, including work by Famartin, Farragutful, and other credited photographers.
      </p>
    </main>
  );
}
