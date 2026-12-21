import type { BannerSlide } from "@/features/banners/types";

export const BANNERS: BannerSlide[] = [
  {
    id: "banner-churu",
    title: "Khuyến mãi Súp thưởng Ciao Churu — Hộp 100 thanh tặng thêm 20 thanh",
    subtitle: "Ưu đãi độc quyền tại PawJoy cho Boss mèo",
    badge: "KHUYẾN MÃI",
    image: "/banners/banner-churu.png",
    ctaText: "Xem thêm",
    ctaHref: "#featured-products",
  },
  {
    id: "banner-purina",
    title: "Dinh dưỡng chuẩn chuyên gia Purina — Giảm đến 25%",
    subtitle: "Thức ăn hạt cao cấp cho chó mèo mọi độ tuổi",
    badge: "DEAL HOT",
    image: "/banners/banner-purina.png",
    ctaText: "Mua ngay",
    ctaHref: "#featured-products",
  },
  {
    id: "banner-catidea",
    title: "Cát vệ sinh & Phụ kiện Catidea — Sạch thơm cả tuần",
    subtitle: "Khử mùi vượt trội, an toàn tuyệt đối cho thú cưng",
    badge: "MỚI VỀ",
    image: "/banners/banner-catidea.png",
    ctaText: "Khám phá",
    ctaHref: "#featured-products",
  },
];
