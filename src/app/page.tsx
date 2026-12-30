import Link from "next/link";
import { Hero } from "@/components/Hero";
import { HomeExperience } from "@/components/HomeExperience";
import { PlacesExplorer } from "@/components/PlacesExplorer";
import { getActivities, getItinerary, getLocations, getTrip } from "@/lib/content";

export default function Home() {
  const trip = getTrip();
  const itinerary = getItinerary();
  const locations = getLocations();
  const activities = getActivities();

  return (
    <HomeExperience>
      <Hero />
      <section className="loop-section loop-section--atlas" id="loop">
        <p className="section-kicker">Islands</p>
        <h2>The islands in terrain</h2>
        <p className="lede">
          {trip.lodging.notes} Fly the island chapters, pan the raised terrain, and open a trail to see the path on the land.
        </p>
        <PlacesExplorer locations={locations} activities={activities} />
      </section>
      <section className="hub" id="hub">
        <h2>Plan the weekend</h2>
        <p className="lede">{trip.dates.notes}</p>
        <div className="hub-links">
          <Link href="/dates">
            <strong>Availability</strong>
            <span>March to June 2027, five people, Toronto time.</span>
          </Link>
          <Link href="/activities">
            <strong>Draft days</strong>
            <span>{itinerary.days.length} days of hikes, overlooks, and water.</span>
          </Link>
          <Link href="/stay">
            <strong>Accommodations</strong>
            <span>Lodging is still open. Compare the current house ideas.</span>
          </Link>
          <Link href="/flights">
            <strong>Flights</strong>
            <span>Toronto to Kona, still waiting on dates.</span>
          </Link>
        </div>
      </section>
    </HomeExperience>
  );
}
