"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const BANNERS = [
  { image: "/banners/banner-churu.png", title: "Khuyến mãi Súp thưởng Ciao Churu: hộp 100 thanh tặng thêm 20 thanh" },
  { image: "/banners/banner-purina.png", title: "Dinh dưỡng chuẩn chuyên gia Purina: giảm đến 25%" },
  { image: "/banners/banner-catidea.png", title: "Cát vệ sinh và phụ kiện Catidea: sạch thơm cả tuần" },
];

export function BannerCarousel() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setCurrent((i) => (i + 1) % BANNERS.length), 4000);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section
      aria-label="Banner khuyến mãi PawJoy"
      className="relative overflow-hidden rounded-2xl shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex transition-transform duration-700" style={{ transform: `translateX(-${current * 100}%)` }}>
        {BANNERS.map((b, i) => (
          <a key={b.image} href="#featured" className="relative block aspect-[16/5.4] min-w-full bg-brand-tint">
            <Image src={b.image} alt={b.title} fill loading={i === 0 ? "eager" : "lazy"} sizes="(max-width: 1152px) 100vw, 1152px" className="object-cover" />
          </a>
        ))}
      </div>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 rounded-full bg-black/25 px-3 py-1.5">
        {BANNERS.map((b, i) => (
          <button
            key={b.image}
            type="button"
            aria-label={`Chuyển đến banner ${i + 1}`}
            onClick={() => setCurrent(i)}
            className={`h-2 rounded-full transition-all ${current === i ? "w-6 bg-white" : "w-2 bg-white/60"}`}
          />
        ))}
      </div>
    </section>
  );
}
