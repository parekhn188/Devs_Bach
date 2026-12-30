import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const contentDir = path.join(process.cwd(), "content");

function readYaml<T>(file: string): T {
  const raw = fs.readFileSync(path.join(contentDir, file), "utf8");
  return parse(raw) as T;
}

export type Trip = {
  title: string;
  groomNote: string;
  island: string;
  islandShort: string;
  timezone: string;
  availabilityWindow: { start: string; end: string };
  dates: {
    status: string;
    confirmedStart: string | null;
    confirmedEnd: string | null;
    notes: string;
  };
  airports: { primary: string; alternate: string; notes: string };
  lodging: { status: string; area: string; notes: string };
  cars: { count: number; notes: string };
  packing: string[];
};

export type Person = { id: string; name: string; origin: string };

export type Location = {
  id: string;
  name: string;
  area: string;
  kind: string;
  lat: number;
  lng: number;
  mapsQuery: string;
  notes: string;
  details?: string;
  photo?: string;
};

export type Activity = {
  id: string;
  name: string;
  locationId?: string;
  island?: string;
  kind: string;
  status: string;
  duration: string;
  difficulty: string;
  photoNote: string;
  notes: string;
  photo?: string;
  photoAlt?: string;
  link?: string;
  linkLabel?: string;
};

export type Flight = {
  id: string;
  personId: string;
  name: string;
  status: string;
  airline: string | null;
  flight: string | null;
  from: string;
  to: string;
  depart: string | null;
  arrive: string | null;
  notes: string;
  link?: string;
  linkLabel?: string;
};

export type FlightsFile = {
  suggestedRouting: { origin: string; arrive: string; notes: string };
  window: { earliest: string; latest: string };
  windows?: { id: string; start: string; end: string; nights: number; fareCadPerPerson?: number; cheapestSeenCad?: number; notes: string; link?: string; linkLabel?: string }[];
  flights: Flight[];
};

export type StayOption = {
  id: string;
  name: string;
  area: string;
  kind: string;
  status: string;
  sleeps: number;
  nights: number;
  notes: string;
  link?: string;
  linkLabel?: string;
};

export type Accommodations = {
  status: string;
  summary: string;
  needs: string[];
  options: StayOption[];
};

export type Itinerary = {
  status: string;
  days: {
    id: string;
    title: string;
    summary: string;
    stops: {
      time: string;
      title: string;
      activityId?: string;
      locationId?: string;
      notes?: string;
    }[];
  }[];
};

export function getTrip() {
  return readYaml<Trip>("trip.yaml");
}

export function getPeople() {
  return readYaml<{ people: Person[] }>("people.yaml").people;
}

export function getLocations() {
  return readYaml<{ locations: Location[] }>("locations.yaml").locations;
}

export function getActivities() {
  return readYaml<{ activities: Activity[] }>("activities.yaml").activities;
}

export function getFlights() {
  return readYaml<FlightsFile>("flights.yaml");
}

export function getItinerary() {
  return readYaml<Itinerary>("itinerary.yaml");
}

export function getAccommodations() {
  return readYaml<Accommodations>("accommodations.yaml");
}

export function mapsUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function hasMapPoint(location: Location) {
  return Number.isFinite(location.lat) && Number.isFinite(location.lng);
}

export function getLoopRoute(locations = getLocations(), itinerary = getItinerary()) {
  const byId = Object.fromEntries(locations.map((location) => [location.id, location]));
  const seen = new Set<string>();
  const route: Location[] = [];

  for (const day of itinerary.days) {
    for (const stop of day.stops) {
      const location = stop.locationId ? byId[stop.locationId] : undefined;
      if (!location || seen.has(location.id) || !hasMapPoint(location)) continue;
      seen.add(location.id);
      route.push(location);
    }
  }

  for (const location of locations) {
    if (seen.has(location.id) || !hasMapPoint(location)) continue;
    seen.add(location.id);
    route.push(location);
  }

  return route;
}

export type FoodPlace = { name: string; island: string; area: string; notes: string; link: string };

export function getFood() {
  return readYaml<{ places: FoodPlace[] }>("food.yaml").places;
}
