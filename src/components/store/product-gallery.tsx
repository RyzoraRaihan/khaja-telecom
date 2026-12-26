"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const list = useMemo(() => images.filter(Boolean), [images]);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [lightbox, setLightbox] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);

  const current = list[Math.min(active, Math.max(0, list.length - 1))];

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") setActive((i) => (i + 1) % list.length);
      if (e.key === "ArrowLeft") setActive((i) => (i - 1 + list.length) % list.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, list.length]);

  if (list.length === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-2xl border border-line bg-mist text-6xl font-semibold text-line">
        {name.slice(0, 1).toUpperCase()}
      </div>
    );
  }

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {list.length > 1 ? (
        <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar sm:w-20 sm:flex-col sm:overflow-visible sm:pb-0">
          {list.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-white sm:h-20 sm:w-20 ${
                i === active ? "border-ink" : "border-line hover:border-ink/40"
              }`}
            >
              <Image src={src} alt={`${name} view ${i + 1}`} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}

      <div
        ref={frameRef}
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-mist"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => {
          setZoom(false);
          setOrigin({ x: 50, y: 50 });
        }}
        onMouseMove={(e) => {
          const rect = frameRef.current?.getBoundingClientRect();
          if (!rect) return;
          setOrigin({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
          });
        }}
        onClick={() => setLightbox(true)}
      >
        <Image
          src={current}
          alt={name}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
          className="object-cover transition-transform duration-200"
          style={{ transform: zoom ? "scale(1.9)" : "scale(1)", transformOrigin: `${origin.x}% ${origin.y}%` }}
        />
        <span className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-medium text-ink sm:inline-flex">
          <Expand className="h-3.5 w-3.5" /> Hover to zoom · Click to open
        </span>
        {list.length > 1 ? (
          <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between sm:hidden">
            <button
              type="button"
              aria-label="Previous image"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90"
              onClick={(e) => {
                e.stopPropagation();
                setActive((i) => (i - 1 + list.length) % list.length);
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90"
              onClick={(e) => {
                e.stopPropagation();
                setActive((i) => (i + 1) % list.length);
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>

      {lightbox ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-white/95 p-4" onClick={() => setLightbox(false)}>
          <div className="relative h-[80vh] w-full max-w-3xl">
            <Image src={current} alt={name} fill sizes="90vw" className="object-contain" />
          </div>
          <button
            type="button"
            className="absolute right-5 top-5 rounded-full border border-line bg-white px-4 py-2 text-sm"
            onClick={() => setLightbox(false)}
          >
            Close
          </button>
        </div>
      ) : null}
    </div>
  );
}
