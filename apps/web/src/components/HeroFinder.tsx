"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { SearchIcon } from "@/components/Icons";

export interface FinderFilters {
  petType: string;
  ageStage: string;
  usageNeed: string;
}

interface HeroFinderProps {
  onApplyFilters: (filters: FinderFilters) => void;
}

export function HeroFinder({ onApplyFilters }: HeroFinderProps) {
  const [petType, setPetType] = useState("ALL");
  const [ageStage, setAgeStage] = useState("ALL");
  const [usageNeed, setUsageNeed] = useState("ALL");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyFilters({ petType, ageStage, usageNeed });
    const el = document.getElementById("featured-products");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative pb-24 sm:pb-20">
      {/* Main Orange Hero Box */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#F97B22] via-[#FA8932] to-[#F97316] px-6 pb-28 pt-10 text-white shadow-md sm:px-12 sm:pb-32 sm:pt-12">
        <div className="grid items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[42px]">
              Mọi điều tốt nhất cho{" "}
              <span className="text-[#FFE047]">Boss yêu</span> của bạn
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-orange-50 sm:text-base">
              Chọn đúng thức ăn, đồ chơi và phụ kiện theo đúng loài, độ tuổi và
              nhu cầu sức khỏe chỉ trong vài giây.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#featured-products"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-orange-600 shadow-sm transition hover:bg-orange-50"
              >
                Khám phá cửa hàng <span aria-hidden="true">→</span>
              </a>
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 rounded-full bg-orange-600/80 px-5 py-2.5 text-sm font-bold text-white ring-1 ring-white/30 transition hover:bg-orange-600"
              >
                <span>🐾</span> Tạo Hồ sơ Boss
              </Link>
            </div>
          </div>

          <div className="flex justify-center md:col-span-5 md:justify-end">
            <div className="relative h-52 w-52 overflow-hidden rounded-full border-4 border-white/30 bg-white/15 shadow-lg sm:h-64 sm:w-64">
              <Image
                src="/illustrations/dog-cat.png"
                alt="Chó và mèo PawJoy"
                fill
                sizes="256px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Floating Quick Finder Card */}
      <form
        onSubmit={handleSubmit}
        className="relative z-10 mx-auto -mt-20 max-w-4xl rounded-2xl border border-gray-100 bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-gray-800">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-orange-100 text-xs text-orange-600">
            ☰
          </span>
          Tìm nhanh đồ dùng phù hợp cho Boss
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-500">
              1. Loại thú cưng
            </label>
            <select
              value={petType}
              onChange={(e) => setPetType(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-700 outline-none transition focus:border-orange-400 focus:bg-white"
            >
              <option value="ALL">Tất cả thú cưng</option>
              <option value="Chó">Chó</option>
              <option value="Mèo">Mèo</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-500">
              2. Độ tuổi
            </label>
            <select
              value={ageStage}
              onChange={(e) => setAgeStage(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-700 outline-none transition focus:border-orange-400 focus:bg-white"
            >
              <option value="ALL">Mọi độ tuổi</option>
              <option value="Nhỏ (< 1 tuổi)">Nhỏ (&lt; 1 tuổi)</option>
              <option value="Trưởng thành">Trưởng thành</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-500">
              3. Nhu cầu sử dụng
            </label>
            <select
              value={usageNeed}
              onChange={(e) => setUsageNeed(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm text-gray-700 outline-none transition focus:border-orange-400 focus:bg-white"
            >
              <option value="ALL">Tất cả nhu cầu</option>
              <option value="Dinh dưỡng">Dinh dưỡng</option>
              <option value="Vệ sinh">Vệ sinh</option>
              <option value="Đồ chơi">Đồ chơi</option>
              <option value="Phụ kiện">Phụ kiện</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
            >
              <SearchIcon className="h-4 w-4" />
              Tìm sản phẩm ngay
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
