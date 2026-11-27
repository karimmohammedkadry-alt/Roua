import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD, PROMO_CODES, STANDARD_SHIPPING_FEE } from '../data/products';
import { CartItem } from '../types/store';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  promoCode: string | null;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onApplyPromo: (code: string | null) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  promoCode,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onApplyPromo,
  onCheckout,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const promoInfo = promoCode ? PROMO_CODES[promoCode] : undefined;
  const discount = promoInfo ? Math.round(subtotal * promoInfo.rate) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const qualifiesFreeShipping = afterDiscount >= FREE_SHIPPING_THRESHOLD || items.length === 0;
  const shipping = items.length === 0 ? 0 : qualifiesFreeShipping ? 0 : STANDARD_SHIPPING_FEE;
  const total = afterDiscount + shipping;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);
  const progressPercent = Math.min(100, Math.round((afterDiscount / FREE_SHIPPING_THRESHOLD) * 100));

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      setPromoFeedback({ type: 'error', text: 'اكتب كود الخصم الأول.' });
      return;
    }
    if (PROMO_CODES[cleaned]) {
      onApplyPromo(cleaned);
      setPromoFeedback({ type: 'success', text: `اتفعّل ${PROMO_CODES[cleaned].label}` });
      setPromoInput('');
    } else {
      setPromoFeedback({ type: 'error', text: 'الكود مش شغال. جرب ROYA15 أو MASR10.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="شنطة التسوق"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-white dark:bg-zinc-950 h-full flex flex-col border-r border-zinc-200 dark:border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C8102E]" />
            <h2 className="font-display font-bold text-lg text-[#111111] dark:text-white">
              شنطة التسوق
            </h2>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
              ({items.reduce((s, i) => s + i.quantity, 0)} قطع)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الشنطة"
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress Strip */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#FAFAFA] dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              {qualifiesFreeShipping ? (
                <span className="font-semibold text-[#111111] dark:text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#C8102E]" />
                  <span>مبروك! طلبك شحنه مجاني لكل المحافظات</span>
                </span>
              ) : (
                <span className="text-zinc-700 dark:text-zinc-300 tabular-nums">
                  زود بـ <strong className="text-[#C8102E]">{remainingForFreeShipping.toLocaleString('en-US')} ج.م</strong> وخد الشحن مجاني
                </span>
              )}
              <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">{progressPercent}%</span>
            </div>
            <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C8102E] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-zinc-200 dark:divide-zinc-800">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  شنطتك فاضية دلوقتي
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-[28ch] mx-auto leading-relaxed">
                  اتفرج على كوليكشن رؤية الجديد بالأحمر القرمزي والأبيض واختار مقاسك.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                تصفح الكوليكشن
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.key} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                <div className="w-20 h-20 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden shrink-0">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display font-semibold text-sm text-[#111111] dark:text-white truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        المقاس: <span className="font-semibold text-zinc-700 dark:text-zinc-200">{item.size}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.color.label}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.key)}
                      aria-label={`شيل ${item.name} من الشنطة`}
                      className="p-1.5 text-zinc-400 hover:text-[#C8102E] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 mt-3">
                    <div className="inline-flex items-center border border-zinc-200 dark:border-zinc-700 rounded-md h-8 bg-white dark:bg-zinc-900">
                      <button
                        type="button"
                        aria-label="نقص الكمية"
                        onClick={() => onUpdateQuantity(item.key, -1)}
                        className="w-7 h-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#111111] dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="زود الكمية"
                        onClick={() => onUpdateQuantity(item.key, 1)}
                        className="w-7 h-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-[#111111] dark:text-white tabular-nums">
                      {(item.price * item.quantity).toLocaleString('en-US')} ج.م
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Footer */}
        {items.length > 0 && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-zinc-900 px-6 py-5 space-y-4">
            <form onSubmit={handlePromoSubmit} className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="كود الخصم (جرب ROYA15)"
                    className="w-full h-10 pr-9 pl-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 h-10 bg-[#111111] dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold rounded-md transition-colors cursor-pointer shrink-0"
                >
                  تطبيق
                </button>
              </div>

              {promoCode && (
                <div className="flex items-center justify-between text-xs text-[#111111] dark:text-white bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 rounded">
                  <span>
                    الخصم شغال: <strong className="font-mono text-[#C8102E]">{promoCode}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPromo(null);
                      setPromoFeedback(null);
                    }}
                    className="text-zinc-500 hover:text-[#C8102E] cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              )}

              {promoFeedback && (
                <p
                  className={`text-xs ${
                    promoFeedback.type === 'success'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-[#C8102E]'
                  }`}
                >
                  {promoFeedback.text}
                </p>
              )}
            </form>

            <div className="space-y-2 text-sm pt-2 border-t border-zinc-200 dark:border-zinc-800 tabular-nums">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>المجموع</span>
                <span>{subtotal.toLocaleString('en-US')} ج.م</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#C8102E] font-medium">
                  <span>الخصم</span>
                  <span>-{discount.toLocaleString('en-US')} ج.م</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>الشحن</span>
                <span>{shipping === 0 ? 'مجاني' : `${shipping} ج.م`}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#111111] dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <span>الإجمالي</span>
                <span>{total.toLocaleString('en-US')} ج.م</span>
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onCheckout}
              className="w-full min-h-[46px] px-5 py-3 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>كمل الطلب</span>
              <ArrowLeft className="w-4 h-4" />
            </motion.button>
          </div>
        )}
      </motion.aside>
    </div>
  );
}
