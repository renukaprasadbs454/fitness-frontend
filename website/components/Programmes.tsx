"use client";

import Image from "next/image";
import { useState } from "react";
import { programmes } from "@/lib/content";

export function Programmes() {
  const [open, setOpen] = useState(2);
  return (
    <div className="programmes">
      {programmes.map((programme, i) => (
        <button key={programme.id} className={`programme${i === open ? " open" : ""}`} aria-expanded={i === open} onClick={() => setOpen(i)} onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(i)}>
          <Image src={`/img/${programme.id}.webp`} alt="" fill sizes="(max-width: 800px) 90vw, 50vw" style={{ objectPosition: programme.focus }} />
          <span className="programme-name">{programme.name}</span>
          <span className="programme-more">
            <span>{programme.text}</span>
            <span className="programme-meta">
              {programme.minutes} min, {programme.level.toLowerCase()}
            </span>
            <span className="programme-moves">{programme.moves.join(", ")}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
