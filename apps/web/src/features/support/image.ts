// Server giới hạn ảnh ở 90.000 ký tự data URL nên phải thu nhỏ trước khi gửi.
const MAX_DATA_LENGTH = 90_000;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Chỉ hỗ trợ gửi tệp hình ảnh (PNG, JPG, WebP...).');
  }
  if (file.size > MAX_FILE_SIZE) throw new Error('Dung lượng ảnh tối đa là 5MB.');

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Không đọc được ảnh này.');
  });
  const canvas = document.createElement('canvas');

  for (let side = 1000; side >= 250; side = Math.round(side * 0.75)) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) break;
    context.fillStyle = '#fff'; // JPEG không có nền trong suốt
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const data = canvas.toDataURL('image/jpeg', 0.7);
    if (data.length <= MAX_DATA_LENGTH) return data;
  }
  throw new Error('Không nén được ảnh đủ nhỏ, hãy chọn ảnh khác.');
}

export function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  const today = date.toDateString() === new Date().toDateString();
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    ...(today ? {} : { day: '2-digit', month: '2-digit' }),
  });
}
