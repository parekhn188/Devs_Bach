import { PlacesExplorer } from "@/components/PlacesExplorer";
import { getActivities, getLocations } from "@/lib/content";

export default function PlacesPage() {
  const locations = getLocations();
  const activities = getActivities();

  return (
    <main className="page page-atlas" id="places">
      <p className="section-kicker">Places</p>
      <h1>Where the loop goes</h1>
      <p className="lede">
        Trailheads, overlooks, and airports. Fly the island chapters, pan the terrain, and open a trail to see the path on the land.
      </p>
      <PlacesExplorer locations={locations} activities={activities} />
    </main>
  );
}
