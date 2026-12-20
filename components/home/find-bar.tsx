"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

// On a phone the home page is ten screens long and its one action, the finder, sits in the
// first. Once the finder has scrolled away, a bar at the foot of the screen leads back to it,
// and gives way to the page's own closing call to action when that comes into view.
export function FindBar({ label }: { label: string }) {
  const [past, setPast] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const finder = document.getElementById("find");
    const closing = document.getElementById("final-title");
    if (finder === null) return;
    const watchFinder = new IntersectionObserver(([entry]) => {
      // Gone off the top of the screen, not merely not yet reached.
      setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    const watchClosing = new IntersectionObserver(([entry]) => setAtEnd(entry.isIntersecting));
    watchFinder.observe(finder);
    if (closing !== null) watchClosing.observe(closing);
    return () => {
      watchFinder.disconnect();
      watchClosing.disconnect();
    };
  }, []);

  const shown = past && !atEnd;
  return (
    <div className="find-bar" data-shown={shown ? "true" : "false"} aria-hidden={shown ? undefined : true}>
      <a href="#find" className="btn-primary" tabIndex={shown ? undefined : -1}>
        <ArrowUp aria-hidden="true" size={16} strokeWidth={1.75} />
        {label}
      </a>
    </div>
  );
}
