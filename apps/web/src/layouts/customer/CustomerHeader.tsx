import { Logo } from '../shared/Logo';
import { CartButton } from './CartButton';
import { CustomerNav } from './CustomerNav';
import { HeaderUser } from './HeaderUser';
import { MobileNav } from './MobileNav';
import { SearchBar } from './SearchBar';
import { NotificationBell } from '@/features/notification/NotificationBell';

export function CustomerHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/90 backdrop-blur">
      <div className="relative mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-4 sm:px-6 lg:gap-8">
        <MobileNav />
        <Logo />

        <div className="hidden md:block">
          <CustomerNav />
        </div>

        <div className="mx-auto hidden w-full max-w-md md:block">
          <SearchBar />
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <NotificationBell />
          <CartButton />
          <HeaderUser />
        </div>
      </div>
    </header>
  );
}