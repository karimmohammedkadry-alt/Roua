import { useEffect, useState } from 'react';
import { PackageCheck, Search, X } from 'lucide-react';
import { OrderRecord } from '../types/store';

interface OrderTrackerModalProps {
  isOpen: boolean;
  orders: OrderRecord[];
  onClose: () => void;
}

export function OrderTrackerModal({ isOpen, orders, onClose }: OrderTrackerModalProps) {
  const [query, setQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedOrder(orders[0] || null);
      setNotFound(false);
    }
  }, [isOpen, orders]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase().replace('#', '');
    const found = orders.find((o) => o.orderNumber.toUpperCase() === cleaned);
    if (found) {
      setSelectedOrder(found);
      setNotFound(false);
    } else {
      setSelectedOrder(null);
      setNotFound(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="تتبع الطلبات"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-[#C8102E]" />
            <h2 className="font-display font-bold text-lg text-[#111111] dark:text-white">
              تتبع طلبك
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة تتبع الطلب"
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="اكتب رقم الطلب (مثال: RY-1042)"
                className="w-full h-10 pr-9 pl-3 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
              />
            </div>
            <button
              type="submit"
              className="px-5 h-10 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
            >
              دور
            </button>
          </form>

          {orders.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                طلباتك السابقة على الجهاز ده
              </p>
              <div className="flex flex-wrap gap-2">
                {orders.map((ord) => (
                  <button
                    key={ord.orderNumber}
                    type="button"
                    onClick={() => {
                      setSelectedOrder(ord);
                      setNotFound(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-mono font-semibold rounded border cursor-pointer transition-colors ${
                      selectedOrder?.orderNumber === ord.orderNumber
                        ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-[#111111] dark:border-white'
                        : 'bg-zinc-50 dark:bg-zinc-900 text-[#111111] dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    #{ord.orderNumber}
                  </button>
                ))}
              </div>
            </div>
          )}

          {notFound && (
            <p className="text-sm text-[#C8102E] bg-[#FEF2F2] dark:bg-crimson/15 border border-[#C8102E]/25 rounded-md p-3.5">
              ملقيناش طلب بالرقم ده، اتأكد إنك كتبت الرقم صح.
            </p>
          )}

          {selectedOrder ? (
            <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-5 space-y-4 bg-[#FAFAFA] dark:bg-zinc-900">
              <div className="flex items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">رقم الطلب</p>
                  <p className="font-mono font-bold text-base text-[#111111] dark:text-white">
                    #{selectedOrder.orderNumber}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">حالة الأوردر</p>
                  <p className="text-sm font-semibold text-[#C8102E]">
                    اتأكد — بنجهز الشحنة دلوقتي
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-zinc-700 dark:text-zinc-300">
                <p>
                  <span className="text-zinc-500 dark:text-zinc-400">العميل: </span>
                  {selectedOrder.customer.fullName} · {selectedOrder.customer.city}
                </p>
                <p>
                  <span className="text-zinc-500 dark:text-zinc-400">القطع: </span>
                  {selectedOrder.items.map((i) => `${i.name} (${i.size}×${i.quantity})`).join('، ')}
                </p>
                <p className="font-bold text-sm text-[#111111] dark:text-white pt-1 tabular-nums">
                  الإجمالي: {selectedOrder.total.toLocaleString('en-US')} ج.م
                </p>
              </div>
            </div>
          ) : (
            !notFound && (
              <div className="text-center py-8 text-sm text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg">
                لسه مفيش طلبات متسجلة. اطلب قطعتك المفضلة وتابعها من هنا في أي وقت.
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
