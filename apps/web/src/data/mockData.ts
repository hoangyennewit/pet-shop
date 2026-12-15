export interface BannerSlide {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  ctaText: string;
  ctaHref: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  categoryColor: "orange" | "purple" | "blue" | "teal" | "amber";
  brand: string;
  petType: "Chó" | "Mèo" | "Chó & Mèo";
  ageStage: "Nhỏ (< 1 tuổi)" | "Trưởng thành" | "Mọi độ tuổi";
  usageNeed: "Dinh dưỡng" | "Vệ sinh" | "Đồ chơi" | "Phụ kiện";
  price: number;
  originalPrice?: number;
  stock: number;
  status: "ACTIVE" | "HIDDEN" | "DRAFT";
  image: string;
  isFeatured?: boolean;
  isNew?: boolean;
  variantLabel?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  parentId: string | null;
  parentName: string | null;
  icon: string;
  iconBg: string;
  status: "ACTIVE" | "HIDDEN";
  displayOrder: number;
}

export interface AttributeItem {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "HIDDEN";
  displayOrder: number;
  itemCount: number;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  type: "PERCENT" | "FIXED" | "FREE_SHIP";
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  expiresAt: string;
}

export interface UserProfile {
  fullName: string;
  phone: string;
  email: string;
  gender: "Nam" | "Nữ";
  dateOfBirth: string;
}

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

export const HOME_DOG_CATEGORIES = [
  {
    id: "dog-food",
    label: "Thức ăn cho chó",
    image: "/icons/categories/dog/thuc-an-hat.png",
  },
  {
    id: "dog-pate",
    label: "Pate & Súp thưởng",
    image: "/icons/categories/dog/pate.png",
  },
  {
    id: "dog-treats",
    label: "Bánh thưởng cho chó",
    image: "/icons/categories/dog/banh-thuong.png",
  },
  {
    id: "dog-toys",
    label: "Đồ chơi & Phụ kiện",
    image: "/icons/categories/dog/do-choi.png",
  },
];

export const HOME_CAT_CATEGORIES = [
  {
    id: "cat-food",
    label: "Thức ăn cho mèo",
    image: "/icons/categories/cat/thuc-an-hat.png",
  },
  {
    id: "cat-pate",
    label: "Pate cho mèo",
    image: "/icons/categories/cat/pate.png",
  },
  {
    id: "cat-treats",
    label: "Súp & Bánh thưởng",
    image: "/icons/categories/cat/banh-thuong.png",
  },
  {
    id: "cat-toys",
    label: "Đồ chơi cho mèo",
    image: "/icons/categories/cat/do-choi.png",
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    sku: "RC-PUPPY-4KG",
    name: "Thức ăn hạt Royal Canin Puppy Medium (4kg)",
    category: "Thức ăn chó",
    categoryColor: "orange",
    brand: "Royal Canin",
    petType: "Chó",
    ageStage: "Nhỏ (< 1 tuổi)",
    usageNeed: "Dinh dưỡng",
    price: 689000,
    originalPrice: 750000,
    stock: 120,
    status: "ACTIVE",
    image: "/products/hat-kho-royal-canin-2kg.png",
    isFeatured: true,
    variantLabel: "Bao 4kg",
  },
  {
    id: "prod-2",
    sku: "WK-CAT-85G",
    name: "Thức ăn ướt Whiskas Cho mèo (85g)",
    category: "Thức ăn mèo",
    categoryColor: "purple",
    brand: "Whiskas",
    petType: "Mèo",
    ageStage: "Mọi độ tuổi",
    usageNeed: "Dinh dưỡng",
    price: 15000,
    stock: 500,
    status: "ACTIVE",
    image: "/products/pate-whiskas-ca-ngu-400g.png",
    isFeatured: true,
    variantLabel: "Gói 85g - Cá ngừ",
  },
  {
    id: "prod-3",
    sku: "PL-TREE-55CM",
    name: "Cây mèo 2 tầng (55cm)",
    category: "Đồ chơi",
    categoryColor: "blue",
    brand: "PetLove",
    petType: "Mèo",
    ageStage: "Mọi độ tuổi",
    usageNeed: "Đồ chơi",
    price: 299000,
    originalPrice: 349000,
    stock: 50,
    status: "ACTIVE",
    image: "/products/nha-cay-meo-3-tang.png",
    isFeatured: true,
    isNew: true,
    variantLabel: "Size M - Màu kem",
  },
  {
    id: "prod-4",
    sku: "CB-LITTER-10L",
    name: "Cát vệ sinh cho mèo (10L)",
    category: "Vệ sinh",
    categoryColor: "teal",
    brand: "Cat's Best",
    petType: "Mèo",
    ageStage: "Mọi độ tuổi",
    usageNeed: "Vệ sinh",
    price: 189000,
    stock: 80,
    status: "ACTIVE",
    image: "/products/cat-bentonite-khu-mui-10kg.png",
    isFeatured: true,
    variantLabel: "Túi 10L - Hương phấn",
  },
  {
    id: "prod-5",
    sku: "PK-BOWL-350ML",
    name: "Bát ăn inox chống trượt (350ml)",
    category: "Phụ kiện",
    categoryColor: "amber",
    brand: "PetKit",
    petType: "Chó & Mèo",
    ageStage: "Mọi độ tuổi",
    usageNeed: "Phụ kiện",
    price: 79000,
    stock: 200,
    status: "ACTIVE",
    image: "/products/ao-len-meo-size-s.png",
    isFeatured: true,
    variantLabel: "350ml - Bạc",
  },
  {
    id: "prod-6",
    sku: "MK-TRAY-MED",
    name: "Khay vệ sinh cho chó MAKAR Dog Toilet Trays Medium",
    category: "Vệ sinh",
    categoryColor: "teal",
    brand: "MAKAR",
    petType: "Chó",
    ageStage: "Mọi độ tuổi",
    usageNeed: "Vệ sinh",
    price: 249000,
    originalPrice: 295000,
    stock: 64,
    status: "ACTIVE",
    image: "/products/khay-ve-sinh-makar-medium.png",
    isFeatured: true,
    variantLabel: "Size Medium - Vàng",
  },
  {
    id: "prod-7",
    sku: "PJ-SNACK-100G",
    name: "Bánh thưởng vị gà nướng tự nhiên (100g)",
    category: "Thức ăn chó",
    categoryColor: "orange",
    brand: "PawJoy",
    petType: "Chó",
    ageStage: "Trưởng thành",
    usageNeed: "Dinh dưỡng",
    price: 65000,
    stock: 150,
    status: "ACTIVE",
    image: "/products/banh-thuong-ga-100g.png",
    isFeatured: true,
    isNew: true,
    variantLabel: "Gói 100g",
  },
  {
    id: "prod-8",
    sku: "PL-BALL-M",
    name: "Bóng cao su gặm sạch răng cho chó Size M",
    category: "Đồ chơi",
    categoryColor: "blue",
    brand: "PetLove",
    petType: "Chó",
    ageStage: "Mọi độ tuổi",
    usageNeed: "Đồ chơi",
    price: 59000,
    stock: 95,
    status: "ACTIVE",
    image: "/products/bong-cao-su-gam-cho-m.png",
    isFeatured: true,
    variantLabel: "Size M - Cam",
  },
];

export const INITIAL_CATEGORIES: CategoryItem[] = [
  {
    id: "cat-1",
    name: "Thức ăn thú cưng",
    parentId: null,
    parentName: null,
    icon: "🍲",
    iconBg: "bg-orange-100 text-orange-600",
    status: "ACTIVE",
    displayOrder: 1,
  },
  {
    id: "cat-1-1",
    name: "Thức ăn cho chó",
    parentId: "cat-1",
    parentName: "Thức ăn thú cưng",
    icon: "🐶",
    iconBg: "bg-amber-100 text-amber-600",
    status: "ACTIVE",
    displayOrder: 1,
  },
  {
    id: "cat-1-2",
    name: "Thức ăn cho mèo",
    parentId: "cat-1",
    parentName: "Thức ăn thú cưng",
    icon: "🐱",
    iconBg: "bg-rose-100 text-rose-600",
    status: "ACTIVE",
    displayOrder: 2,
  },
  {
    id: "cat-2",
    name: "Vệ sinh thú cưng",
    parentId: null,
    parentName: null,
    icon: "🧴",
    iconBg: "bg-pink-100 text-pink-600",
    status: "ACTIVE",
    displayOrder: 2,
  },
  {
    id: "cat-2-1",
    name: "Sữa tắm",
    parentId: "cat-2",
    parentName: "Vệ sinh thú cưng",
    icon: "🫧",
    iconBg: "bg-fuchsia-100 text-fuchsia-600",
    status: "ACTIVE",
    displayOrder: 1,
  },
  {
    id: "cat-2-2",
    name: "Cát vệ sinh",
    parentId: "cat-2",
    parentName: "Vệ sinh thú cưng",
    icon: "🪣",
    iconBg: "bg-sky-100 text-sky-600",
    status: "ACTIVE",
    displayOrder: 2,
  },
  {
    id: "cat-3",
    name: "Đồ chơi thú cưng",
    parentId: null,
    parentName: null,
    icon: "🦴",
    iconBg: "bg-orange-100 text-orange-600",
    status: "ACTIVE",
    displayOrder: 3,
  },
  {
    id: "cat-3-1",
    name: "Đồ chơi cho chó",
    parentId: "cat-3",
    parentName: "Đồ chơi thú cưng",
    icon: "🎾",
    iconBg: "bg-lime-100 text-lime-700",
    status: "ACTIVE",
    displayOrder: 1,
  },
  {
    id: "cat-3-2",
    name: "Đồ chơi cho mèo",
    parentId: "cat-3",
    parentName: "Đồ chơi thú cưng",
    icon: "🧶",
    iconBg: "bg-violet-100 text-violet-600",
    status: "ACTIVE",
    displayOrder: 2,
  },
];

export const INITIAL_BRANDS: AttributeItem[] = [
  { id: "br-1", name: "Royal Canin", description: "Thức ăn dinh dưỡng thú cưng Pháp", status: "ACTIVE", displayOrder: 1, itemCount: 42 },
  { id: "br-2", name: "Whiskas", description: "Thức ăn ướt & hạt cho mèo", status: "ACTIVE", displayOrder: 2, itemCount: 38 },
  { id: "br-3", name: "PetLove", description: "Đồ chơi và nhà cây thú cưng", status: "ACTIVE", displayOrder: 3, itemCount: 24 },
  { id: "br-4", name: "Cat's Best", description: "Cát vệ sinh hữu cơ cho mèo", status: "ACTIVE", displayOrder: 4, itemCount: 15 },
  { id: "br-5", name: "PetKit", description: "Phụ kiện & thiết bị thông minh", status: "ACTIVE", displayOrder: 5, itemCount: 19 },
];

export const INITIAL_PET_TYPES: AttributeItem[] = [
  { id: "pt-1", name: "Chó", description: "Sản phẩm chuyên biệt cho chó", status: "ACTIVE", displayOrder: 1, itemCount: 118 },
  { id: "pt-2", name: "Mèo", description: "Sản phẩm chuyên biệt cho mèo", status: "ACTIVE", displayOrder: 2, itemCount: 106 },
  { id: "pt-3", name: "Thú nhỏ (Hamster, Thỏ)", description: "Phụ kiện & thức ăn thú nhỏ", status: "ACTIVE", displayOrder: 3, itemCount: 24 },
];

export const INITIAL_AGE_STAGES: AttributeItem[] = [
  { id: "ag-1", name: "Nhỏ (< 1 tuổi)", description: "Chó con, mèo con đang phát triển", status: "ACTIVE", displayOrder: 1, itemCount: 64 },
  { id: "ag-2", name: "Trưởng thành (1 - 7 tuổi)", description: "Duy trì thể trạng khỏe mạnh", status: "ACTIVE", displayOrder: 2, itemCount: 120 },
  { id: "ag-3", name: "Lớn tuổi (> 7 tuổi)", description: "Hỗ trợ xương khớp & tiêu hóa", status: "ACTIVE", displayOrder: 3, itemCount: 28 },
  { id: "ag-4", name: "Mọi độ tuổi", description: "Phù hợp cho tất cả thú cưng", status: "ACTIVE", displayOrder: 4, itemCount: 36 },
];

export const INITIAL_USAGE_NEEDS: AttributeItem[] = [
  { id: "un-1", name: "Dinh dưỡng & Tăng cân", description: "Thức ăn hạt, pate, thực phẩm bổ sung", status: "ACTIVE", displayOrder: 1, itemCount: 96 },
  { id: "un-2", name: "Vệ sinh & Khử mùi", description: "Cát vệ sinh, khay, sữa tắm", status: "ACTIVE", displayOrder: 2, itemCount: 54 },
  { id: "un-3", name: "Đồ chơi & Vận động", description: "Cây mèo, bóng gặm, cần câu", status: "ACTIVE", displayOrder: 3, itemCount: 48 },
  { id: "un-4", name: "Phụ kiện & Chăm sóc", description: "Bát ăn, vòng cổ, quần áo", status: "ACTIVE", displayOrder: 4, itemCount: 50 },
];

export const AVAILABLE_COUPONS: Coupon[] = [
  {
    id: "cp-1",
    code: "PAWJOY50K",
    title: "Giảm 50.000đ cho đơn từ 300.000đ",
    description: "Áp dụng cho tất cả sản phẩm thức ăn và phụ kiện PawJoy.",
    type: "FIXED",
    value: 50000,
    minOrderValue: 300000,
    expiresAt: "31/12/2026",
  },
  {
    id: "cp-2",
    code: "BOSSYEU15",
    title: "Giảm 15% tối đa 120.000đ",
    description: "Áp dụng cho đơn hàng từ 500.000đ trở lên.",
    type: "PERCENT",
    value: 15,
    maxDiscount: 120000,
    minOrderValue: 500000,
    expiresAt: "31/12/2026",
  },
  {
    id: "cp-3",
    code: "FREESHIP30K",
    title: "Miễn phí vận chuyển tối đa 30.000đ",
    description: "Áp dụng cho mọi đơn hàng từ 150.000đ.",
    type: "FREE_SHIP",
    value: 30000,
    minOrderValue: 150000,
    expiresAt: "31/12/2026",
  },
  {
    id: "cp-4",
    code: "CHAOBAO10",
    title: "Giảm 10% tối đa 80.000đ cho thành viên mới",
    description: "Không yêu cầu giá trị đơn tối thiểu.",
    type: "PERCENT",
    value: 10,
    maxDiscount: 80000,
    minOrderValue: 0,
    expiresAt: "31/12/2026",
  },
];

export const DEFAULT_USER_PROFILE: UserProfile = {
  fullName: "Huy Đông",
  phone: "012322423432",
  email: "hd123@gmail.com",
  gender: "Nam",
  dateOfBirth: "09/11/2005",
};

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")}đ`;
}
