import { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, ShieldCheck, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD, PROMO_CODES, STANDARD_SHIPPING_FEE } from '../data/products';
import { CartItem, CustomerDetails, OrderRecord, PaymentMethod } from '../types/store';

interface CheckoutModalProps {
  isOpen: boolean;
  items: CartItem[];
  promoCode: string | null;
  onClose: () => void;
  onOrderConfirmed: (order: OrderRecord) => void;
}

const EGYPTIAN_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'المنصورة (الدقهلية)',
  'طنطا (الغربية)',
  'الزقازيق (الشرقية)',
  'بورسعيد',
  'الإسماعيلية',
  'أسيوط',
  'أسوان',
  'الغردقة',
  'شرم الشيخ',
];

export function CheckoutModal({
  isOpen,
  items,
  promoCode,
  onClose,
  onOrderConfirmed,
}: CheckoutModalProps) {
  const [customer, setCustomer] = useState<CustomerDetails>({
    fullName: '',
    phone: '',
    city: 'القاهرة',
    address: '',
    postalCode: '',
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setConfirmedOrder(null);
    }
  }, [isOpen]);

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
  const shipping = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = afterDiscount + shipping;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer.fullName.trim() || customer.fullName.trim().length < 3) {
      setErrorMsg('من فضلك اكتب اسمك بالكامل.');
      return;
    }
    if (!customer.phone.trim() || customer.phone.trim().length < 10) {
      setErrorMsg('من فضلك اكتب رقم موبايل مصري صحيح عشان المندوب يكلمك.');
      return;
    }
    if (!customer.address.trim() || customer.address.trim().length < 5) {
      setErrorMsg('من فضلك اكتب العنوان بالتفصيل (المنطقة، الشارع، رقم العمارة).');
      return;
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (digits.length < 12 || !cardExpiry.trim() || cardCvc.trim().length < 3) {
        setErrorMsg('من فضلك كمل بيانات البطاقة البنكية بشكل صحيح.');
        return;
      }
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const newOrder: OrderRecord = {
      orderNumber: `RY-${randomCode}`,
      createdAt: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      items: [...items],
      subtotal,
      discount,
      promoCode,
      shipping,
      total,
      paymentMethod,
      customer: { ...customer },
      status: 'confirmed',
    };

    setErrorMsg(null);
    setConfirmedOrder(newOrder);
    onOrderConfirmed(newOrder);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="تأكيد الطلب"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-white dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-[#111111] dark:text-white">
            {confirmedOrder ? 'تم تأكيد طلبك بنجاح' : 'بيانات التوصيل والدفع'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الدفع"
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4 p-5 bg-[#FAFAFA] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
              <CheckCircle2 className="w-7 h-7 text-[#C8102E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-display font-bold text-lg text-[#111111] dark:text-white tabular-nums">
                  طلبك رقم #{confirmedOrder.orderNumber} اتأكد — بنجهزلك الأوردر دلوقتي
                </p>
                <p className="text-sm text-zinc-600 dark:text-zinc-300">
                  نورت دار «رؤية». المندوب هيكلمك على رقم{' '}
                  <span className="font-semibold text-[#111111] dark:text-white tabular-nums" dir="ltr">
                    {confirmedOrder.customer.phone}
                  </span>{' '}
                  قبل ما يوصلك في {confirmedOrder.customer.city}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border border-zinc-200 dark:border-zinc-800 rounded-lg p-5">
              <div className="space-y-1">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">بيانات الاستلام</p>
                <p className="font-semibold text-[#111111] dark:text-white">
                  {confirmedOrder.customer.fullName}
                </p>
                <p className="text-zinc-600 dark:text-zinc-300">
                  {confirmedOrder.customer.city} — {confirmedOrder.customer.address}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">طريقة الدفع والتاريخ</p>
                <p className="font-semibold text-[#111111] dark:text-white">
                  {confirmedOrder.paymentMethod === 'cod'
                    ? 'الدفع عند الاستلام'
                    : 'بطاقة بنكية (مدفوع)'}
                </p>
                <p className="text-zinc-600 dark:text-zinc-300 tabular-nums">
                  التاريخ: {confirmedOrder.createdAt}
                </p>
              </div>
            </div>

            <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg divide-y divide-zinc-100 dark:divide-zinc-800">
              {confirmedOrder.items.map((item) => (
                <div key={item.key} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-[#111111] dark:text-white">{item.name}</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 mr-2">
                      ({item.size} · {item.color.label} × {item.quantity})
                    </span>
                  </div>
                  <span className="font-semibold text-[#111111] dark:text-white tabular-nums">
                    {(item.price * item.quantity).toLocaleString('en-US')} ج.م
                  </span>
                </div>
              ))}
              <div className="px-5 py-3.5 bg-[#FAFAFA] dark:bg-zinc-900 flex items-center justify-between text-base font-bold text-[#111111] dark:text-white tabular-nums">
                <span>الإجمالي</span>
                <span className="text-[#C8102E]">
                  {confirmedOrder.total.toLocaleString('en-US')} ج.م
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-[#111111] dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                رجوع للتسوق
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  1. عنوان الشحن في مصر
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                      الاسم بالكامل
                    </label>
                    <input
                      type="text"
                      required
                      value={customer.fullName}
                      onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                      placeholder="محمد صلاح"
                      className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                      رقم الموبايل
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      placeholder="010XXXXXXXX"
                      className="w-full h-10 px-3 text-sm text-end bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                      المحافظة
                    </label>
                    <select
                      value={customer.city}
                      onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                      className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                    >
                      {EGYPTIAN_GOVERNORATES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                      علامة مميزة (اختياري)
                    </label>
                    <input
                      type="text"
                      value={customer.notes}
                      onChange={(e) => setCustomer({ ...customer, notes: e.target.value })}
                      placeholder="بجوار محطة مترو / مول..."
                      className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    العنوان بالتفصيل (المنطقة، الشارع، العمارة، الدور)
                  </label>
                  <input
                    type="text"
                    required
                    value={customer.address}
                    onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                    placeholder="مدينة نصر، شارع عباس العقاد، عمارة 14، الدور الثالث"
                    className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <h3 className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  2. تختار تدفع إزاي؟
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-3.5 rounded-md border text-start flex items-center gap-3 cursor-pointer transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[#C8102E] bg-[#FEF2F2] dark:bg-crimson/15'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    <Banknote className="w-5 h-5 text-[#C8102E] shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#111111] dark:text-white">
                        الدفع عند الاستلام
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        كاش أو فيزا للمندوب بعد المعاينة
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3.5 rounded-md border text-start flex items-center gap-3 cursor-pointer transition-colors ${
                      paymentMethod === 'card'
                        ? 'border-[#C8102E] bg-[#FEF2F2] dark:bg-crimson/15'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-[#C8102E] shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#111111] dark:text-white">
                        فيزا / ميزة / ماستركارد
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        دفع أونلاين آمن وسريع
                      </p>
                    </div>
                  </button>
                </div>

                {paymentMethod === 'card' && (
                  <div className="p-4 bg-[#FAFAFA] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                        رقم البطاقة
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4000 1234 5678 9010"
                        className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] tabular-nums"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                          تاريخ الانتهاء
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="08/29"
                          className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                          الرقم السري (CVC)
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          maxLength={4}
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          placeholder="123"
                          className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 text-xs font-medium text-[#C8102E] bg-[#FEF2F2] dark:bg-crimson/15 border border-[#C8102E]/30 rounded-md"
                >
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Order Summary Column */}
            <div className="lg:col-span-5 bg-[#FAFAFA] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  ملخص الأوردر
                </h3>

                <div className="space-y-3 max-h-56 overflow-y-auto divide-y divide-zinc-200/70 dark:divide-zinc-800">
                  {items.map((item) => (
                    <div key={item.key} className="pt-3 first:pt-0 flex justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-[#111111] dark:text-white">{item.name}</p>
                        <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {item.size} · {item.color.label} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold text-[#111111] dark:text-white tabular-nums shrink-0">
                        {(item.price * item.quantity).toLocaleString('en-US')} ج.م
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>المجموع</span>
                    <span>{subtotal.toLocaleString('en-US')} ج.م</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#C8102E]">
                      <span>الخصم ({promoCode})</span>
                      <span>-{discount.toLocaleString('en-US')} ج.م</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>الشحن</span>
                    <span>{shipping === 0 ? 'مجاني' : `${shipping} ج.م`}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#111111] dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <span>الإجمالي</span>
                    <span className="text-[#C8102E]">{total.toLocaleString('en-US')} ج.م</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  type="submit"
                  className="w-full min-h-[46px] px-5 py-3 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  تأكيد الأوردر ({total.toLocaleString('en-US')} ج.م)
                </button>
                <p className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  <ShieldCheck className="w-4 h-4 text-[#C8102E]" />
                  <span>معاينة عند الاستلام واستبدال مجاني خلال 14 يوم</span>
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
