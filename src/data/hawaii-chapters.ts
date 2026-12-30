export type HawaiiChapter = {
  id: string;
  number: string;
  label: string;
  description: string;
  areas?: string[];
  focus:
    | { kind: "home" }
    | { kind: "hawaii" }
    | { kind: "kohala" }
    | { kind: "place"; lat: number; lng: number; distance: number; height: number };
};

export const HAWAII_CHAPTERS: HawaiiChapter[] = [
  {
    id: "all",
    number: "01",
    label: "Whole chain",
    description: "The raised Hawaiian islands, with Hawaiʻi Island carrying Maunakea, Mauna Loa, and the Kohala cliffs.",
    focus: { kind: "home" },
  },
  {
    id: "hawaii",
    number: "02",
    label: "Hawaiʻi Island",
    description: "The close view of the island loop: two high volcanoes, the west-side coast, and the wet east side.",
    focus: { kind: "hawaii" },
  },
  {
    id: "kona",
    number: "03",
    label: "Kona",
    description: "Arrival on the west side, then the lava coast at Honaunau.",
    areas: ["Kona", "Captain Cook"],
    focus: { kind: "place", lat: 19.58, lng: -155.97, distance: 14, height: 10 },
  },
  {
    id: "volcano",
    number: "04",
    label: "Volcano",
    description: "Kīlauea Iki and the Halemaʻumaʻu overlooks in the national park.",
    areas: ["Hawaiʻi Volcanoes National Park"],
    focus: { kind: "place", lat: 19.42, lng: -155.27, distance: 8, height: 6 },
  },
  {
    id: "maunakea",
    number: "05",
    label: "Maunakea",
    description: "The visitor station below the summit, for sunset and stars.",
    areas: ["Maunakea"],
    focus: { kind: "place", lat: 19.76, lng: -155.46, distance: 10, height: 8 },
  },
  {
    id: "hamakua",
    number: "06",
    label: "Hāmākua and Kohala",
    description: "Pololū cliffs, Waipiʻo from the lookout, and the ʻAkaka Falls loop.",
    areas: ["Kohala", "Hāmākua", "Honomū"],
    focus: { kind: "kohala" },
  },
  {
    id: "hilo",
    number: "07",
    label: "Hilo",
    description: "The alternate airport if the loop starts on the east side.",
    areas: ["Hilo"],
    focus: { kind: "place", lat: 19.72, lng: -155.05, distance: 9, height: 7 },
  },
  {
    id: "kau",
    number: "08",
    label: "Kaʻū",
    description: "Punaluʻu black sand on the south coast.",
    areas: ["Kaʻū"],
    focus: { kind: "place", lat: 19.14, lng: -155.5, distance: 9, height: 7 },
  },
];

export function chapterForArea(area: string) {
  return HAWAII_CHAPTERS.find((chapter) => chapter.areas?.includes(area)) ?? HAWAII_CHAPTERS[1];
}
