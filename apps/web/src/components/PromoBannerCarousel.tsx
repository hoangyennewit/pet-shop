"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BANNERS } from "@/data/mockData";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";

export function PromoBannerCarousel() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % BANNERS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [paused]);

  const goPrev = () =>
    setCurrent((prev) => (prev - 1 + BANNERS.length) % BANNERS.length);
  const goNext = () => setCurrent((prev) => (prev + 1) % BANNERS.length);

  return (
    <section
      className="relative overflow-hidden rounded-2xl shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Banner khuyến mãi PawJoy"
    >
      <div
        className="flex transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {BANNERS.map((banner, idx) => (
          <div
            key={banner.id}
            className="relative aspect-[16/5.4] min-w-full bg-orange-50"
          >
            <Image
              src={banner.image}
              alt={banner.title}
              fill
              priority={idx === 0}
              sizes="(max-width: 1152px) 100vw, 1152px"
              className="object-cover"
            />
            <Link
              href={banner.ctaHref}
              className="absolute bottom-3 right-3 rounded-lg bg-amber-300 px-3.5 py-1.5 text-xs font-bold text-orange-950 shadow transition hover:bg-amber-400 sm:bottom-5 sm:right-6 sm:px-5 sm:py-2 sm:text-sm"
            >
              {banner.ctaText}
            </Link>
          </div>
        ))}
      </div>

      {/* Prev / Next arrows */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Banner trước"
        className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-gray-800 shadow transition hover:bg-white"
      >
        <ChevronLeftIcon className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={goNext}
        aria-label="Banner tiếp theo"
        className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-gray-800 shadow transition hover:bg-white"
      >
        <ChevronRightIcon className="h-5 w-5" />
      </button>

      {/* Pagination dots */}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 backdrop-blur-xs">
        {BANNERS.map((banner, idx) => (
          <button
            key={banner.id}
            type="button"
            onClick={() => setCurrent(idx)}
            aria-label={`Chuyển đến banner ${idx + 1}`}
            className={`h-2 rounded-full transition-all ${
              current === idx
                ? "w-6 bg-white"
                : "w-2 bg-white/55 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
