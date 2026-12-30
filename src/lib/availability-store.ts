import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type AvailabilityStatus = "available" | "maybe" | "unavailable";

export type StoredEntry = {
  date: string;
  name: string;
  status: AvailabilityStatus;
  allDay: boolean;
  start: string;
  end: string;
  person: string;
};

type StoreFile = { entries: StoredEntry[] };

const dataDir = path.join(process.cwd(), "data");
const storePath = path.join(dataDir, "availability.json");
const seedPath = path.join(dataDir, "availability-seed.json");

function hashKey(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function ensureStore() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(storePath)) {
    if (fs.existsSync(seedPath)) {
      const seed = JSON.parse(fs.readFileSync(seedPath, "utf8")) as StoreFile;
      fs.writeFileSync(storePath, JSON.stringify({ entries: seed.entries }, null, 2));
    } else {
      fs.writeFileSync(storePath, JSON.stringify({ entries: [] }, null, 2));
    }
  }
}

function readStore(): StoreFile {
  ensureStore();
  return JSON.parse(fs.readFileSync(storePath, "utf8")) as StoreFile;
}

function writeStore(store: StoreFile) {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2));
}

export function listMonth(month: string, editKey?: string | null) {
  const person = editKey ? hashKey(editKey) : null;
  const entries = readStore()
    .entries.filter((entry) => entry.date.startsWith(month))
    .map((entry) => ({
      ...entry,
      mine: person !== null && entry.person === person,
    }));
  return { entries };
}

export function saveDates(input: {
  dates: string[];
  name: string;
  status: AvailabilityStatus;
  allDay: boolean;
  start: string;
  end: string;
  editKey: string;
}) {
  const person = hashKey(input.editKey);
  const store = readStore();
  let count = 0;
  for (const date of input.dates) {
    store.entries = store.entries.filter(
      (entry) => !(entry.date === date && entry.person === person),
    );
    store.entries.push({
      date,
      name: input.name,
      status: input.status,
      allDay: input.allDay,
      start: input.allDay ? "" : input.start,
      end: input.allDay ? "" : input.end,
      person,
    });
    count += 1;
  }
  writeStore(store);
  return { count };
}

export function removeDates(dates: string[], editKey: string) {
  const person = hashKey(editKey);
  const store = readStore();
  const before = store.entries.length;
  store.entries = store.entries.filter(
    (entry) => !(dates.includes(entry.date) && entry.person === person),
  );
  writeStore(store);
  return { count: before - store.entries.length };
}
