"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { app } from "@/lib/site";
import { Logo } from "./Logo";

const LINKS = [
  ["/services", "What you get"],
  ["/pricing", "Plans"],
  ["/about", "About"],
  ["/contact", "Contact"]
] as const;

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ solid: false, hidden: false });
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6 && y > 40) return;
      setState({ solid: y > 40, hidden: y > last && y > 500 });
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("locked", open);
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("locked");
    };
  }, [open]);

  return (
    <header className={`nav${state.solid ? " solid" : ""}${state.hidden && !open ? " hidden" : ""}${open ? " open" : ""}`}>
      <Link href="/" aria-label="FitNerve home" onClick={() => setOpen(false)}>
        <Logo className="nav-logo" />
      </Link>
      <button ref={toggle} className="nav-toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        <span className="sr">{open ? "Close menu" : "Open menu"}</span>
        <i />
        <i />
      </button>
      <nav id="menu" aria-label="Main">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
        <a className="nav-cta" href={app.url}>
          Open the app
        </a>
      </nav>
    </header>
  );
}
