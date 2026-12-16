"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { PawLogo } from "@/components/Icons";

export default function LoginPage() {
  const router = useRouter();
  const { user, hydrated, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated || !user) return;
    if (user.role === "ADMIN") {
      router.replace("/admin/products");
    } else {
      router.replace("/");
    }
  }, [hydrated, user, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = login(email, password);
    if (!result.ok) {
      setError(result.message ?? "Đăng nhập thất bại.");
      return;
    }
    if (result.role === "ADMIN") {
      router.replace("/admin/products");
    } else {
      router.replace("/");
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-amber-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-orange-100 bg-white p-8 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <PawLogo size={52} />
          <h1 className="mt-4 text-2xl font-extrabold text-gray-900">
            Đăng nhập Paw<span className="text-orange-500">Joy</span>
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Hệ thống tự động nhận diện vai trò tài khoản và điều hướng đến đúng
            giao diện
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-700">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email tài khoản..."
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none transition focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-gray-700">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu..."
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none transition focus:border-orange-500"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
          >
            Đăng nhập
          </button>
        </form>

        {/* Tài khoản mẫu để test phân quyền User vs Admin */}
        <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/60 p-4">
          <p className="text-xs font-bold text-orange-800">
            Tài khoản demo (bấm để điền nhanh):
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo("user@pawjoy.vn", "123456")}
              className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-left transition hover:border-orange-400"
            >
              <p className="text-xs font-bold text-gray-900">Khách hàng (User)</p>
              <p className="mt-0.5 text-[11px] text-gray-500">user@pawjoy.vn</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@pawjoy.vn", "admin123")}
              className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-left transition hover:border-orange-400"
            >
              <p className="text-xs font-bold text-gray-900">Quản trị (Admin)</p>
              <p className="mt-0.5 text-[11px] text-gray-500">admin@pawjoy.vn</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
