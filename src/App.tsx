import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { ArrowLeftRight, ArrowUpDown, Heart, Loader2, Search, ShoppingBag, X } from 'lucide-react';
import { BrandStory } from './components/BrandStory';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { CompareDrawer } from './components/CompareDrawer';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { SplashLoader } from './components/SplashLoader';
import { WishlistDrawer } from './components/WishlistDrawer';
import { CATEGORY_FILTERS, PRODUCTS } from './data/products';
import {
  CartItem,
  ColorOption,
  OrderRecord,
  Product,
  ProductCategory,
  ProductReview,
  ProductSize,
  SortOption,
} from './types/store';

const CART_STORAGE_KEY = 'roya_cart_v1';
const PROMO_STORAGE_KEY = 'roya_promo_v1';
const ORDERS_STORAGE_KEY = 'roya_orders_v1';
const THEME_STORAGE_KEY = 'roya_theme_v1';
const REVIEWS_STORAGE_KEY = 'roya_reviews_v1';
const WISHLIST_STORAGE_KEY = 'roya_wishlist_v1';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [promoCode, setPromoCode] = useState<string | null>(() => {
    try {
      return localStorage.getItem(PROMO_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as OrderRecord[]) : [];
    } catch {
      return [];
    }
  });

  const [customReviews, setCustomReviews] = useState<Record<string, ProductReview[]>>(() => {
    try {
      const saved = localStorage.getItem(REVIEWS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, ProductReview[]>) : {};
    } catch {
      return {};
    }
  });

  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Scroll-triggered progressive loading state
  const [visibleCount, setVisibleCount] = useState(3);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadSentinelRef = useRef<HTMLDivElement | null>(null);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('product');
      return param ? PRODUCTS.find((p) => p.id === param) || null : null;
    } catch {
      return null;
    }
  });
  const [selectedColorForModal, setSelectedColorForModal] = useState<ColorOption | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Apply Dark Mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      if (promoCode) {
        localStorage.setItem(PROMO_STORAGE_KEY, promoCode);
      } else {
        localStorage.removeItem(PROMO_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [promoCode]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(customReviews));
    } catch {
      // Ignore storage quota errors
    }
  }, [customReviews]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (selectedProduct) {
        url.searchParams.set('product', selectedProduct.id);
      } else {
        url.searchParams.delete('product');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history errors
    }
  }, [selectedProduct]);

  const productsWithReviews = useMemo(() => {
    return PRODUCTS.map((p) => {
      const added = customReviews[p.id] || [];
      return added.length > 0 ? { ...p, reviews: [...added, ...p.reviews] } : p;
    });
  }, [customReviews]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = productsWithReviews.filter((item) => {
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.fabric.toLowerCase().includes(query) ||
        item.categoryLabel.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [productsWithReviews, activeCategory, searchQuery, sortBy]);

  const isFiltered = activeCategory !== 'all' || searchQuery.trim().length > 0 || sortBy !== 'featured';
  const displayedProducts = isFiltered
    ? filteredProducts
    : filteredProducts.slice(0, visibleCount);
  const hasMoreToLoad = !isFiltered && visibleCount < filteredProducts.length;

  // Trigger progressive loading automatically when user scrolls to the sentinel
  useEffect(() => {
    if (!hasMoreToLoad || isLoadingMore || showSplash) return;
    const target = loadSentinelRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsLoadingMore(true);
          window.setTimeout(() => {
            setVisibleCount((prev) => Math.min(filteredProducts.length, prev + 3));
            setIsLoadingMore(false);
          }, 550);
        }
      },
      { rootMargin: '80px' }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMoreToLoad, isLoadingMore, showSplash, filteredProducts.length]);

  const handleLoadMoreNow = () => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);
    window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(filteredProducts.length, prev + 3));
      setIsLoadingMore(false);
    }, 350);
  };

  const handleAddToCart = (
    product: Product,
    size: ProductSize,
    color: ColorOption,
    quantity = 1
  ) => {
    const key = `${product.id}__${size}__${color.id}`;
    setCartItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          sku: product.sku,
          name: product.name,
          price: product.price,
          image: color.studioImage || product.image,
          size,
          color,
          quantity,
        },
      ];
    });
    setToastMessage(`اتضاف «${product.name}» (${size}) للشنطة`);
  };

  const handleBuyNow = (
    product: Product,
    size: ProductSize,
    color: ColorOption,
    quantity = 1
  ) => {
    handleAddToCart(product, size, color, quantity);
    setSelectedProduct(null);
    setIsCheckoutOpen(true);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleOrderConfirmed = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCartItems([]);
    setPromoCode(null);
  };

  const handleAddReview = (productId: string, review: ProductReview) => {
    setCustomReviews((prev) => ({
      ...prev,
      [productId]: [review, ...(prev[productId] || [])],
    }));
  };

  const handleToggleWishlist = (productId: string) => {
    const product = productsWithReviews.find((p) => p.id === productId);
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        if (product) setToastMessage(`شيلنا «${product.name}» من المفضلة`);
        return prev.filter((id) => id !== productId);
      }
      if (product) setToastMessage(`اتحفظت «${product.name}» في قائمة الأمنيات`);
      return [productId, ...prev];
    });
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 2) {
        const next = [prev[1], productId];
        setIsCompareOpen(true);
        return next;
      }
      const next = [...prev, productId];
      if (next.length === 2) {
        setIsCompareOpen(true);
      }
      return next;
    });
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const wishlistProducts = useMemo(
    () => productsWithReviews.filter((p) => wishlistIds.includes(p.id)),
    [productsWithReviews, wishlistIds]
  );

  const compareProducts = useMemo(
    () =>
      compareIds
        .map((id) => productsWithReviews.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [productsWithReviews, compareIds]
  );

  const selectedProductReviews = selectedProduct
    ? productsWithReviews.find((p) => p.id === selectedProduct.id)?.reviews || selectedProduct.reviews
    : [];

  return (
    <MotionConfig reducedMotion="user">
      {showSplash && <SplashLoader onFinish={() => setShowSplash(false)} />}

      <div className="min-h-screen flex flex-col bg-white dark:bg-zinc-950 text-[#111111] dark:text-zinc-100 transition-colors duration-200">
        <Navbar
          cartCount={totalCartCount}
          isDark={isDark}
          onToggleDark={() => setIsDark((prev) => !prev)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenOrders={() => setIsOrdersOpen(true)}
        />

        <main className="flex-1">
          <Hero />

          {/* Featured Collection Section */}
          <section
            id="collection"
            className="py-14 lg:py-20 bg-white dark:bg-zinc-950 transition-colors duration-200"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35 }}
                className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6"
              >
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#C8102E]">كوليكشن الموسم المصري</p>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#111111] dark:text-white">
                    قطع مختارة من دار رؤية
                  </h2>
                </div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 tabular-nums">
                  معروض {displayedProducts.length} من أصل {filteredProducts.length} قطع
                </p>
              </motion.div>

              {/* Category Filter Tabs + Search + Sort Controls */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div
                  className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg overflow-x-auto"
                  role="tablist"
                  aria-label="تصنيف المنتجات"
                >
                  {CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeCategory === cat.id
                          ? 'bg-[#C8102E] text-white shadow-xs'
                          : 'text-zinc-700 dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white hover:bg-white/60 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsWishlistOpen(true)}
                    className="h-10 px-3.5 inline-flex items-center justify-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 hover:border-[#C8102E] rounded-md text-xs sm:text-sm font-medium text-[#111111] dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        wishlistIds.length > 0 ? 'text-[#C8102E] fill-[#C8102E]' : 'text-zinc-500'
                      }`}
                    />
                    <span>المفضلة</span>
                    <span className="tabular-nums text-xs text-zinc-500 dark:text-zinc-400">
                      ({wishlistIds.length})
                    </span>
                  </button>

                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="دور باسم القطعة أو الخامة..."
                      className="w-full h-10 pr-9 pl-3 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                    />
                  </div>

                  <div className="relative flex items-center">
                    <ArrowUpDown className="w-4 h-4 text-zinc-500 absolute right-3 pointer-events-none" />
                    <select
                      aria-label="ترتيب المنتجات"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="h-10 pr-9 pl-4 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] cursor-pointer"
                    >
                      <option value="featured">المختارات الأول</option>
                      <option value="price-asc">السعر: من الأرخص للأغلى</option>
                      <option value="price-desc">السعر: من الأغلى للأرخص</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Product Grid */}
              {displayedProducts.length === 0 ? (
                <div className="py-16 text-center border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg space-y-4">
                  <p className="font-display font-semibold text-base text-[#111111] dark:text-white">
                    ملقيناش قطع مطابقة لبحثك
                  </p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    جرب تكتب كلمة تانية أو افتح كل التصنيفات.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      setSearchQuery('');
                    }}
                    className="px-5 py-2.5 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    عرض كل القطع
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                    {displayedProducts.map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        index={idx}
                        isWishlisted={wishlistIds.includes(product.id)}
                        isCompared={compareIds.includes(product.id)}
                        onQuickAdd={(p, size, color) => handleAddToCart(p, size, color, 1)}
                        onOpenDetail={(p, color) => {
                          setSelectedColorForModal(color || p.colors[0]);
                          setSelectedProduct(p);
                        }}
                        onToggleWishlist={handleToggleWishlist}
                        onToggleCompare={handleToggleCompare}
                      />
                    ))}
                  </div>

                  {/* Scroll-Triggered Progressive Loading Sentinel */}
                  {hasMoreToLoad && (
                    <div
                      ref={loadSentinelRef}
                      className="pt-6 flex flex-col items-center justify-center gap-3"
                    >
                      {isLoadingMore ? (
                        <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-[#111111] dark:text-zinc-200">
                          <Loader2 className="w-4 h-4 text-[#C8102E] animate-spin" />
                          <span>بنحمل باقي قطع الكوليكشن...</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleLoadMoreNow}
                          className="px-6 py-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 hover:border-[#C8102E] text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200 transition-colors cursor-pointer"
                        >
                          اسكرول أو دوس هنا لتحميل باقي القطع
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          <BrandStory />
        </main>

        <Footer
          onOpenCart={() => setIsCartOpen(true)}
          onOpenWishlist={() => setIsWishlistOpen(true)}
          onOpenOrders={() => setIsOrdersOpen(true)}
        />

        {/* Full Product Detail Page + Slide-Over Cart + Wishlist + Compare + Checkout + Order Tracker */}
        <ProductModal
          product={selectedProduct}
          initialColor={selectedColorForModal}
          allProducts={productsWithReviews}
          reviews={selectedProductReviews}
          isWishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
          isDark={isDark}
          onClose={() => {
            setSelectedProduct(null);
            setSelectedColorForModal(null);
          }}
          onSelectProduct={(p, color) => {
            setSelectedColorForModal(color || p.colors[0]);
            setSelectedProduct(p);
          }}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onOpenCart={() => setIsCartOpen(true)}
          onAddReview={handleAddReview}
          onToggleWishlist={handleToggleWishlist}
        />

        <WishlistDrawer
          isOpen={isWishlistOpen}
          products={wishlistProducts}
          onClose={() => setIsWishlistOpen(false)}
          onRemove={(id) => handleToggleWishlist(id)}
          onMoveToCart={(p, size, color) => {
            handleAddToCart(p, size, color, 1);
          }}
          onOpenProduct={setSelectedProduct}
        />

        <CompareDrawer
          isOpen={isCompareOpen}
          products={compareProducts}
          onClose={() => setIsCompareOpen(false)}
          onRemoveProduct={(id) =>
            setCompareIds((prev) => prev.filter((item) => item !== id))
          }
          onClearAll={() => {
            setCompareIds([]);
            setIsCompareOpen(false);
          }}
          onAddToCart={(p, size, color) => handleAddToCart(p, size, color, 1)}
          onOpenProduct={setSelectedProduct}
        />

        <CartDrawer
          isOpen={isCartOpen}
          items={cartItems}
          promoCode={promoCode}
          onClose={() => setIsCartOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onApplyPromo={setPromoCode}
          onCheckout={() => {
            setIsCartOpen(false);
            setIsCheckoutOpen(true);
          }}
        />

        <CheckoutModal
          isOpen={isCheckoutOpen}
          items={cartItems}
          promoCode={promoCode}
          onClose={() => setIsCheckoutOpen(false)}
          onOrderConfirmed={handleOrderConfirmed}
        />

        <OrderTrackerModal
          isOpen={isOrdersOpen}
          orders={orders}
          onClose={() => setIsOrdersOpen(false)}
        />

        {/* Floating Bottom Comparison Bar when 1 or 2 pieces selected */}
        {compareProducts.length > 0 && !isCompareOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-5 left-5 z-40 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl px-4 py-3 flex items-center gap-3 max-w-[calc(100vw-2.5rem)]"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#C8102E] shrink-0" />
            <div className="text-xs">
              <p className="font-semibold text-[#111111] dark:text-white">
                {compareProducts.length === 1
                  ? `اخترت «${compareProducts[0].name}» — اختار قطعة تانية للمقارنة`
                  : `جاهز لمقارنة قطعتين (${compareProducts.map((p) => p.name).join(' × ')})`}
              </p>
            </div>
            {compareProducts.length === 2 && (
              <button
                type="button"
                onClick={() => setIsCompareOpen(true)}
                className="px-3.5 py-1.5 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                قارن دلوقتي
              </button>
            )}
            <button
              type="button"
              onClick={() => setCompareIds([])}
              aria-label="إلغاء المقارنة"
              className="p-1 text-zinc-400 hover:text-[#C8102E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {/* Non-intrusive Add-to-Cart Toast */}
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#111111] dark:bg-zinc-900 text-white px-4 py-3 rounded-md shadow-xl border border-zinc-800 flex items-center gap-3"
          >
            <ShoppingBag className="w-4 h-4 text-[#C8102E] shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
            <button
              type="button"
              onClick={() => {
                setToastMessage(null);
                setIsCartOpen(true);
              }}
              className="text-xs font-semibold text-white underline underline-offset-4 hover:text-zinc-200 whitespace-nowrap cursor-pointer"
            >
              شوف الشنطة
            </button>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="إغلاق الإشعار"
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </div>
    </MotionConfig>
  );
}
