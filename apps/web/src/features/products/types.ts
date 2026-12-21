export interface Product {
  id: string;
  variantId?: string;
  sku: string;
  name: string;
  category: string;
  categoryColor: "orange" | "purple" | "blue" | "teal" | "amber";
  brand: string;
  petType: "Chó" | "Mèo" | "Chó & Mèo" | "Khác";
  ageStage: "Nhỏ (< 1 tuổi)" | "Trưởng thành" | "Lớn tuổi" | "Mọi độ tuổi";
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
