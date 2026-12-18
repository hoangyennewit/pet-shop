"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ChevronRightIcon, UserAvatarCircle } from "@/components/Icons";
import { DEFAULT_USER_PROFILE, type UserProfile } from "@/data/mockData";

type SidebarTab = "profile" | "orders" | "addresses";
type ProfileMode = "view" | "edit" | "password";

export default function ProfilePage() {
  const router = useRouter();
  const { user, hydrated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<SidebarTab>("profile");
  const [profileMode, setProfileMode] = useState<ProfileMode>("view");
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [draft, setDraft] = useState<UserProfile>(DEFAULT_USER_PROFILE);

  useEffect(() => {
    if (hydrated && user?.role === "ADMIN") {
      router.replace("/admin/products");
    }
  }, [hydrated, user, router]);

  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile(draft);
    setProfileMode("view");
    setNotice({ type: "ok", text: "Cập nhật thông tin cá nhân thành công!" });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwords.current || !passwords.next) {
      setNotice({ type: "err", text: "Vui lòng nhập đầy đủ mật khẩu." });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setNotice({ type: "err", text: "Xác nhận mật khẩu mới không khớp." });
      return;
    }
    setPasswords({ current: "", next: "", confirm: "" });
    setProfileMode("view");
    setNotice({ type: "ok", text: "Đổi mật khẩu thành công!" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Sidebar (khớp thiết kế Figma PawJoy) */}
          <aside className="space-y-3 lg:col-span-4 xl:col-span-3">
            {/* Orange User Card */}
            <div className="flex flex-col items-center rounded-2xl bg-gradient-to-b from-[#FFA300] to-[#FF8C00] px-6 py-7 text-center text-white shadow-sm">
              <UserAvatarCircle size={76} />
              <h2 className="mt-3 text-lg font-bold">{profile.fullName}</h2>
              <p className="mt-0.5 text-sm text-orange-50">{profile.phone}</p>
            </div>

            {/* Sidebar Nav Items */}
            <nav className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("profile");
                  setProfileMode("view");
                  setNotice(null);
                }}
                className={`flex w-full items-center justify-between px-4 py-3.5 text-sm font-bold transition ${
                  activeTab === "profile"
                    ? "bg-gray-200/80 text-gray-900"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span>👤</span> Thông tin cá nhân
                </span>
                <ChevronRightIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("orders");
                  setNotice(null);
                }}
                className={`flex w-full items-center justify-between border-t border-gray-100 px-4 py-3.5 text-sm font-bold transition ${
                  activeTab === "orders"
                    ? "bg-gray-200/80 text-gray-900"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span>📋</span> Đơn hàng của tôi
                </span>
                <ChevronRightIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("addresses");
                  setNotice(null);
                }}
                className={`flex w-full items-center justify-between border-t border-gray-100 px-4 py-3.5 text-sm font-bold transition ${
                  activeTab === "addresses"
                    ? "bg-gray-200/80 text-gray-900"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span>📍</span> Quản lý địa chỉ
                </span>
                <ChevronRightIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
                className="flex w-full items-center justify-between border-t border-gray-100 px-4 py-3.5 text-sm font-bold text-gray-700 transition hover:bg-red-50 hover:text-red-600"
              >
                <span className="flex items-center gap-3">
                  <span>↪</span> Đăng xuất
                </span>
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </nav>
          </aside>

          {/* Right Content Area */}
          <section className="lg:col-span-8 xl:col-span-9">
            {notice && (
              <div
                className={`mb-5 rounded-xl px-4 py-3 text-sm font-medium ${
                  notice.type === "ok"
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {notice.text}
              </div>
            )}

            {activeTab === "profile" && (
              <div className="rounded-2xl bg-white p-2 sm:p-4">
                <div className="border-b border-gray-200 pb-4">
                  <h1 className="text-xl font-bold text-gray-900">
                    Thông tin cá nhân
                  </h1>
                </div>

                {/* Mode 1: Xem thông tin cá nhân */}
                {profileMode === "view" && (
                  <div className="mx-auto mt-8 flex max-w-md flex-col items-center">
                    <UserAvatarCircle size={84} />

                    <dl className="mt-8 w-full divide-y divide-gray-200 text-sm">
                      <div className="flex items-center justify-between py-3.5">
                        <dt className="text-gray-400">Họ và tên</dt>
                        <dd className="font-semibold text-gray-900">
                          {profile.fullName}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-3.5">
                        <dt className="text-gray-400">Số điện thoại</dt>
                        <dd className="font-semibold text-gray-900">
                          {profile.phone}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-3.5">
                        <dt className="text-gray-400">Email</dt>
                        <dd className="font-semibold text-gray-900">
                          {profile.email}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-3.5">
                        <dt className="text-gray-400">Giới tính</dt>
                        <dd className="font-semibold text-gray-900">
                          {profile.gender}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-3.5">
                        <dt className="text-gray-400">Ngày sinh</dt>
                        <dd className="font-semibold text-gray-900">
                          {profile.dateOfBirth}
                        </dd>
                      </div>
                    </dl>

                    <button
                      type="button"
                      onClick={() => {
                        setDraft(profile);
                        setProfileMode("edit");
                        setNotice(null);
                      }}
                      className="mt-8 rounded-full bg-[#FFD89B] px-7 py-2.5 text-sm font-bold text-orange-600 transition hover:bg-[#FFCB77]"
                    >
                      Chỉnh sửa thông tin
                    </button>
                  </div>
                )}

                {/* Mode 2: Chỉnh sửa thông tin cá nhân */}
                {profileMode === "edit" && (
                  <form
                    onSubmit={handleSaveProfile}
                    className="mx-auto mt-8 flex max-w-md flex-col items-center space-y-4"
                  >
                    <UserAvatarCircle size={84} />

                    <div className="w-full space-y-4 pt-2">
                      <div className="rounded-xl border border-gray-300 px-3.5 py-2 focus-within:border-orange-500">
                        <label className="block text-[11px] text-gray-400">
                          Họ và tên
                        </label>
                        <input
                          type="text"
                          value={draft.fullName}
                          onChange={(e) =>
                            setDraft({ ...draft, fullName: e.target.value })
                          }
                          className="w-full bg-transparent text-sm font-medium text-gray-900 outline-none"
                        />
                      </div>

                      <div className="rounded-xl border border-gray-300 px-3.5 py-2 focus-within:border-orange-500">
                        <label className="block text-[11px] text-gray-400">
                          Số điện thoại
                        </label>
                        <input
                          type="tel"
                          value={draft.phone}
                          onChange={(e) =>
                            setDraft({ ...draft, phone: e.target.value })
                          }
                          className="w-full bg-transparent text-sm font-medium text-gray-900 outline-none"
                        />
                      </div>

                      <div className="rounded-xl border border-gray-300 px-3.5 py-2 focus-within:border-orange-500">
                        <label className="block text-[11px] text-gray-400">
                          Email
                        </label>
                        <input
                          type="email"
                          value={draft.email}
                          onChange={(e) =>
                            setDraft({ ...draft, email: e.target.value })
                          }
                          className="w-full bg-transparent text-sm font-medium text-gray-900 outline-none"
                        />
                      </div>

                      <div className="px-1">
                        <span className="block text-xs text-gray-400">
                          Giới tính
                        </span>
                        <div className="mt-2 flex items-center gap-8 text-sm">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="radio"
                              name="gender"
                              checked={draft.gender === "Nam"}
                              onChange={() =>
                                setDraft({ ...draft, gender: "Nam" })
                              }
                              className="h-4 w-4 accent-blue-600"
                            />
                            <span>Nam</span>
                          </label>
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="radio"
                              name="gender"
                              checked={draft.gender === "Nữ"}
                              onChange={() =>
                                setDraft({ ...draft, gender: "Nữ" })
                              }
                              className="h-4 w-4 accent-blue-600"
                            />
                            <span>Nữ</span>
                          </label>
                        </div>
                      </div>

                      <div className="rounded-xl border border-gray-300 px-3.5 py-2 focus-within:border-orange-500">
                        <label className="block text-[11px] text-gray-400">
                          Ngày sinh
                        </label>
                        <input
                          type="text"
                          value={draft.dateOfBirth}
                          onChange={(e) =>
                            setDraft({ ...draft, dateOfBirth: e.target.value })
                          }
                          placeholder="DD/MM/YYYY"
                          className="w-full bg-transparent text-sm font-medium text-gray-900 outline-none"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMode("password");
                            setNotice(null);
                          }}
                          className="text-xs font-semibold text-orange-500 hover:underline"
                        >
                          Đổi mật khẩu
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setProfileMode("view")}
                        className="rounded-full border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="min-w-[160px] rounded-full bg-orange-500 px-8 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
                      >
                        Cập nhật
                      </button>
                    </div>
                  </form>
                )}

                {/* Mode 3: Đổi mật khẩu */}
                {profileMode === "password" && (
                  <form
                    onSubmit={handleChangePassword}
                    className="mx-auto mt-8 flex max-w-md flex-col items-center space-y-4"
                  >
                    <UserAvatarCircle size={84} />

                    <div className="w-full space-y-4 pt-2">
                      <div className="rounded-xl border border-gray-300 px-3.5 py-2 focus-within:border-orange-500">
                        <label className="block text-[11px] text-gray-400">
                          Mật khẩu hiện tại
                        </label>
                        <input
                          type="password"
                          value={passwords.current}
                          onChange={(e) =>
                            setPasswords({
                              ...passwords,
                              current: e.target.value,
                            })
                          }
                          placeholder="••••••••"
                          className="w-full bg-transparent text-sm font-medium text-gray-900 outline-none"
                        />
                      </div>

                      <div className="rounded-xl border border-gray-300 px-3.5 py-2 focus-within:border-orange-500">
                        <label className="block text-[11px] text-gray-400">
                          Mật khẩu mới
                        </label>
                        <input
                          type="password"
                          value={passwords.next}
                          onChange={(e) =>
                            setPasswords({ ...passwords, next: e.target.value })
                          }
                          placeholder="Nhập mật khẩu mới"
                          className="w-full bg-transparent text-sm font-medium text-gray-900 outline-none"
                        />
                      </div>

                      <div className="rounded-xl border border-gray-300 px-3.5 py-2 focus-within:border-orange-500">
                        <label className="block text-[11px] text-gray-400">
                          Xác nhận mật khẩu mới
                        </label>
                        <input
                          type="password"
                          value={passwords.confirm}
                          onChange={(e) =>
                            setPasswords({
                              ...passwords,
                              confirm: e.target.value,
                            })
                          }
                          placeholder="Nhập lại mật khẩu mới"
                          className="w-full bg-transparent text-sm font-medium text-gray-900 outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setProfileMode("edit")}
                        className="rounded-full border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                      >
                        Quay lại
                      </button>
                      <button
                        type="submit"
                        className="min-w-[160px] rounded-full bg-orange-500 px-8 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
                      >
                        Cập nhật
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {activeTab === "orders" && (
              <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-8 text-center">
                <h2 className="text-lg font-bold text-gray-800">
                  Đơn hàng của tôi (Task 6)
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  Mục này được đặt sẵn để thành viên phụ trách Task 6 (Quản lý
                  đơn hàng, theo dõi trạng thái & bản đồ) tích hợp.
                </p>
              </div>
            )}

            {activeTab === "addresses" && (
              <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-8 text-center">
                <h2 className="text-lg font-bold text-gray-800">
                  Quản lý địa chỉ nhận hàng
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  Sẵn sàng kết nối với bảng <code>user_addresses</code> trên
                  backend.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
