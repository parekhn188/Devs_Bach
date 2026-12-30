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
          </article>
        ))}
      </div>
    </main>
  );
}
