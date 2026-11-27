import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { ColorOption, Product, ProductSize } from '../types/store';
import { SafeImage } from './SafeImage';

interface WishlistDrawerProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onMoveToCart: (product: Product, size: ProductSize, color: ColorOption) => void;
  onOpenProduct: (product: Product) => void;
}

export function WishlistDrawer({
  isOpen,
  products,
  onClose,
  onRemove,
  onMoveToCart,
  onOpenProduct,
}: WishlistDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="قائمة الأمنيات"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-white dark:bg-zinc-950 h-full flex flex-col border-r border-zinc-200 dark:border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-[#C8102E] fill-[#C8102E]" />
            <h2 className="font-display font-bold text-lg text-[#111111] dark:text-white">
              قائمة الأمنيات
            </h2>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
              ({products.length} قطع)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق قائمة الأمنيات"
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-zinc-200 dark:divide-zinc-800">
          {products.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
                <Heart className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  قائمة الأمنيات فاضية
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-[28ch] mx-auto leading-relaxed">
                  دوس على علامة القلب على أي قطعة تعجبك عشان تحفظها هنا وترجعلها في أي وقت.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                استكشف الكوليكشن
              </button>
            </div>
          ) : (
            products.map((product) => (
              <div key={product.id} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProduct(product);
                  }}
                  className="w-20 h-20 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden shrink-0 cursor-pointer"
                >
                  <SafeImage
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </button>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProduct(product);
                        }}
                        className="text-start font-display font-semibold text-sm text-[#111111] dark:text-white hover:text-[#C8102E] truncate block w-full cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {product.categoryLabel} ·{' '}
                        <span className="font-bold text-[#111111] dark:text-zinc-200 tabular-nums">
                          {product.price.toLocaleString('en-US')} ج.م
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemove(product.id)}
                      aria-label={`شيل ${product.name} من المفضلة`}
                      className="p-1.5 text-zinc-400 hover:text-[#C8102E] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onMoveToCart(product, 'M', product.colors[0])}
                      className="flex-1 h-9 px-3 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                      <span>نقل للشنطة (M)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProduct(product);
                      }}
                      className="h-9 px-3 border border-zinc-200 dark:border-zinc-700 hover:border-[#C8102E] text-xs font-medium text-[#111111] dark:text-zinc-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      اختيار المقاس
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </motion.aside>
    </div>
  );
}
