"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dates", label: "Dates" },
  { href: "/activities", label: "Activities" },
  { href: "/places", label: "Places" },
  { href: "/stay", label: "Stay" },
  { href: "/food", label: "Food" },
  { href: "/flights", label: "Flights" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        Dev&apos;s Bach
      </Link>
      <nav className="nav" aria-label="Trip">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
