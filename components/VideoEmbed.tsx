"use client";

import { useState } from "react";

/** Shows the YouTube thumbnail first and loads the player only on click, so pages stay fast on slow internet. */
export default function VideoEmbed({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="video">
      {play ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button
          className="video-cover"
          onClick={() => setPlay(true)}
          aria-label={`Play video: ${title}`}
          style={{ backgroundImage: `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)` }}
        >
          <span className="video-play" aria-hidden="true">▶</span>
        </button>
      )}
    </div>
  );
}
