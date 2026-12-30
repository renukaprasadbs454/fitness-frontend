"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Site-wide motion. Markup opts in with attributes:
 *   data-impulse   a heading whose letters widen as a nerve impulse passes
 *   data-rise      a block that lifts into place
 *   data-fill      a paragraph whose words light up with the scroll
 *   data-magnet    a control that leans toward the pointer
 * The page is complete without any of it, so nothing here runs for people who
 * ask their device for less motion.
 */
export function Motion() {
  const path = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.12, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    const context = gsap.context(() => {});

    document.fonts.ready.then(() => {
      if (cancelled) return;
      context.add(() => {
        gsap.utils.toArray<HTMLElement>("[data-impulse]").forEach((heading) => {
          const split = SplitText.create(heading, { type: "lines,words,chars", linesClass: "split-line" });
          gsap
            .timeline({ scrollTrigger: { trigger: heading, start: "top 86%", once: true }, onComplete: () => split.revert() })
            .from(split.chars, {
              fontVariationSettings: "'wdth' 62, 'wght' 300",
              opacity: 0,
              color: "#3fd15a",
              duration: 0.75,
              ease: "power3.out",
              stagger: { amount: 0.55 }
            });
        });

        gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((block) => {
          const targets = block.dataset.rise === "children" ? Array.from(block.children) : block;
          gsap.from(targets, {
            y: 48,
            opacity: 0,
            duration: 0.9,
            ease: "power3.out",
            stagger: 0.09,
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: block, start: "top 88%", once: true }
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-fill]").forEach((text) => {
          const split = SplitText.create(text, { type: "words" });
          gsap.from(split.words, {
            opacity: 0.16,
            stagger: 0.1,
            ease: "none",
            scrollTrigger: { trigger: text.closest("[data-fill-scope]") ?? text, start: "top 45%", end: "bottom 95%", scrub: 0.4 }
          });
        });
      });

      if (window.matchMedia("(pointer: fine)").matches) {
        document.querySelectorAll<HTMLElement>("[data-magnet]").forEach((control) => {
          const x = gsap.quickTo(control, "x", { duration: 0.5, ease: "power3" });
          const y = gsap.quickTo(control, "y", { duration: 0.5, ease: "power3" });
          const move = (event: PointerEvent) => {
            const box = control.getBoundingClientRect();
            x((event.clientX - box.left - box.width / 2) * 0.22);
            y((event.clientY - box.top - box.height / 2) * 0.32);
          };
          const leave = () => {
            x(0);
            y(0);
          };
          control.addEventListener("pointermove", move);
          control.addEventListener("pointerleave", leave);
          cleanups.push(() => {
            control.removeEventListener("pointermove", move);
            control.removeEventListener("pointerleave", leave);
            gsap.set(control, { clearProps: "transform" });
          });
        });
      }
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      cleanups.forEach((clean) => clean());
      context.revert();
    };
  }, [path]);

  return null;
}
