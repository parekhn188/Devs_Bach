"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const HERO_PRINTS = [
  { src: "/images/kilauea-iki.jpg", alt: "Kīlauea Iki crater floor" },
  { src: "/images/mauna-kea.jpg", alt: "Maunakea above the clouds" },
  { src: "/images/waipio.jpg", alt: "Waipiʻo Valley lookout" },
];

export function Hero() {
  const reduce = useReducedMotion();
  const [fromCamera] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem("devs-bach-from-camera") === "1";
  });
  const [ready, setReady] = useState(fromCamera);

  useEffect(() => {
    window.sessionStorage.removeItem("devs-bach-from-camera");
    if (reduce || fromCamera) {
      setReady(true);
      return;
    }
    const timer = window.setTimeout(() => setReady(true), 80);
    return () => window.clearTimeout(timer);
  }, [reduce, fromCamera]);

  return (
    <section className="hero">
      <motion.div
        className="hero-photo-wrap"
        initial={reduce || fromCamera ? false : { scale: 1.12 }}
        animate={{ scale: 1 }}
        transition={{ duration: 8.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <Image
          className="hero-photo"
          src="/images/pololu.jpg"
          alt="Pololū Valley lookout on Hawaiʻi Island"
          fill
          priority
          sizes="100vw"
        />
      </motion.div>
      <div className="hero-scrim" />
      <div className="hero-copy">
        <motion.p
          className="hero-kicker"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          Hawaiʻi Island · March to June 2027
        </motion.p>
        <motion.h1
          initial={reduce ? false : { opacity: 0, y: 36 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 36 }}
          transition={{ duration: 0.95, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          Dev&apos;s Bach
        </motion.h1>
        <motion.p
          className="lede"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          A photography and hiking weekend for five friends. Dates are still open.
          Mark the calendar, then follow the island loop.
        </motion.p>
        <motion.div
          className="hero-actions"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.7, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link className="primary-btn" href="/dates">
            Mark your dates
          </Link>
          <a className="ghost-btn" href="#loop">
            See the island loop
          </a>
        </motion.div>
      </div>
      <div className="hero-prints">
        {HERO_PRINTS.map((print, index) => (
          <motion.figure
            key={print.src}
            className="hero-print"
            initial={reduce ? false : { opacity: 0, y: 80, rotate: index % 2 ? 8 : -7 }}
            animate={ready ? { opacity: 1, y: 0, rotate: index % 2 ? 3 : -4 } : undefined}
            transition={{ duration: 0.8, delay: 0.18 + index * 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            <Image src={print.src} alt={print.alt} fill sizes="180px" />
          </motion.figure>
        ))}
      </div>
      <motion.a
        className="hero-scroll"
        href="#loop"
        initial={reduce ? false : { opacity: 0 }}
        animate={ready ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.8, delay: 0.7 }}
      >
        Scroll for the map
      </motion.a>
    </section>
  );
}
