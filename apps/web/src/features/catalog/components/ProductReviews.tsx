"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";

export interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  verified: boolean;
  date: string;
  createdAt: string;
  helpful: number;
  content: string;
  images: string[];
}

type RatingFilter = "all" | "5" | "4" | "3" | "2" | "1" | "with-images";
type SortOption = "featured" | "newest" | "highest" | "lowest";

const PAGE_SIZE = 5;
const MAX_UPLOAD_IMAGES = 4;

// Dữ liệu mẫu FE. Nếu muốn hiện ảnh mẫu sẵn, bỏ đường dẫn ảnh thật vào mảng images (vd: "/products/ten-anh.png").
const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: "rv-1",
    author: "san***9",
    rating: 5,
    verified: true,
    date: "28/07/2026",
    createdAt: "2026-07-28",
    helpful: 42,
    content:
      "Chất lượng ổn, bé nhà mình rất thích ăn. Shop chuẩn bị hàng nhanh, gói hàng kỹ, giá cả hợp lý, đánh giá 5 sao.",
    images: [],
  },
  {
    id: "rv-2",
    author: "san***9",
    rating: 5,
    verified: true,
    date: "28/07/2026",
    createdAt: "2026-07-28",
    helpful: 35,
    content:
      "Chất lượng tốt, dùng phù hợp cho nhiều độ tuổi, tiêu hóa ổn định. Shop gói hàng cẩn thận và tư vấn rất nhiệt tình.",
    images: [],
  },
  {
    id: "rv-3",
    author: "n*****1",
    rating: 5,
    verified: true,
    date: "23/07/2026",
    createdAt: "2026-07-23",
    helpful: 28,
    content: "Shop chuẩn bị hàng và giao hàng nhanh chóng. Cảm ơn shop nhiều.",
    images: [],
  },
  {
    id: "rv-4",
    author: "n*****9",
    rating: 5,
    verified: true,
    date: "16/07/2026",
    createdAt: "2026-07-16",
    helpful: 24,
    content:
      "Giao hàng về tỉnh nhanh. Hạn sử dụng còn xa, đóng gói chắc chắn, sẽ tiếp tục ủng hộ shop.",
    images: [],
  },
  {
    id: "rv-5",
    author: "d*****p",
    rating: 5,
    verified: true,
    date: "16/07/2026",
    createdAt: "2026-07-16",
    helpful: 19,
    content:
      "Mua nhiều lần của shop rồi, bé nhà mình ăn rất hợp, lần sau nhớ chụp thêm hình gửi shop.",
    images: [],
  },
  {
    id: "rv-6",
    author: "m****a",
    rating: 4,
    verified: true,
    date: "12/07/2026",
    createdAt: "2026-07-12",
    helpful: 15,
    content:
      "Sản phẩm đúng mô tả, chất lượng tốt. Giao hơi chậm hơn dự kiến 1 ngày nhưng vẫn rất hài lòng.",
    images: [],
  },
  {
    id: "rv-7",
    author: "t***8",
    rating: 5,
    verified: true,
    date: "09/07/2026",
    createdAt: "2026-07-09",
    helpful: 14,
    content:
      "Bao bì nguyên vẹn, không bị rách hay móp méo. Mở ra thơm dễ chịu, bé ăn sạch chén luôn.",
    images: [],
  },
  {
    id: "rv-8",
    author: "h****2",
    rating: 5,
    verified: true,
    date: "05/07/2026",
    createdAt: "2026-07-05",
    helpful: 11,
    content:
      "Giá tốt hơn mua ở cửa hàng gần nhà, lại có hỗ trợ freeship. Sẽ quay lại đặt tiếp tháng sau.",
    images: [],
  },
  {
    id: "rv-9",
    author: "k***n",
    rating: 5,
    verified: true,
    date: "02/07/2026",
    createdAt: "2026-07-02",
    helpful: 9,
    content: "Shop phản hồi tin nhắn nhanh, hướng dẫn cách chuyển đổi thức ăn kỹ.",
    images: [],
  },
  {
    id: "rv-10",
    author: "l****7",
    rating: 5,
    verified: true,
    date: "27/06/2026",
    createdAt: "2026-06-27",
    helpful: 8,
    content: "Đóng hộp xốp kỹ càng, nhận hàng còn mới nguyên. Rất đáng tiền.",
    images: [],
  },
  {
    id: "rv-11",
    author: "p****3",
    rating: 5,
    verified: true,
    date: "21/06/2026",
    createdAt: "2026-06-21",
    helpful: 6,
    content: "Sản phẩm chất lượng ổn định, bé nhà mình dùng từ nhỏ tới giờ.",
    images: [],
  },
  {
    id: "rv-12",
    author: "q***5",
    rating: 5,
    verified: true,
    date: "14/06/2026",
    createdAt: "2026-06-14",
    helpful: 5,
    content: "Mua đúng dịp khuyến mãi nên giá rất hời, giao hàng đúng hẹn.",
    images: [],
  },
];

function formatDateVN(d: Date): string {
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getFullYear()}`;
}

function maskReviewerName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "k*****h";
  if (trimmed.length <= 2) return `${trimmed[0]}***`;
  const stars = "*".repeat(Math.min(5, Math.max(3, trimmed.length - 2)));
  return `${trimmed[0]}${stars}${trimmed[trimmed.length - 1]}`;
}

function getPaginationItems(
  current: number,
  total: number,
): (number | "...")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const items: (number | "...")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push("...");
  for (let p = start; p <= end; p += 1) items.push(p);
  if (end < total - 1) items.push("...");
  items.push(total);
  return items;
}

function StarIcon({ filled, className = "h-4 w-4" }: { filled: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
      className={`${className} ${filled ? "text-amber-400" : "text-neutral-200"}`}
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.958a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.447a1 1 0 00-.364 1.118l1.287 3.957c.3.922-.755 1.688-1.54 1.118l-3.368-2.447a1 1 0 00-1.175 0l-3.368 2.447c-.784.57-1.838-.196-1.539-1.118l1.287-3.957a1 1 0 00-.364-1.118L2.063 9.385c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.958z" />
    </svg>
  );
}

function ReviewThumbnail({
  src,
  alt,
  onClick,
}: {
  src: string;
  alt: string;
  onClick: () => void;
}) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-20 w-20 overflow-hidden rounded-xl border border-neutral-200 transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-orange-300"
      aria-label="Xem ảnh đánh giá"
    >
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        onError={() => setBroken(true)}
      />
    </button>
  );
}

export function ProductReviews({ productId }: { productId: string | number }) {
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [filter, setFilter] = useState<RatingFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [page, setPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draftRating, setDraftRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [draftAuthor, setDraftAuthor] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftImages, setDraftImages] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const summary = useMemo(() => {
    const total = reviews.length;
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of reviews) {
      counts[r.rating] = (counts[r.rating] ?? 0) + 1;
      sum += r.rating;
    }
    const average = total > 0 ? sum / total : 0;
    const rows = [5, 4, 3, 2, 1].map((star) => {
      const count = counts[star] ?? 0;
      const percent = total > 0 ? Math.round((count / total) * 100) : 0;
      return { star, count, percent };
    });
    return { total, average, rows };
  }, [reviews]);

  const filteredAndSorted = useMemo(() => {
    const filtered = reviews.filter((r) => {
      if (filter === "all") return true;
      if (filter === "with-images") return r.images.length > 0;
      return r.rating === Number(filter);
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === "newest") return b.createdAt.localeCompare(a.createdAt);
      if (sortBy === "highest") return b.rating - a.rating || b.helpful - a.helpful;
      if (sortBy === "lowest") return a.rating - b.rating || b.helpful - a.helpful;
      return b.helpful - a.helpful;
    });
  }, [reviews, filter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedReviews = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const paginationItems = getPaginationItems(safePage, totalPages);

  function handleFilterChange(next: RatingFilter) {
    setFilter(next);
    setPage(1);
  }

  function handleSortChange(next: SortOption) {
    setSortBy(next);
    setPage(1);
  }

  function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).filter((f) =>
      f.type.startsWith("image/"),
    );
    const remaining = MAX_UPLOAD_IMAGES - draftImages.length;
    files.slice(0, remaining).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setDraftImages((prev) =>
            prev.length < MAX_UPLOAD_IMAGES ? [...prev, reader.result as string] : prev,
          );
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  }

  function handleRemoveDraftImage(index: number) {
    setDraftImages((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmitReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const content = draftContent.trim();
    if (content.length < 5) {
      setFormError("Vui lòng nhập nội dung đánh giá (tối thiểu 5 ký tự).");
      return;
    }

    const now = new Date();
    const newReview: ReviewItem = {
      id: `rv-local-${now.getTime()}`,
      author: maskReviewerName(draftAuthor),
      rating: draftRating,
      verified: true,
      date: formatDateVN(now),
      createdAt: now.toISOString(),
      helpful: 0,
      content,
      images: draftImages,
    };

    // Hiện tại lưu tạm ở state FE; sau này có API BE thì gọi POST /api/v1/reviews ở đây.
    setReviews((prev) => [newReview, ...prev]);
    setFilter("all");
    setSortBy("newest");
    setPage(1);
    setDraftRating(5);
    setHoverRating(0);
    setDraftAuthor("");
    setDraftContent("");
    setDraftImages([]);
    setFormError("");
    setIsModalOpen(false);
    setSubmittedNotice(true);
  }

  return (
    <section
      id="product-reviews"
      data-product-id={productId}
      className="rounded-2xl border border-neutral-200 bg-white p-6"
    >
      <div className="mb-5 flex items-center gap-2">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          aria-hidden="true"
          className="h-5 w-5 text-neutral-700"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 10h8M8 14h5m-9 6l2.2-3.3A8 8 0 1120 12a8 8 0 01-11.2 7.3L4 20z"
          />
        </svg>
        <h2 className="text-lg font-bold text-neutral-900">Đánh giá sản phẩm</h2>
      </div>

      {submittedNotice && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <span>Đã thêm đánh giá của bạn (dữ liệu hiển thị tạm ở Frontend).</span>
          <button
            type="button"
            onClick={() => setSubmittedNotice(false)}
            className="ml-3 text-xs font-medium underline hover:text-emerald-900"
          >
            Đóng
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr]">
        {/* Cột trái: Điểm tổng quan & phân bố sao */}
        <div>
          <div className="text-5xl leading-none font-extrabold tracking-tight text-neutral-900">
            {summary.average.toFixed(1)}
          </div>

          <div className="mt-2.5 flex items-center gap-1" aria-label={`${summary.average.toFixed(1)} trên 5 sao`}>
            {[1, 2, 3, 4, 5].map((star) => (
              <StarIcon
                key={star}
                filled={star <= Math.round(summary.average)}
                className="h-5 w-5"
              />
            ))}
          </div>

          <p className="mt-1.5 text-sm text-neutral-500">
            {summary.total.toLocaleString("vi-VN")} đánh giá
          </p>

          <div className="mt-5 space-y-2.5">
            {summary.rows.map(({ star, percent }) => {
              const isSelected = filter === String(star);
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() =>
                    handleFilterChange(isSelected ? "all" : (String(star) as RatingFilter))
                  }
                  className={`flex w-full items-center gap-2 rounded-lg py-0.5 text-left transition hover:opacity-85 ${
                    isSelected ? "ring-2 ring-orange-200" : ""
                  }`}
                  title={`Lọc đánh giá ${star} sao`}
                >
                  <span className="flex w-8 shrink-0 items-center justify-end gap-0.5 text-xs font-medium text-neutral-700">
                    {star}
                    <StarIcon filled className="h-3.5 w-3.5" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">
                    <div
                      className="h-full rounded-full bg-orange-500 transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right text-xs text-neutral-500">
                    {percent}%
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError("");
              setIsModalOpen(true);
            }}
            className="mt-6 w-full rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-300"
          >
            Viết đánh giá
          </button>

          <p className="mt-2.5 text-center text-xs leading-5 text-neutral-500">
            Chỉ khách đã mua và nhận hàng mới đánh giá được.
          </p>
        </div>

        {/* Cột phải: Bộ lọc, danh sách đánh giá & phân trang */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-4 pb-4">
            <label className="flex items-center gap-2 text-sm text-neutral-600">
              <span>Lọc theo</span>
              <select
                value={filter}
                onChange={(e) => handleFilterChange(e.target.value as RatingFilter)}
                className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm text-neutral-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              >
                <option value="all">Tất cả</option>
                <option value="5">5 sao</option>
                <option value="4">4 sao</option>
                <option value="3">3 sao</option>
                <option value="2">2 sao</option>
                <option value="1">1 sao</option>
                <option value="with-images">Có hình ảnh</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm text-neutral-600">
              <span>Sắp xếp</span>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value as SortOption)}
                className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm text-neutral-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              >
                <option value="featured">Nổi bật</option>
                <option value="newest">Mới nhất</option>
                <option value="highest">Sao cao đến thấp</option>
                <option value="lowest">Sao thấp đến cao</option>
              </select>
            </label>
          </div>

          {paginatedReviews.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-200 px-4 py-10 text-center">
              <p className="text-sm text-neutral-500">
                Chưa có đánh giá nào phù hợp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={() => handleFilterChange("all")}
                className="mt-3 text-sm font-semibold text-orange-600 hover:underline"
              >
                Xem tất cả đánh giá
              </button>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 border-t border-neutral-200">
              {paginatedReviews.map((review) => (
                <article key={review.id} className="py-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${review.rating} sao`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <StarIcon
                          key={star}
                          filled={star <= review.rating}
                          className="h-4 w-4"
                        />
                      ))}
                    </div>
                    <span className="text-sm font-semibold text-neutral-900">
                      {review.author}
                    </span>
                    {review.verified && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        Đã mua hàng
                      </span>
                    )}
                    <span className="text-xs text-neutral-400">{review.date}</span>
                  </div>

                  <p className="mt-2 text-sm leading-6 whitespace-pre-line text-neutral-700">
                    {review.content}
                  </p>

                  {review.images.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {review.images.map((src, idx) => (
                        <ReviewThumbnail
                          key={`${review.id}-img-${idx}`}
                          src={src}
                          alt={`Ảnh đánh giá ${idx + 1} của ${review.author}`}
                          onClick={() => setLightboxSrc(src)}
                        />
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {/* Phân trang */}
          {filteredAndSorted.length > PAGE_SIZE && (
            <nav
              aria-label="Phân trang đánh giá"
              className="mt-6 flex flex-wrap items-center justify-center gap-1.5 text-sm"
            >
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex items-center gap-1 rounded-full px-3 py-1.5 text-neutral-600 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent"
              >
                <span aria-hidden="true">&lsaquo;</span> Trước
              </button>

              {paginationItems.map((item, idx) =>
                item === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 text-neutral-400"
                    aria-hidden="true"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPage(item)}
                    aria-current={item === safePage ? "page" : undefined}
                    className={`h-8 min-w-8 rounded-full px-2 text-sm font-medium transition ${
                      item === safePage
                        ? "border border-orange-500 text-orange-600"
                        : "text-neutral-700 hover:bg-neutral-100"
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex items-center gap-1 rounded-full px-3 py-1.5 text-neutral-600 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent"
              >
                Sau <span aria-hidden="true">&rsaquo;</span>
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Modal viết đánh giá */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="write-review-title"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 id="write-review-title" className="text-lg font-bold text-neutral-900">
                Viết đánh giá sản phẩm
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
                aria-label="Đóng"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <p className="mb-1.5 text-sm font-medium text-neutral-700">
                  Mức độ hài lòng
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setDraftRating(star)}
                      className="rounded p-0.5 focus:outline-none focus:ring-2 focus:ring-orange-300"
                      aria-label={`Chọn ${star} sao`}
                    >
                      <StarIcon
                        filled={star <= (hoverRating || draftRating)}
                        className="h-7 w-7"
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-neutral-600">{draftRating}/5 sao</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-author"
                  className="mb-1 block text-sm font-medium text-neutral-700"
                >
                  Tên hiển thị (không bắt buộc)
                </label>
                <input
                  id="review-author"
                  type="text"
                  value={draftAuthor}
                  onChange={(e) => setDraftAuthor(e.target.value)}
                  placeholder="Ví dụ: Minh Anh (sẽ tự động ẩn ký tự giữa)"
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label
                  htmlFor="review-content"
                  className="mb-1 block text-sm font-medium text-neutral-700"
                >
                  Nội dung đánh giá
                </label>
                <textarea
                  id="review-content"
                  rows={4}
                  value={draftContent}
                  onChange={(e) => {
                    setDraftContent(e.target.value);
                    if (formError) setFormError("");
                  }}
                  placeholder="Chia sẻ trải nghiệm thực tế về chất lượng, đóng gói, thời gian giao hàng..."
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
                {formError && (
                  <p className="mt-1 text-xs text-red-600">{formError}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-sm font-medium text-neutral-700">
                    Thêm hình ảnh (tối đa {MAX_UPLOAD_IMAGES} ảnh)
                  </span>
                  {draftImages.length < MAX_UPLOAD_IMAGES && (
                    <label className="cursor-pointer text-xs font-semibold text-orange-600 hover:underline">
                      Chọn ảnh
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={handleImageUpload}
                      />
                    </label>
                  )}
                </div>
                {draftImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {draftImages.map((src, idx) => (
                      <div key={`draft-${idx}`} className="relative h-16 w-16">
                        <img
                          src={src}
                          alt={`Ảnh xem trước ${idx + 1}`}
                          className="h-full w-full rounded-xl border border-neutral-200 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftImage(idx)}
                          className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-800 text-xs text-white hover:bg-neutral-900"
                          aria-label="Xóa ảnh"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-300"
                >
                  Gửi đánh giá
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Xem ảnh phóng to */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc(null)}
        >
          <img
            src={lightboxSrc}
            alt="Ảnh đánh giá phóng to"
            className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-xl font-semibold text-neutral-900 hover:bg-white"
            aria-label="Đóng ảnh"
          >
            &times;
          </button>
        </div>
      )}
    </section>
  );
}