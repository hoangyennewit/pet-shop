const nf = new Intl.NumberFormat('vi-VN');

export const formatPrice = (n: number) => `${nf.format(n)}₫`;