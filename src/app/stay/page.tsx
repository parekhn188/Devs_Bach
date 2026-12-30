import { getAccommodations, getTrip } from "@/lib/content";

export default function StayPage() {
  const trip = getTrip();
  const stay = getAccommodations();

  return (
    <main className="page paper" id="stay">
      <p className="section-kicker">Accommodations</p>
      <h1>Where we sleep</h1>
      <p className="lede">{stay.summary}</p>
      <p>{trip.lodging.notes}</p>
      <ul className="stay-needs">
        {stay.needs.map((need) => (
          <li key={need}>{need}</li>
        ))}
      </ul>
      <div className="card-grid">
        {stay.options.map((option) => (
          <article className="card" key={option.id} data-stay-id={option.id}>
            <p className="caption">{option.status}</p>
            <h2>{option.name}</h2>
            <p>
              {option.kind} in {option.area}
            </p>
            <p>
              Sleeps {option.sleeps}, {option.nights} {option.nights === 1 ? "night" : "nights"}
            </p>
            <p>{option.notes}</p>
            {option.link ? (
              <p className="stop-links">
                <a className="maps" href={option.link} target="_blank" rel="noreferrer">
                  {option.linkLabel || "Search stays"}
                </a>
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  );
}
