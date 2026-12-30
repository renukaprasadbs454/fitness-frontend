"use client";

import { useEffect, useRef } from "react";

/** Each letter widens and thickens as the impulse, or the pointer, passes it. */
export function HeroTitle({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const heading = ref.current!;
    const letters = Array.from(heading.querySelectorAll<HTMLElement>("i"));
    const now = letters.map(() => 0);
    let centres: [number, number][] = [];
    let size = 100;
    const pointer = [-9999, -9999];
    let frame = 0;
    let visible = true;
    const began = performance.now();

    const measure = () => {
      size = parseFloat(getComputedStyle(heading).fontSize);
      const top = heading.getBoundingClientRect();
      centres = letters.map((letter) => {
        const box = letter.getBoundingClientRect();
        return [box.left - top.left + box.width / 2, box.top - top.top + box.height / 2];
      });
    };
    const loop = (time: number) => {
      const box = heading.getBoundingClientRect();
      const wave = (((time - began) / 1000) % 6.8) * 26 - 6;
      letters.forEach((letter, i) => {
        const [x, y] = centres[i];
        const distance = Math.hypot(pointer[0] - box.left - x, (pointer[1] - box.top - y) * 1.3) / size;
        const near = Math.max(0, 1 - distance / 1.7);
        const passing = Math.exp(-((i - wave) ** 2) / 5);
        const want = Math.max(near * near, passing);
        const next = now[i] + (want - now[i]) * 0.16;
        if (Math.abs(next - now[i]) < 0.002) return;
        now[i] = next;
        letter.style.fontVariationSettings = `"wdth" ${(100 + next * 25).toFixed(1)}, "wght" ${(680 + next * 220).toFixed(0)}`;
        letter.style.color = next > 0.02 ? `color-mix(in srgb, #66ee68 ${Math.round(next * 100)}%, #fff)` : "";
      });
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer[0] = event.clientX;
      pointer[1] = event.clientY;
    };
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(loop);
    });
    document.fonts.ready.then(() => {
      measure();
      watcher.observe(heading);
    });
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <h1 ref={ref} className="hero-title" aria-label={lines.join(" ")}>
      {lines.map((line) => (
        <span key={line} aria-hidden="true">
          {Array.from(line).map((letter, i) => (letter === " " ? " " : <i key={i}>{letter}</i>))}
        </span>
      ))}
    </h1>
  );
}
