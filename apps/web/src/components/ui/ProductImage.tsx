// Ảnh sản phẩm: dùng ảnh thật nếu có, nếu không dùng emoji trên nền gradient.
export function ProductImage({ src, emoji, alt = "Ảnh sản phẩm", className = "" }: { src?: string; emoji: string; alt?: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- nguồn ảnh do API quyết định, chưa cấu hình domain cho next/image
    return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`flex items-center justify-center bg-gradient-to-br from-brand-tint to-yellow-50 ${className}`}
    >
      <span className="text-[4.5rem] leading-none drop-shadow-sm select-none" aria-hidden="true">{emoji}</span>
    </div>
  );
}
