import { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, ShoppingBag, Star, Trash2, X } from 'lucide-react';
import { ColorOption, Product, ProductSize } from '../types/store';
import { SafeImage } from './SafeImage';

interface CompareDrawerProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemoveProduct: (productId: string) => void;
  onClearAll: () => void;
  onAddToCart: (product: Product, size: ProductSize, color: ColorOption) => void;
  onOpenProduct: (product: Product) => void;
}

export function CompareDrawer({
  isOpen,
  products,
  onClose,
  onRemoveProduct,
  onClearAll,
  onAddToCart,
  onOpenProduct,
}: CompareDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getAvgRating = (p: Product) => {
    if (p.reviews.length === 0) return '5.0';
    return (p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length).toFixed(1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="مقارنة المنتجات"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl bg-white dark:bg-zinc-950 h-full flex flex-col border-r border-zinc-200 dark:border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ArrowLeftRight className="w-5 h-5 text-[#C8102E]" />
            <h2 className="font-display font-bold text-lg text-[#111111] dark:text-white">
              مقارنة القطع
            </h2>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
              ({products.length} / 2)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {products.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-[#C8102E] border border-zinc-200 dark:border-zinc-800 rounded-md cursor-pointer"
              >
                مسح الكل
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة المقارنة"
              className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Comparison Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {products.length < 2 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
                <ArrowLeftRight className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <p className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  {products.length === 1
                    ? 'اخترت قطعة واحدة — اختار قطعة تانية للمقارنة'
                    : 'اختار قطعتين عشان تقارن بينهم'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-[34ch] mx-auto leading-relaxed">
                  دوس على زر «مقارنة» فوق أي قطعتين من الكوليكشن عشان تشوف الفروقات في السعر والخامة والمواصفات جنباً لجنب.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                الرجوع للكوليكشن
              </button>
            </div>
          ) : (
            <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
              <table className="w-full text-sm text-start border-collapse table-fixed">
                <thead>
                  <tr className="bg-[#FAFAFA] dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
                    <th className="w-28 sm:w-36 p-4 text-start text-xs font-semibold text-zinc-500 dark:text-zinc-400 align-top">
                      المقارنة
                    </th>
                    {products.map((product) => (
                      <th key={product.id} className="p-4 text-start align-top border-r border-zinc-200 dark:border-zinc-800">
                        <div className="space-y-3">
                          <div className="relative aspect-[4/3] rounded-md overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                            <SafeImage
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => onRemoveProduct(product.id)}
                              aria-label={`إزالة ${product.name} من المقارنة`}
                              className="absolute top-2 left-2 w-7 h-7 rounded bg-white/90 dark:bg-zinc-900/90 text-zinc-600 dark:text-zinc-300 hover:text-[#C8102E] flex items-center justify-center border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenProduct(product);
                            }}
                            className="font-display font-bold text-sm sm:text-base text-[#111111] dark:text-white hover:text-[#C8102E] text-start block cursor-pointer"
                          >
                            {product.name}
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs sm:text-sm">
                  {/* Price Row */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      السعر
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 font-bold text-base text-[#C8102E] border-r border-zinc-200 dark:border-zinc-800 tabular-nums"
                      >
                        {p.price.toLocaleString('en-US')} ج.م
                      </td>
                    ))}
                  </tr>

                  {/* Category & SKU */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      الفئة والكود
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 text-[#111111] dark:text-zinc-200 border-r border-zinc-200 dark:border-zinc-800"
                      >
                        <span>{p.categoryLabel}</span>
                        <span className="block text-xs font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {p.sku}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Fabric */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      الخامة والوزن
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 text-zinc-700 dark:text-zinc-300 border-r border-zinc-200 dark:border-zinc-800 leading-relaxed"
                      >
                        {p.fabric}
                      </td>
                    ))}
                  </tr>

                  {/* Care */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      العناية والغسيل
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 text-zinc-600 dark:text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 leading-relaxed"
                      >
                        {p.care}
                      </td>
                    ))}
                  </tr>

                  {/* Delivery */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      مدة التوصيل
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 text-zinc-700 dark:text-zinc-300 border-r border-zinc-200 dark:border-zinc-800 leading-relaxed"
                      >
                        {p.deliveryEstimate}
                      </td>
                    ))}
                  </tr>

                  {/* Sizes */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      المقاسات المتاحة
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 font-semibold text-[#111111] dark:text-zinc-200 border-r border-zinc-200 dark:border-zinc-800 tabular-nums"
                      >
                        {p.sizes.join(' · ')}
                      </td>
                    ))}
                  </tr>

                  {/* Colors */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      الألوان
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 border-r border-zinc-200 dark:border-zinc-800"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {p.colors.map((c) => (
                            <span
                              key={c.id}
                              className="inline-flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300"
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-zinc-600"
                                style={{ backgroundColor: c.hex }}
                              />
                              <span>{c.label}</span>
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Rating */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      تقييم العملاء
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 border-r border-zinc-200 dark:border-zinc-800 tabular-nums"
                      >
                        <span className="inline-flex items-center gap-1 font-semibold text-[#111111] dark:text-white">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          <span>{getAvgRating(p)}</span>
                          <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                            ({p.reviews.length})
                          </span>
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Actions */}
                  <tr>
                    <td className="p-4 font-semibold text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA]/60 dark:bg-zinc-900/40">
                      اختيار
                    </td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="p-4 border-r border-zinc-200 dark:border-zinc-800"
                      >
                        <button
                          type="button"
                          onClick={() => onAddToCart(p, 'M', p.colors[0])}
                          className="w-full h-10 px-3 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                          <span>ضيف للشنطة (M)</span>
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.aside>
    </div>
  );
}
