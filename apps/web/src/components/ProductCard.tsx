"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useCart } from "@/context/CartContext";
import { formatVnd, type Product } from "@/data/mockData";
import { CartIcon } from "@/components/Icons";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md">
      <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-xl bg-gray-50/70">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, 260px"
          className="object-contain p-3 transition duration-300 group-hover:scale-105"
        />
        {product.isNew && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-orange-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
            Mới
          </span>
        )}
      </div>

      <h3 className="line-clamp-2 min-h-[40px] text-sm font-semibold leading-snug text-gray-800">
        {product.name}
      </h3>

      <div className="mt-2 flex items-baseline justify-center gap-2">
        <span className="text-base font-extrabold text-[#E53935]">
          {formatVnd(product.price)}
        </span>
        {product.originalPrice && (
          <span className="text-xs text-gray-400 line-through">
            {formatVnd(product.originalPrice)}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className={`mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition ${
          added
            ? "bg-emerald-500 hover:bg-emerald-600"
            : "bg-[#FF9F5A] hover:bg-orange-500"
        }`}
      >
        <CartIcon className="h-4 w-4" />
        <span>{added ? "Đã thêm vào giỏ!" : "Thêm vào giỏ"}</span>
      </button>
    </div>
  );
}
