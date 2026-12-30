"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { assetPath } from "@/lib/asset";

type Status = "available" | "maybe" | "unavailable";

type Entry = {
  date: string;
  name: string;
  status: Status;
  allDay: boolean;
  start: string;
  end: string;
  person: string;
  mine: boolean;
};

const FIRST = "2027-03-01";
const LAST = "2027-06-30";
const MONTHS = [
  { id: "march", label: "March", key: "2027-03" },
  { id: "april", label: "April", key: "2027-04" },
  { id: "may", label: "May", key: "2027-05" },
  { id: "june", label: "June", key: "2027-06" },
] as const;

const STATUSES: Record<Status, string> = {
  available: "Available",
  maybe: "Maybe",
  unavailable: "Unavailable",
};

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDate(s: string) {
  return new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
}

function torontoToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function allowedDate(key: string) {
  return key >= FIRST && key <= LAST;
}

function range(a: string, b: string) {
  const lo = a < b ? a : b;
  const hi = a > b ? a : b;
  const result: string[] = [];
  for (let d = parseDate(lo); dateKey(d) <= hi; d.setDate(d.getDate() + 1)) {
    const key = dateKey(d);
    if (allowedDate(key)) result.push(key);
  }
  return result;
}

function shortDate(key: string) {
  return parseDate(key).toLocaleDateString("en-CA", { month: "short", day: "numeric" });
}

function fmtTime(t: string) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}${h >= 12 ? " PM" : " AM"}`;
}

function monthStart(key: string) {
  const d = parseDate(`${key}-01`);
  d.setDate(1);
  return d;
}

const STATIC_STORE = "availability-static-entries";

type StoredEntry = Omit<Entry, "mine">;

async function loadStaticEntries(editKey: string): Promise<Entry[]> {
  const seedRes = await fetch(assetPath("/data/availability-seed.json"), { cache: "no-store" });
  const seed = seedRes.ok ? ((await seedRes.json()) as { entries?: StoredEntry[] }) : { entries: [] };
  const overlay = JSON.parse(localStorage.getItem(STATIC_STORE) || "[]") as StoredEntry[];
  const merged = [...(seed.entries ?? [])];
  for (const entry of overlay) {
    const index = merged.findIndex((item) => item.date === entry.date && item.person === entry.person);
    if (index >= 0) merged[index] = entry;
    else merged.push(entry);
  }
  return merged.map((entry) => ({ ...entry, mine: entry.person === editKey }));
}

function writeStaticEntries(entries: StoredEntry[]) {
  localStorage.setItem(STATIC_STORE, JSON.stringify(entries));
}

function randomId() {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === "function") {
    return webCrypto.randomUUID();
  }
  if (webCrypto && typeof webCrypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    webCrypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `id-${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

export function AvailabilityCalendar() {
  const today = torontoToday();
  const initial = allowedDate(today) ? today : FIRST;
  const [month, setMonth] = useState(() => monthStart(initial.slice(0, 7)));
  const [selected, setSelected] = useState(initial);
  const [selection, setSelection] = useState<Set<string>>(new Set([initial]));
  const [anchor, setAnchor] = useState(initial);
  const [multiMode, setMultiMode] = useState(false);
  const [freshMulti, setFreshMulti] = useState(false);
  const [explicitSelection, setExplicitSelection] = useState(false);
  const [records, setRecords] = useState<Entry[]>([]);
  const [live, setLive] = useState<"connecting" | "live" | "bad">("connecting");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<Status>("available");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [timeOpen, setTimeOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackBad, setFeedbackBad] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const tokenRef = useRef("");
  const gestureRef = useRef<{
    id: number;
    start: string;
    end: string;
    moved: boolean;
    original: string[];
    originalFocus: string;
    originalAnchor: string;
  } | null>(null);
  const suppressClick = useRef(false);
  const lastOwn = useRef<Entry | null>(null);
  const generation = useRef(0);
  const gridRef = useRef<HTMLDivElement>(null);

  const monthKey = dateKey(month).slice(0, 7);
  const selectionKeys = useMemo(() => Array.from(selection).sort(), [selection]);

  const getDay = useCallback(
    (key: string) =>
      records.filter((entry) => entry.date === key).sort((a, b) => a.name.localeCompare(b.name)),
    [records],
  );

  const refresh = useCallback(async () => {
    const myGen = ++generation.current;
    const mk = monthKey;
    try {
      try {
        const data = await Promise.all(
          MONTHS.map(async (item) => {
            const res = await fetch(`/api/availability?month=${item.key}`, {
              headers: { "X-Edit-Key": tokenRef.current },
              cache: "no-store",
            });
            if (!res.ok) throw new Error("Sync failed");
            return res.json() as Promise<{ entries: Entry[] }>;
          }),
        );
        if (myGen !== generation.current) return;
        setRecords(data.flatMap((item) => item.entries));
        setLive("live");
        return;
      } catch {
        const entries = await loadStaticEntries(tokenRef.current);
        if (myGen !== generation.current) return;
        setRecords(entries);
        setLive("live");
      }
    } catch {
      if (myGen === generation.current) setLive("bad");
    }
    void mk;
  }, [monthKey]);

  useEffect(() => {
    let token = localStorage.getItem("availability-device");
    if (!token) {
      token = randomId() + randomId();
      localStorage.setItem("availability-device", token);
    }
    tokenRef.current = token;
    setName(localStorage.getItem("availability-name") || "");
    void refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden && !busy && !gestureRef.current) void refresh();
    }, 5000);
    const onVis = () => {
      if (!document.hidden && !busy && !gestureRef.current) void refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [busy, refresh]);

  useEffect(() => {
    const multiple = selectionKeys.length > 1;
    const rows = multiple
      ? records.filter((entry) => selection.has(entry.date))
      : getDay(selected);
    const ownRows = rows.filter((entry) => entry.mine);
    const own = multiple ? null : ownRows[0] ?? null;
    if (!multiple && !dirty && JSON.stringify(own) !== JSON.stringify(lastOwn.current)) {
      setName(own?.name || localStorage.getItem("availability-name") || "");
      setStatus(own?.status || "available");
      setStart(own?.start || "");
      setEnd(own?.end || "");
      setTimeOpen(Boolean(own?.start || own?.end));
      setDirty(false);
      lastOwn.current = own;
    }
  }, [dirty, getDay, records, selected, selection, selectionKeys.length]);

  function commitSelection(keys: string[], focus: string, newAnchor = focus) {
    if (!keys.length) return;
    const draft = dirty ? { name, status, timeOpen, start, end } : null;
    setExplicitSelection(true);
    setFreshMulti(false);
    setSelection(new Set(keys));
    setSelected(keys.includes(focus) ? focus : keys[keys.length - 1]);
    setAnchor(newAnchor);
    setDirty(false);
    lastOwn.current = null;
    setFeedback("");
    if (draft) {
      setName(draft.name);
      setStatus(draft.status);
      setStart(draft.start);
      setEnd(draft.end);
      setTimeOpen(draft.timeOpen);
      setDirty(true);
    }
  }

  function selectDate(key: string) {
    if (busy || !allowedDate(key)) return;
    setExplicitSelection(true);
    setSelection(new Set([key]));
    setSelected(key);
    setAnchor(key);
    setDirty(false);
    lastOwn.current = null;
    setFeedback("");
    if (key.slice(0, 7) !== monthKey) {
      setMonth(monthStart(key.slice(0, 7)));
    }
  }

  function handleDayClick(key: string, event: React.MouseEvent) {
    if (busy || suppressClick.current) return;
    if (event.shiftKey) {
      commitSelection(range(anchor, key), key, anchor);
      return;
    }
    if (multiMode || event.ctrlKey || event.metaKey) {
      const keys = new Set(multiMode && freshMulti ? [] : selection);
      if (keys.has(key) && keys.size > 1) keys.delete(key);
      else keys.add(key);
      commitSelection(Array.from(keys).sort(), key);
      return;
    }
    selectDate(key);
  }

  function showMonth(key: string) {
    if (busy || key === monthKey) return;
    const day = `${key}-01`;
    if (!allowedDate(day)) return;
    if (multiMode || selection.size > 1) {
      setMonth(monthStart(key));
    } else {
      selectDate(day);
    }
  }

  useEffect(() => {
    function onMove(event: PointerEvent) {
      const gesture = gestureRef.current;
      if (!gesture || gesture.id !== event.pointerId || busy) return;
      const day = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-date]");
      if (!day || !gridRef.current?.contains(day)) return;
      const key = (day as HTMLElement).dataset.date;
      if (!key || key === gesture.end) return;
      gesture.end = key;
      if (key !== gesture.start || gesture.moved) {
        gesture.moved = true;
        setSelection(new Set(range(gesture.start, key)));
        setSelected(key);
        setDragging(true);
        if (event.cancelable) event.preventDefault();
      }
    }
    function finish(event: PointerEvent, cancel = false) {
      const gesture = gestureRef.current;
      if (!gesture || gesture.id !== event.pointerId) return;
      gestureRef.current = null;
      setDragging(false);
      if (cancel) {
        setSelection(new Set(gesture.original));
        setSelected(gesture.originalFocus);
        setAnchor(gesture.originalAnchor);
        return;
      }
      if (gesture.moved) {
        suppressClick.current = true;
        window.setTimeout(() => {
          suppressClick.current = false;
        }, 250);
        commitSelection(range(gesture.start, gesture.end), gesture.end, gesture.start);
      }
    }
    const onUp = (event: PointerEvent) => finish(event);
    const onCancel = (event: PointerEvent) => finish(event, true);
    document.addEventListener("pointermove", onMove, { passive: false });
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onCancel);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
    };
  });

  const gridDates = useMemo(() => {
    const first = new Date(month);
    first.setDate(1 - month.getDay());
    const total =
      Math.ceil((month.getDay() + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) *
      7;
    return Array.from({ length: total }, (_, i) => {
      const d = new Date(first);
      d.setDate(first.getDate() + i);
      return d;
    });
  }, [month]);

  const multiple = selectionKeys.length > 1;
  const dayRows = multiple
    ? records.filter((entry) => selection.has(entry.date))
    : getDay(selected);
  const ownRows = dayRows.filter((entry) => entry.mine);
  const own = multiple ? null : ownRows[0];
  const peopleCount = new Set(records.map((entry) => entry.person)).size;

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const trimmed = name.trim();
    const allDay = !start && !end;
    if (!trimmed) {
      setFeedback("Enter your name.");
      setFeedbackBad(true);
      return;
    }
    if (!allDay && (!start || !end || start >= end)) {
      setFeedback("Choose an end time after the start time.");
      setFeedbackBad(true);
      return;
    }
    setBusy(true);
    setFeedback("Saving…");
    setFeedbackBad(false);
    try {
      let saved = 0;
      try {
        for (let i = 0; i < selectionKeys.length; i += 30) {
          const group = selectionKeys.slice(i, i + 30);
          const res = await fetch("/api/availability", {
            method: "PUT",
            headers: { "Content-Type": "application/json", "X-Edit-Key": tokenRef.current },
            body: JSON.stringify({
              dates: group,
              name: trimmed,
              status,
              allDay,
              start: allDay ? "" : start,
              end: allDay ? "" : end,
            }),
          });
          const result = (await res.json()) as { count?: number };
          saved += result.count || 0;
          if (saved > 0) localStorage.setItem("availability-name", trimmed);
          if (!res.ok) {
            await refresh();
            throw new Error(`Saved ${saved} of ${selectionKeys.length} dates. Retry to finish.`);
          }
          setFeedback(`Saving ${saved} of ${selectionKeys.length} dates…`);
        }
      } catch (error) {
        if (saved > 0) throw error;
        const overlay = JSON.parse(localStorage.getItem(STATIC_STORE) || "[]") as StoredEntry[];
        for (const date of selectionKeys) {
          const next = overlay.filter((entry) => !(entry.date === date && entry.person === tokenRef.current));
          next.push({
            date,
            name: trimmed,
            status,
            allDay,
            start: allDay ? "" : start,
            end: allDay ? "" : end,
            person: tokenRef.current,
          });
          overlay.splice(0, overlay.length, ...next);
        }
        writeStaticEntries(overlay);
        localStorage.setItem("availability-name", trimmed);
      }
      setDirty(false);
      await refresh();
      setFeedback(
        selectionKeys.length === 1
          ? "Saved. Everyone can see your update."
          : `Saved availability for ${selectionKeys.length} dates.`,
      );
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not save. Please retry.");
      setFeedbackBad(true);
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    if (busy) return;
    const dates = selectionKeys.filter((key) => getDay(key).some((entry) => entry.mine));
    if (!dates.length) return;
    setBusy(true);
    try {
      let removed = 0;
      try {
        for (let i = 0; i < dates.length; i += 30) {
          const group = dates.slice(i, i + 30);
          const res = await fetch(`/api/availability?dates=${encodeURIComponent(group.join(","))}`, {
            method: "DELETE",
            headers: { "X-Edit-Key": tokenRef.current },
          });
          const result = (await res.json()) as { count?: number };
          removed += result.count || 0;
          if (!res.ok) {
            await refresh();
            throw new Error(`Removed ${removed} of ${dates.length} dates. Retry to finish.`);
          }
          setFeedback(`Removing ${removed} of ${dates.length} dates…`);
        }
      } catch (error) {
        if (removed > 0) throw error;
        const overlay = (JSON.parse(localStorage.getItem(STATIC_STORE) || "[]") as StoredEntry[]).filter(
          (entry) => !(dates.includes(entry.date) && entry.person === tokenRef.current),
        );
        writeStaticEntries(overlay);
      }
      setDirty(false);
      lastOwn.current = null;
      await refresh();
      setFeedback(dates.length === 1 ? "Availability removed." : `Removed availability for ${dates.length} dates.`);
      setFeedbackBad(false);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not remove.");
      setFeedbackBad(true);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/dates`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this calendar link:", `${location.origin}/dates`);
    }
  }

  return (
    <div className="cal-shell">
      <div className="cal-top">
        <div>
          <p className="eyebrow">March–June 2027</p>
          <h1>Availability</h1>
          <p className="lede">Select a date or drag across several days to add your availability.</p>
        </div>
        <div className="cal-top-actions">
          <div className={`live ${live === "live" ? "ok" : live === "bad" ? "bad" : ""}`} role="status">
            <span className="dot" />
            <span>{live === "live" ? "Live" : live === "bad" ? "Sync unavailable" : "Connecting"}</span>
          </div>
          <button className="ghost-btn" type="button" onClick={() => void copyLink()}>
            {copied ? "Copied!" : "Copy link"}
          </button>
          <p className="people">
            <b>{peopleCount}</b> participants from March to June
          </p>
        </div>
      </div>

      <div className="cal-layout">
        <section className="cal-card" aria-label="Monthly calendar">
          <div className="cal-toolbar">
            <h2>{month.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}</h2>
            <div className="month-tabs" aria-label="Choose month">
              {MONTHS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ghost-btn"
                  aria-pressed={monthKey === item.key}
                  disabled={busy}
                  onClick={() => showMonth(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="legend">
            <span>
              <i className="swatch avail" /> Available
            </span>
            <span>
              <i className="swatch maybe" /> Maybe
            </span>
            <span>
              <i className="swatch unavail" /> Unavailable
            </span>
          </div>
          <p className="hint">
            Drag across days to select a range, or use Multi-select to pick individual dates across the four months.
          </p>
          <div className="selectionbar">
            <span className="selectioncount">
              {selection.size === 1 ? "1 date selected" : `${selection.size} dates selected`}
            </span>
            <div className="selectiontools">
              {selection.size >= 2 ? (
                <button className="ghost-btn" type="button" disabled={busy} onClick={() => commitSelection([selected], selected)}>
                  Clear
                </button>
              ) : null}
              <button
                className="ghost-btn"
                type="button"
                aria-pressed={multiMode}
                disabled={busy}
                onClick={() => {
                  if (busy) return;
                  const next = !multiMode;
                  setMultiMode(next);
                  setFreshMulti(next && selection.size === 1 && !explicitSelection);
                }}
              >
                Multi-select
              </button>
            </div>
          </div>
          <div className="week">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div
            ref={gridRef}
            className={`grid ${multiMode ? "multi-mode" : ""} ${dragging ? "dragging" : ""}`}
            onPointerDown={(event) => {
              if (busy || event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey) return;
              if (event.pointerType === "touch" && !multiMode) return;
              const day = (event.target as HTMLElement).closest("[data-date]") as HTMLElement | null;
              if (!day?.dataset.date) return;
              gestureRef.current = {
                id: event.pointerId,
                start: day.dataset.date,
                end: day.dataset.date,
                moved: false,
                original: selectionKeys,
                originalFocus: selected,
                originalAnchor: anchor,
              };
            }}
          >
            {gridDates.map((date) => {
              const key = dateKey(date);
              if (!allowedDate(key)) {
                return <div key={key} className="day blank-day" aria-hidden="true" />;
              }
              const rows = getDay(key);
              const free = rows.filter((row) => row.status === "available").length;
              return (
                <button
                  key={key}
                  type="button"
                  data-date={key}
                  className={`day${date.getMonth() !== month.getMonth() ? " outside" : ""}${key === today ? " today" : ""}${selection.has(key) ? " selected" : ""}`}
                  aria-pressed={selection.has(key)}
                  aria-label={`${date.toLocaleDateString("en-CA", { dateStyle: "full" })}, ${rows.length} responses`}
                  onClick={(event) => handleDayClick(key, event)}
                >
                  <div className="dateTop">
                    <span className="dayNum">{date.getDate()}</span>
                    {free ? <span className="count">{free} free</span> : null}
                  </div>
                  {rows.slice(0, 2).map((row) => (
                    <span key={`${row.person}-${row.date}`} className={`tag ${row.status}`}>
                      {row.name}
                    </span>
                  ))}
                  {rows.length > 2 ? <span className="more">+{rows.length - 2} more</span> : null}
                </button>
              );
            })}
          </div>
          <div className="foot">All times in Toronto (Eastern Time). Updates refresh automatically.</div>
        </section>

        <aside className="cal-card panel">
          <h2>
            {multiple
              ? `${selectionKeys.length} dates selected`
              : parseDate(selected).toLocaleDateString("en-CA", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
          </h2>
          <p className="subtitle">
            {multiple
              ? `${selectionKeys.length <= 3 ? selectionKeys.map(shortDate).join(", ") : `${shortDate(selectionKeys[0])} – ${shortDate(selectionKeys[selectionKeys.length - 1])}`} · Apply the same availability to all selected dates.`
              : "Your availability"}
          </p>
          <form onSubmit={(event) => void onSave(event)} onInput={() => setDirty(true)}>
            <label className="field" htmlFor="name">
              Your name
            </label>
            <input
              className="input"
              id="name"
              maxLength={50}
              placeholder="Enter a display name"
              required
              autoComplete="given-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <span className="field">Status</span>
            <div className="choices">
              {(["available", "maybe", "unavailable"] as Status[]).map((value) => (
                <label key={value} className="choice">
                  <input
                    type="radio"
                    name="status"
                    value={value}
                    checked={status === value}
                    onChange={() => setStatus(value)}
                  />
                  <i className={`swatch ${value === "available" ? "avail" : value}`} />
                  {STATUSES[value]}
                </label>
              ))}
            </div>
            <details className="time-details" open={timeOpen} onToggle={(event) => setTimeOpen(event.currentTarget.open)}>
              <summary>Time range (optional)</summary>
              <div className="times">
                <label className="timeLabel">
                  From
                  <input className="input" type="time" value={start} onChange={(event) => setStart(event.target.value)} />
                </label>
                <label className="timeLabel">
                  To
                  <input className="input" type="time" value={end} onChange={(event) => setEnd(event.target.value)} />
                </label>
              </div>
              <p className="timeHint">Leave both blank for the whole date.</p>
              {start || end ? (
                <button
                  className="ghost-btn"
                  type="button"
                  onClick={() => {
                    setStart("");
                    setEnd("");
                    setDirty(true);
                  }}
                >
                  Clear times
                </button>
              ) : null}
            </details>
            <div className="actions">
              <button className="primary-btn" type="submit" disabled={busy}>
                {multiple ? `Save ${selectionKeys.length} dates` : own ? "Update availability" : "Save availability"}
              </button>
              {ownRows.length ? (
                <button className="ghost-btn remove" type="button" disabled={busy} onClick={() => void onRemove()}>
                  {multiple ? "Remove mine" : "Remove"}
                </button>
              ) : null}
            </div>
            <p className={`feedback${feedbackBad ? " error" : ""}`} role="status">
              {feedback}
            </p>
          </form>
          <div className="section">
            <h3>
              {multiple ? "Selected dates" : "Everyone on this day"}{" "}
              <span>{multiple ? `(${selectionKeys.length})` : dayRows.length ? `(${dayRows.length})` : ""}</span>
            </h3>
            <div className="entries">
              {multiple
                ? selectionKeys.map((key) => {
                    const rows = getDay(key);
                    const free = rows.filter((row) => row.status === "available").length;
                    const mine = rows.find((row) => row.mine);
                    return (
                      <div className="entry" key={key}>
                        <div>
                          <strong>{shortDate(key)}</strong>
                          <small>
                            {rows.length
                              ? `${free} available · ${rows.length} response${rows.length === 1 ? "" : "s"}`
                              : "No responses yet"}
                          </small>
                        </div>
                        {mine ? <span className={`tag ${mine.status}`}>{STATUSES[mine.status]}</span> : null}
                      </div>
                    );
                  })
                : dayRows.length
                  ? dayRows.map((row) => (
                      <div className="entry" key={`${row.person}-${row.date}`}>
                        <div>
                          <strong>
                            {row.name}
                            {row.mine ? " (you)" : ""}
                          </strong>
                          {!row.allDay ? (
                            <small>
                              {fmtTime(row.start)} – {fmtTime(row.end)}
                            </small>
                          ) : null}
                        </div>
                        <span className={`tag ${row.status}`}>{STATUSES[row.status]}</span>
                      </div>
                    ))
                  : <div className="empty">No availability added yet.</div>}
            </div>
          </div>
          <p className="privacy">
            Anyone with the link can see all display names and availability. Your entries can be edited on this browser.
            This local calendar was rebuilt to match the group calendar, and starts from a snapshot of those responses.
          </p>
        </aside>
      </div>
    </div>
  );
}
