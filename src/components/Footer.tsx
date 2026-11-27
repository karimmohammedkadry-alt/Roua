import { RoyaLogo } from './RoyaLogo';

interface FooterProps {
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
}

export function Footer({ onOpenCart, onOpenWishlist, onOpenOrders }: FooterProps) {
  return (
    <footer className="bg-[#111111] dark:bg-black text-white border-t border-zinc-800">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-800">
          <div className="md:col-span-5 space-y-3">
            <RoyaLogo variant="light" size="md" />
            <p className="text-sm text-zinc-400 leading-relaxed max-w-[40ch]">
              براند ملابس مصري بيحتفي بجمال الحرف العربي وتوازن الأحمر القرمزي مع الأبيض النقي بخامات قطن مصري 100%.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-400">روابط سريعة</h3>
            <ul className="space-y-2 text-sm text-zinc-300">
              <li>
                <a href="#collection" className="hover:text-white transition-colors">
                  القطع المميزة
                </a>
              </li>
              <li>
                <a href="#story" className="hover:text-white transition-colors">
                  حكاية رؤية والمقاسات
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenWishlist}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  قائمة الأمنيات
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  شنطة التسوق
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  تتبع طلبك
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-400">خدمات المتجر</h3>
            <ul className="space-y-2 text-sm text-zinc-300">
              <li>توصيل سريع لكل محافظات مصر</li>
              <li>الدفع عند الاستلام أو ببطاقة فيزا / ميزة</li>
              <li>معاينة عند الاستلام واستبدال مجاني خلال 14 يوم</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} دار رؤية المصرية للأزياء. كل الحقوق محفوظة.</p>
          <p>الهوية القرمزية البيضاء · صنع بفخر في مصر</p>
        </div>
      </div>
    </footer>
  );
}
