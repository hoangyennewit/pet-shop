/** Một vài điểm tại TP.HCM để chọn nhanh vị trí (admin) hoặc khu vực giao hàng (khách). */
export type Place = { label: string; lat: number; lng: number };

export const PLACES: Place[] = [
  { label: "Kho PawJoy - Tân Bình", lat: 10.8015, lng: 106.6525 },
  { label: "Bưu cục Quận 1", lat: 10.7769, lng: 106.7009 },
  { label: "Bưu cục Quận 3", lat: 10.7843, lng: 106.6844 },
  { label: "Bưu cục Bình Thạnh", lat: 10.8106, lng: 106.7091 },
  { label: "Bưu cục Gò Vấp", lat: 10.8386, lng: 106.6652 },
  { label: "Bưu cục Thủ Đức", lat: 10.8494, lng: 106.7537 },
  { label: "Bưu cục Quận 7", lat: 10.7324, lng: 106.7215 },
];
