"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { IslandMap } from "@/components/IslandMap";
import { HAWAII_CHAPTERS, chapterForArea } from "@/data/hawaii-chapters";
import type { Activity, Location } from "@/lib/content";

function mapsUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function PlacesExplorer({
  locations,
  activities,
  initialId = null,
}: {
  locations: Location[];
  activities: Activity[];
  initialId?: string | null;
}) {
  const reduce = useReducedMotion();
  const queryId =
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("place");
  const requestedId = initialId ?? queryId;
  const startId = requestedId && locations.some((location) => location.id === requestedId)
    ? requestedId
    : null;
  const startChapter = startId
    ? chapterForArea(locations.find((location) => location.id === startId)?.area ?? "").id
    : "all";
  const [openId, setOpenId] = useState<string | null>(startId);
  const [focusId, setFocusId] = useState<string | null>(startId);
  const [chapterId, setChapterId] = useState(startChapter);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const activitiesByLocation = useMemo(() => {
    const grouped: Record<string, Activity[]> = {};
    for (const activity of activities) {
      if (!activity.locationId) continue;
      grouped[activity.locationId] ??= [];
      grouped[activity.locationId].push(activity);
    }
    return grouped;
  }, [activities]);
  const chapter = HAWAII_CHAPTERS.find((item) => item.id === chapterId) ?? HAWAII_CHAPTERS[0];
  const visibleLocations = locations.filter((location) => !chapter.areas || chapter.areas.includes(location.area));
  const selected = locations.find((location) => location.id === openId) ?? null;
  const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const results = locations.filter((location) => {
    const haystack = fold(`${location.name} ${location.area} ${location.kind}`);
    return haystack.includes(fold(query.trim()));
  });

  function select(id: string) {
    const location = locations.find((item) => item.id === id);
    setOpenId(id);
    setFocusId(id);
    if (location) setChapterId(chapterForArea(location.area).id);
    setSearchOpen(false);
    setQuery("");
  }

  function toggle(id: string) {
    setOpenId((current) => (current === id ? null : id));
    setFocusId(id);
    const location = locations.find((item) => item.id === id);
    if (location) setChapterId(chapterForArea(location.area).id);
  }

  function chooseChapter(id: string) {
    setChapterId(id);
    setFocusId(null);
    setOpenId(null);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setSearchOpen(false);
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const index = HAWAII_CHAPTERS.findIndex((item) => item.id === chapterId);
        const next = event.key === "ArrowDown"
          ? Math.min(HAWAII_CHAPTERS.length - 1, index + 1)
          : Math.max(0, index - 1);
        if (next !== index) chooseChapter(HAWAII_CHAPTERS[next].id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chapterId]);

  return (
    <div className="places-explorer atlas-shell" data-chapter={chapterId}>
      <IslandMap
        locations={locations}
        activeId={openId}
        focusId={focusId}
        chapterId={chapterId}
        onSelect={select}
      />
      <aside className="atlas-rail" aria-label="Island chapters and places">
        <div className="atlas-brand">
          <p>Hawaiʻi atlas</p>
          <strong>{locations.length} places · {HAWAII_CHAPTERS.length - 1} chapters</strong>
        </div>
        <nav className="area-list" aria-label="Explore by area">
          {HAWAII_CHAPTERS.map((item) => {
            const count = item.areas
              ? locations.filter((location) => item.areas?.includes(location.area)).length
              : locations.length;
            return (
              <button
                key={item.id}
                type="button"
                className={item.id === chapterId ? "area-button is-active" : "area-button"}
                data-chapter={item.id}
                onClick={() => chooseChapter(item.id)}
              >
                <span>{item.number}</span>
                <span>{item.label}</span>
                <span>{count}</span>
              </button>
            );
          })}
        </nav>
        <p className="atlas-chapter-copy">{chapter.description}</p>
        <div className="place-list">
          {visibleLocations.map((location) => {
            const open = openId === location.id;
            const related = activitiesByLocation[location.id] ?? [];
            const photo = related.find((activity) => activity.photo)?.photo ?? location.photo;
            const photoAlt = related.find((activity) => activity.photoAlt)?.photoAlt ?? location.name;
            return (
              <article
                className={open ? "place-row is-open" : "place-row"}
                key={location.id}
                data-location-id={location.id}
              >
                <button
                  className="place-toggle"
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(location.id)}
                >
                  <span>
                    <strong>{location.name}</strong>
                    <small>
                      {location.kind} in {location.area}
                    </small>
                  </span>
                  <span className="place-toggle-label">{open ? "Hide details" : "See more"}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      className="place-details"
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduce ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {photo ? (
                        <div className="place-photo">
                          <Image src={photo} alt={photoAlt} fill sizes="(max-width: 900px) 100vw, 320px" />
                        </div>
                      ) : null}
                      <p>{location.details || location.notes}</p>
                      {location.details ? <p>{location.notes}</p> : null}
                      {related.length ? (
                        <ul>
                          {related.map((activity) => (
                            <li key={activity.id}>
                              <strong>{activity.name}</strong>
                              <span>
                                {activity.duration}, {activity.difficulty}. {activity.photoNote}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <a className="maps" href={mapsUrl(location.mapsQuery)} target="_blank" rel="noreferrer">
                        Open in Maps
                      </a>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      </aside>
      <button className="atlas-search-trigger" type="button" onClick={() => setSearchOpen(true)}>
        Search places
      </button>
      {selected ? (
        <section className="atlas-detail" aria-live="polite">
          <p>{selected.kind} · {selected.area}</p>
          <h3>{selected.name}</h3>
          <p>{selected.details || selected.notes}</p>
        </section>
      ) : (
        <section className="atlas-detail atlas-detail--hint">
          <p>How to explore</p>
          <ul>
            <li>Step through the chapters</li>
            <li>Search any place</li>
            <li>Tap a pin or label for details</li>
          </ul>
        </section>
      )}
      {searchOpen ? (
        <div className="atlas-search" role="dialog" aria-label="Search places">
          <input
            autoFocus
            type="search"
            value={query}
            placeholder="Search places by name, area, or kind"
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="atlas-search-results">
            {results.map((location) => (
              <button key={location.id} type="button" onClick={() => select(location.id)}>
                <strong>{location.name}</strong>
                <span>{location.kind} in {location.area}</span>
              </button>
            ))}
          </div>
          <button type="button" className="atlas-search-close" onClick={() => setSearchOpen(false)}>
            Close
          </button>
        </div>
      ) : null}
    </div>
  );
}
