"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type Slide = {
  id: string;
  eyebrow: string | null;
  title: string | null;
  subtitle: string | null;
  image_url: string | null;
  link_url: string | null;
  cta_label: string | null;
};

const FALLBACK: Slide[] = [
  {
    id: "brand",
    eyebrow: "RYZORA · Smart Choice",
    title: "Make every choice a better one.",
    subtitle:
      "Smart everyday products, honest prices and reliable delivery across Bangladesh. Cash on Delivery available.",
    image_url: null,
    link_url: "/products",
    cta_label: "Shop all products",
  },
];

export function HeroSlider({ slides }: { slides: Slide[] }) {
  const list = slides.length > 0 ? slides : FALLBACK;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (list.length < 2 || paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % list.length), 6000);
    return () => clearInterval(t);
  }, [list.length, paused]);

  const go = (dir: number) => setIndex((i) => (i + dir + list.length) % list.length);
  const slide = list[index];

  return (
    <section
      aria-label="Featured offers"
      className="relative overflow-hidden border-b border-line bg-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="wrap grid min-h-[420px] items-center gap-8 py-10 md:min-h-[500px] md:grid-cols-2 md:py-14">
        <div key={slide.id} className="animate-fade-up">
          <p className="eyebrow">{slide.eyebrow || "RYZORA"}</p>
          <h1 className="mt-4 max-w-xl text-[2rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
            {slide.title || "Make every choice a better one."}
          </h1>
          {slide.subtitle ? (
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-soft sm:text-base">{slide.subtitle}</p>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={slide.link_url || "/products"} className="btn btn-dark h-12 px-6">
              {slide.cta_label || "Shop now"}
            </Link>
            <Link href="/track" className="btn btn-outline h-12 px-6">
              Track your order
            </Link>
          </div>
          <p className="mt-6 text-xs text-muted">Free delivery on orders ৳1,000+ · Cash on Delivery</p>
        </div>

        <div className="relative h-64 overflow-hidden rounded-3xl bg-mist sm:h-80 md:h-[380px]">
          {slide.image_url ? (
            <Image
              key={slide.image_url}
              src={slide.image_url}
              alt={slide.title || "RYZORA offer"}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
              <Image src="/brand/ryzora-logo.svg" alt="RYZORA" width={240} height={60} className="h-auto w-[60%] max-w-[260px]" />
              <p className="text-sm text-muted">Smart Choice · Better Life</p>
              <div className="grid w-full max-w-xs grid-cols-3 gap-2 text-[11px] text-ink-soft">
                <span className="rounded-xl bg-white px-2 py-3 font-medium">Genuine products</span>
                <span className="rounded-xl bg-white px-2 py-3 font-medium">Fast delivery</span>
                <span className="rounded-xl bg-white px-2 py-3 font-medium">Easy returns</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {list.length > 1 ? (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 hover:border-ink md:inline-flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 hover:border-ink md:inline-flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
            {list.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-ink" : "w-2 bg-ink/25"}`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
