import { useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { Menu, Moon, ShoppingBag, Sun, X } from 'lucide-react';
import { RoyaLogo } from './RoyaLogo';

interface NavbarProps {
  cartCount: number;
  isDark: boolean;
  onToggleDark: () => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
}

export function Navbar({
  cartCount,
  isDark,
  onToggleDark,
  onOpenCart,
  onOpenOrders,
}: NavbarProps) {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <>
      {bannerVisible && (
        <div className="bg-[#C8102E] text-white text-xs py-2 px-4">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-4">
            <span className="truncate font-medium">
              شحن مجاني للطلبات فوق 1,500 ج.م جوا مصر · استخدم كود{' '}
              <span className="font-mono tracking-wider font-bold">ROYA15</span> لخصم 15%
            </span>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="إغلاق شريط الإعلان"
              className="p-1 hover:bg-white/15 rounded transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800 transition-colors duration-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Logo & Wordmark */}
          <a
            href="#hero"
            className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8102E]"
            aria-label="رؤية - الصفحة الرئيسية"
          >
            <RoyaLogo size="sm" />
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300"
          >
            <a
              href="#hero"
              className="hover:text-[#C8102E] dark:hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C8102E]"
            >
              الكوليكشن الجديد
            </a>
            <a
              href="#collection"
              className="hover:text-[#C8102E] dark:hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C8102E]"
            >
              القطع المميزة
            </a>
            <a
              href="#story"
              className="hover:text-[#C8102E] dark:hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C8102E]"
            >
              حكاية رؤية
            </a>
            <button
              type="button"
              onClick={onOpenOrders}
              className="hover:text-[#C8102E] dark:hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C8102E] cursor-pointer"
            >
              تتبع طلبك
            </button>
          </nav>

          {/* Zone 3: Dark Mode Toggle + Shopping Cart Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleDark}
              aria-label={isDark ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
              title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
              className="h-10 px-3 inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-[#C8102E] dark:hover:border-[#C8102E] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">نهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#111111] shrink-0" />
                  <span className="hidden sm:inline">ليلي</span>
                </>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>الشنطة</span>
              <span className="tabular-nums font-bold">({cartCount})</span>
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              className="md:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#111111] dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Scroll Progress Indicator */}
        <motion.div
          style={{ scaleX }}
          className="h-[2px] bg-[#C8102E] origin-right w-full"
        />

        {/* Mobile navigation panel */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-4 space-y-2">
            <a
              href="#hero"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 text-sm font-medium text-[#111111] dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded-md"
            >
              الكوليكشن الجديد
            </a>
            <a
              href="#collection"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 text-sm font-medium text-[#111111] dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded-md"
            >
              القطع المميزة
            </a>
            <a
              href="#story"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 text-sm font-medium text-[#111111] dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded-md"
            >
              حكاية رؤية
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenOrders();
              }}
              className="w-full text-start py-2.5 px-3 text-sm font-medium text-[#111111] dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded-md"
            >
              تتبع طلبك
            </button>
          </div>
        )}
      </header>
    </>
  );
}
