"use client";

import { useState } from "react";

export default function Upright() {
  const [skipped, setSkipped] = useState(false);
  if (skipped) return null;

  return (
    <div className="upright">
      <svg viewBox="0 0 20 14" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#0c0b0a" d="M9 0h2v3h-2zM2 3h16v1h1v8h-1v1h-16v-1h-1v-8h1zM0 6h1v4h-1zM19 6h1v4h-1z" />
        <path fill="#f4f4f2" d="M4 5h12v6h-12z" />
        <path fill="#0c0b0a" d="M6 6h2v4h-2zM12 6h2v4h-2z" />
      </svg>
      <div>
        <p>Turn your phone upright.</p>
        <p>I need the room to move.</p>
        <button type="button" onClick={() => setSkipped(true)}>
          Stay sideways
        </button>
      </div>
    </div>
  );
}
