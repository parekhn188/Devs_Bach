import { getFlights, getTrip } from "@/lib/content";

export default function FlightsPage() {
  const trip = getTrip();
  const flights = getFlights();
  return (
    <main className="page paper" id="flights">
      <p className="section-kicker">Flights</p>
      <h1>Getting to {trip.airports.primary}</h1>
      <p className="lede">{flights.suggestedRouting.notes}</p>
      <p>{trip.airports.notes}</p>
      {flights.windows ? (
        <div className="card-grid">
          {flights.windows.map((window) => (
            <article className="card" key={window.id} data-window-id={window.id}>
              <p className="caption">{window.id} window</p>
              <h2>{window.start} to {window.end}</h2>
              <p>{window.nights} nights{window.fareCadPerPerson ? `, checked about CAD ${window.fareCadPerPerson} per person` : ""}</p>
              <p>{window.notes}</p>
              {window.link ? (
                <p className="stop-links">
                  <a className="maps" href={window.link} target="_blank" rel="noreferrer">
                    {window.linkLabel || "Search flights"}
                  </a>
                </p>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
      <div className="card-grid">
        {flights.flights.map((flight) => (
          <article className="card" key={flight.id} data-flight-id={flight.id}>
            <p className="caption">{flight.status}</p>
            <h2>{flight.name}</h2>
            <p>
              {flight.from} to {flight.to}
            </p>
            <p>{flight.airline || "Airline TBD"} {flight.flight || ""}</p>
            <p>{flight.notes}</p>
            {flight.link ? (
              <p className="stop-links">
                <a className="maps" href={flight.link} target="_blank" rel="noreferrer">
                  {flight.linkLabel || "Search flights"}
                </a>
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  );
}
