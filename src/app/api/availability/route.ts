import { NextRequest, NextResponse } from "next/server";
import {
  listMonth,
  removeDates,
  saveDates,
  type AvailabilityStatus,
} from "@/lib/availability-store";

const FIRST = "2027-03-01";
const LAST = "2027-06-30";
const STATUSES = new Set(["available", "maybe", "unavailable"]);

function allowedDate(date: string) {
  return date >= FIRST && date <= LAST;
}

export async function GET(request: NextRequest) {
  const month = request.nextUrl.searchParams.get("month") ?? "";
  if (!/^2027-0[3-6]$/.test(month)) {
    return NextResponse.json({ error: "Month must be March–June 2027." }, { status: 400 });
  }
  return NextResponse.json(listMonth(month, request.headers.get("x-edit-key")));
}

export async function PUT(request: NextRequest) {
  const editKey = request.headers.get("x-edit-key");
  if (!editKey) {
    return NextResponse.json({ error: "Missing edit key." }, { status: 400 });
  }
  const body = (await request.json()) as {
    dates?: string[];
    name?: string;
    status?: string;
    allDay?: boolean;
    start?: string;
    end?: string;
  };
  const dates = (body.dates ?? []).filter(allowedDate);
  const name = (body.name ?? "").trim();
  const status = body.status ?? "";
  const allDay = Boolean(body.allDay);
  const start = body.start ?? "";
  const end = body.end ?? "";
  if (!name) return NextResponse.json({ error: "Enter your name." }, { status: 400 });
  if (!STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  if (!dates.length) {
    return NextResponse.json({ error: "No valid dates." }, { status: 400 });
  }
  if (!allDay && (!start || !end || start >= end)) {
    return NextResponse.json(
      { error: "Choose an end time after the start time." },
      { status: 400 },
    );
  }
  const result = saveDates({
    dates,
    name,
    status: status as AvailabilityStatus,
    allDay,
    start,
    end,
    editKey,
  });
  return NextResponse.json(result);
}

export async function DELETE(request: NextRequest) {
  const editKey = request.headers.get("x-edit-key");
  if (!editKey) {
    return NextResponse.json({ error: "Missing edit key." }, { status: 400 });
  }
  const dates = (request.nextUrl.searchParams.get("dates") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(allowedDate);
  return NextResponse.json(removeDates(dates, editKey));
}
