export interface NavItem {
  label: string;
  href: string;
}

export const customerNav: NavItem[] = [
  { label: 'Trang chủ', href: '/' },
  { label: 'Cửa hàng', href: '/products' },
];

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}