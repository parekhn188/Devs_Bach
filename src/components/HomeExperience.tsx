"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CameraLanding } from "@/components/CameraLanding";

const STORAGE_KEY = "devs-bach-entered";
const FROM_CAMERA_KEY = "devs-bach-from-camera";

export function HomeExperience({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (window.sessionStorage.getItem(STORAGE_KEY) === "1") setEntered(true);
  }, []);

  const enter = useCallback(() => {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
    window.sessionStorage.setItem(FROM_CAMERA_KEY, "1");
    setEntered(true);
  }, []);

  if (!entered) {
    return <CameraLanding onEnter={enter} />;
  }

  return <div className="home-entered">{children}</div>;
}
