"use client";

import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const PRINTS = [
  { src: "/images/kilauea-iki.jpg", alt: "Kīlauea Iki crater" },
  { src: "/images/mauna-kea.jpg", alt: "Maunakea observatories" },
  { src: "/images/akaka.jpg", alt: "ʻAkaka Falls" },
  { src: "/images/waipio.jpg", alt: "Waipiʻo Valley from the lookout" },
  { src: "/images/punaluu.jpg", alt: "Punaluʻu black sand beach" },
  { src: "/images/pololu.jpg", alt: "Pololū Valley lookout" },
];

const FLASH_MS = 240;
const SLIDE_MS = 760;
const EXPAND_MS = 980;
const LAST = PRINTS.length - 1;

export function CameraLanding({ onEnter }: { onEnter: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"live" | "shot" | "carousel" | "expand">("live");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    document.body.dataset.landing = "camera";
    return () => {
      delete document.body.dataset.landing;
    };
  }, []);

  useEffect(() => {
    if (phase === "shot") {
      const timer = window.setTimeout(() => {
        setIndex(0);
        setPhase("carousel");
      }, FLASH_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "carousel") {
      const timer = window.setTimeout(() => {
        if (index < LAST) setIndex((current) => current + 1);
        else setPhase("expand");
      }, SLIDE_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "expand") {
      const timer = window.setTimeout(() => onEnter(), EXPAND_MS);
      return () => window.clearTimeout(timer);
    }
  }, [phase, index, onEnter]);

  function shoot() {
    if (phase !== "live") return;
    if (reduce) {
      onEnter();
      return;
    }
    setPhase("shot");
  }

  const current = PRINTS[index];

  return (
    <div
      className={`camera-landing phase-${phase}`}
      data-landing="fujifilm"
      data-phase={phase}
      data-carousel-index={phase === "live" || phase === "shot" ? "" : String(index)}
      data-carousel-src={phase === "live" || phase === "shot" ? "" : current.src}
    >
      <div className="camera-room">
        <div className="fuji-camera" aria-hidden={phase !== "live"}>
          <div className="fuji-top">
            <div className="fuji-dial fuji-dial-iso" />
            <div className="fuji-hotshoe" />
            <p className="fuji-brand">FUJIFILM</p>
            <div className="fuji-dial fuji-dial-shutter" />
            <button
              className="fuji-shutter"
              type="button"
              onClick={shoot}
              aria-label="Press the shutter to enter"
            >
              <span />
            </button>
          </div>
          <div className="fuji-body">
            <div className="fuji-grip" />
            <div className="fuji-lens" aria-hidden="true">
              <span />
            </div>
            <div className="fuji-screen">
              <Image
                src="/images/pololu.jpg"
                alt="Live preview of the Pololū coast on Hawaiʻi Island"
                fill
                priority
                sizes="(max-width: 800px) 90vw, 640px"
              />
              <div className="fuji-hud">
                <span>AF-S</span>
                <span>1/250</span>
                <span>f/5.6</span>
                <span>ISO 200</span>
              </div>
              <p className="fuji-preview-label">Hawaiʻi Island</p>
            </div>
            <div className="fuji-rear-dials">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
        <div className="camera-copy">
          <p>Dev&apos;s Bach</p>
          <h1>Look through the camera</h1>
          <p>The screen is the island. Press the shutter to bring the weekend in.</p>
          <button className="primary-btn" type="button" onClick={shoot}>
            Enter the weekend
          </button>
        </div>
      </div>
      <div className="camera-flash" />
      <div className="camera-carousel" aria-hidden="true">
        {PRINTS.map((print, printIndex) => {
          const showing = phase === "carousel" || phase === "expand";
          const state =
            phase === "expand" && printIndex === LAST
              ? "is-expand"
              : showing && printIndex === index
                ? "is-in"
                : showing && printIndex === index - 1
                  ? "is-out"
                  : "";
          return (
            <figure className={`carousel-print ${state}`} key={print.src}>
              <div className="carousel-print-photo">
                <Image src={print.src} alt="" fill sizes="100vw" priority={printIndex === LAST} />
              </div>
              <figcaption>{print.alt}</figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
