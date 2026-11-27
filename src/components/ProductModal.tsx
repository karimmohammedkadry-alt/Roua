import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  Heart,
  Minus,
  Plus,
  Ruler,
  Scale,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  User,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { SIZE_GUIDE_ROWS } from '../data/products';
import { ColorOption, Product, ProductReview, ProductSize } from '../types/store';
import { SafeImage } from './SafeImage';
import { VirtualTryOnPanel } from './VirtualTryOnPanel';

interface ProductModalProps {
  product: Product | null;
  initialColor?: ColorOption | null;
  allProducts: Product[];
  reviews: ProductReview[];
  isWishlisted: boolean;
  isDark: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product, color?: ColorOption) => void;
  onAddToCart: (product: Product, size: ProductSize, color: ColorOption, quantity: number) => void;
  onBuyNow: (product: Product, size: ProductSize, color: ColorOption, quantity: number) => void;
  onOpenCart: () => void;
  onAddReview: (productId: string, review: ProductReview) => void;
  onToggleWishlist: (productId: string) => void;
}

function calculateRecommendedSize(
  heightCm: number,
  weightKg: number,
  fitPref: 'regular' | 'oversized'
): ProductSize {
  const effectiveWeight = weightKg + (heightCm > 182 ? 5 : heightCm < 165 ? -4 : 0);
  let index = 1;
  if (effectiveWeight < 66 && heightCm < 174) {
    index = 0;
  } else if (effectiveWeight < 78 && heightCm < 181) {
    index = 1;
  } else if (effectiveWeight < 92 && heightCm < 189) {
    index = 2;
  } else {
    index = 3;
  }

  if (fitPref === 'oversized' && index < 3) {
    index += 1;
  }
  const sizes: ProductSize[] = ['S', 'M', 'L', 'XL'];
  return sizes[index];
}

export function ProductModal({
  product,
  initialColor,
  allProducts,
  reviews,
  isWishlisted,
  isDark,
  onClose,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onOpenCart,
  onAddReview,
  onToggleWishlist,
}: ProductModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [selectedSize, setSelectedSize] = useState<ProductSize>('M');
  const [selectedColor, setSelectedColor] = useState<ColorOption | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeMediaTab, setActiveMediaTab] = useState<'model' | 'studio' | 'tryon'>('model');
  const [tryOnHeightBand, setTryOnHeightBand] = useState('h3');
  const [tryOnWeightBand, setTryOnWeightBand] = useState('w3');
  const [showGuide, setShowGuide] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Share UI state
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Height & Weight Size Recommender state
  const [heightInput, setHeightInput] = useState<string>('175');
  const [weightInput, setWeightInput] = useState<string>('74');
  const [fitPreference, setFitPreference] = useState<'regular' | 'oversized'>('regular');

  // New Review Form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('القاهرة');
  const [revRating, setRevRating] = useState(5);
  const [revSize, setRevSize] = useState<ProductSize>('M');
  const [revComment, setRevComment] = useState('');
  const [revSubmitted, setRevSubmitted] = useState(false);

  // Interactive Zoom & Touch Pinch/Pan state for Model/Studio Photos
  const [imgZoom, setImgZoom] = useState(1);
  const [imgOffset, setImgOffset] = useState({ x: 0, y: 0 });
  const [photoInteracted, setPhotoInteracted] = useState(false);
  const pinchDistRef = useRef<number | null>(null);
  const pinchBaseZoomRef = useRef(1);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    if (product) {
      setSelectedSize('M');
      setSelectedColor(initialColor || product.colors[0]);
      setQuantity(1);
      setActiveMediaTab('model');
      setShowGuide(false);
      setAddedFeedback(false);
      setShowReviewForm(false);
      setRevSubmitted(false);
      setShareMenuOpen(false);
      setCopiedLink(false);
      setImgZoom(1);
      setImgOffset({ x: 0, y: 0 });
      setPhotoInteracted(false);
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [product, initialColor]);

  useEffect(() => {
    setImgZoom(1);
    setImgOffset({ x: 0, y: 0 });
  }, [activeMediaTab, selectedColor?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  const recommendedSize = useMemo(() => {
    const h = Number(heightInput);
    const w = Number(weightInput);
    if (!Number.isFinite(h) || !Number.isFinite(w) || h < 130 || h > 220 || w < 35 || w > 170) {
      return null;
    }
    return calculateRecommendedSize(h, w, fitPreference);
  }, [heightInput, weightInput, fitPreference]);

  // "You May Also Like" based on matching category first, then complementary pieces up to 3 items
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCategory = allProducts.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [allProducts, product]);

  if (!product || !selectedColor) return null;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const currentModelSrc = selectedColor.modelImage || product.modelImage;
  const currentStudioSrc = selectedColor.studioImage || product.image;

  const productShareUrl = (() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('product', product.id);
      return url.toString();
    } catch {
      return window.location.href;
    }
  })();

  const shareText = `شوف ${product.name} من براند رؤية المصري بسعر ${product.price.toLocaleString('en-US')} ج.م`;

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${product.name} | رؤية`,
          text: shareText,
          url: productShareUrl,
        });
        return;
      } catch {
        // User cancelled or Web Share unavailable in iframe — fall back to share menu
      }
    }
    setShareMenuOpen((prev) => !prev);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(productShareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleConfirmAdd = () => {
    onAddToCart(product, selectedSize, selectedColor, quantity);
    setAddedFeedback(true);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    const newRev: ProductReview = {
      id: `rev-${Date.now()}`,
      author: revName.trim(),
      city: revCity.trim() || 'مصر',
      rating: revRating,
      sizeBought: revSize,
      date: 'الآن',
      comment: revComment.trim(),
    };
    onAddReview(product.id, newRev);
    setRevName('');
    setRevComment('');
    setRevRating(5);
    setShowReviewForm(false);
    setRevSubmitted(true);
  };

  return (
    <AnimatePresence>
      <motion.div
        ref={scrollContainerRef}
        key="product-page-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-50 bg-white dark:bg-zinc-950 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdp-title"
      >
        {/* Top Sticky Product Page Bar */}
        <div className="sticky top-0 z-20 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-[#C8102E] text-sm font-semibold text-[#111111] dark:text-white transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 text-[#C8102E]" />
              <span>رجوع للمتجر</span>
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>رؤية</span>
              <span>/</span>
              <span>{product.categoryLabel}</span>
              <span>/</span>
              <span className="text-[#111111] dark:text-zinc-200 font-medium">{product.name}</span>
            </div>

            <div className="flex items-center gap-2 relative">
              {/* Share Button (Web Share API + Fallback Menu) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  aria-label="مشاركة القطعة"
                  className="h-10 px-3 inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-[#C8102E] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-[#C8102E]" />
                  <span className="hidden sm:inline">مشاركة</span>
                </button>

                {shareMenuOpen && (
                  <div className="absolute left-0 top-12 z-30 w-64 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-xl p-3 space-y-2">
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                      <span className="text-xs font-semibold text-[#111111] dark:text-white">
                        شارك القطعة مع صحابك
                      </span>
                      <button
                        type="button"
                        onClick={() => setShareMenuOpen(false)}
                        className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="w-full px-3 py-2 rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold text-[#111111] dark:text-white flex items-center justify-between cursor-pointer"
                    >
                      <span>{copiedLink ? 'اتنسخ الرابط!' : 'نسخ رابط القطعة'}</span>
                      {copiedLink ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#C8102E]" />
                      )}
                    </button>

                    <div className="grid grid-cols-3 gap-1.5 pt-1 text-center text-[11px] font-medium">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${productShareUrl}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:opacity-85"
                      >
                        واتساب
                      </a>
                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(productShareUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 rounded bg-zinc-100 dark:bg-zinc-800 text-[#111111] dark:text-zinc-200 hover:opacity-85"
                      >
                        إكس (X)
                      </a>
                      <a
                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productShareUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:opacity-85"
                      >
                        فيسبوك
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Wishlist Toggle */}
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                className={`h-10 px-3 inline-flex items-center gap-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'bg-[#C8102E] text-white border-[#C8102E]'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800 hover:border-[#C8102E]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-white' : ''}`} />
                <span className="hidden sm:inline">{isWishlisted ? 'في المفضلة' : 'حفظ'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق صفحة المنتج"
                className="w-10 h-10 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Product Page Container */}
        <motion.div
          key={product.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-14"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Gallery & Interactive 3D Column */}
            <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
              {/* View Mode Tabs: On Model / Standalone White-Bg Piece / Virtual Try-On */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('model')}
                  className={`py-2 px-2.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeMediaTab === 'model'
                      ? 'bg-white dark:bg-zinc-950 text-[#111111] dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  <User className="w-3.5 h-3.5 text-[#C8102E]" />
                  <span>على الموديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('studio')}
                  className={`py-2 px-2.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeMediaTab === 'studio'
                      ? 'bg-white dark:bg-zinc-950 text-[#111111] dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 text-[#C8102E]" />
                  <span>القطعة لوحدها</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('tryon')}
                  className={`py-2 px-2.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeMediaTab === 'tryon'
                      ? 'bg-[#C8102E] text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>تخيل القطعة عليك</span>
                </button>
              </div>

              {/* Active Viewport */}
              {activeMediaTab === 'tryon' ? (
                <VirtualTryOnPanel
                  product={product}
                  selectedColor={selectedColor}
                  selectedSize={selectedSize}
                  onSelectSize={setSelectedSize}
                  onOpenStandalonePiece={() => setActiveMediaTab('studio')}
                  heightBandId={tryOnHeightBand}
                  weightBandId={tryOnWeightBand}
                  onChangeHeightBand={setTryOnHeightBand}
                  onChangeWeightBand={setTryOnWeightBand}
                />
              ) : (
                <div
                  className={`relative aspect-[4/3] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 touch-none select-none cursor-zoom-in ${
                    activeMediaTab === 'studio'
                      ? 'bg-white'
                      : 'bg-[#F4F4F5] dark:bg-zinc-900'
                  }`}
                  onDoubleClick={() => {
                    setPhotoInteracted(true);
                    if (imgZoom > 1.1) {
                      setImgZoom(1);
                      setImgOffset({ x: 0, y: 0 });
                    } else {
                      setImgZoom(2.1);
                    }
                  }}
                  onWheel={(e) => {
                    if (Math.abs(e.deltaY) < 4) return;
                    setPhotoInteracted(true);
                    setImgZoom((z) => {
                      const next = Math.min(3.2, Math.max(1, Number((z - e.deltaY * 0.002).toFixed(2))));
                      if (next <= 1.02) setImgOffset({ x: 0, y: 0 });
                      return next;
                    });
                  }}
                  onTouchStart={(e) => {
                    setPhotoInteracted(true);
                    if (e.touches.length === 2) {
                      const dx = e.touches[0].clientX - e.touches[1].clientX;
                      const dy = e.touches[0].clientY - e.touches[1].clientY;
                      pinchDistRef.current = Math.hypot(dx, dy);
                      pinchBaseZoomRef.current = imgZoom;
                      panStartRef.current = null;
                    } else if (e.touches.length === 1 && imgZoom > 1.05) {
                      panStartRef.current = {
                        x: e.touches[0].clientX,
                        y: e.touches[0].clientY,
                        ox: imgOffset.x,
                        oy: imgOffset.y,
                      };
                    }
                  }}
                  onTouchMove={(e) => {
                    if (e.touches.length === 2 && pinchDistRef.current) {
                      const dx = e.touches[0].clientX - e.touches[1].clientX;
                      const dy = e.touches[0].clientY - e.touches[1].clientY;
                      const dist = Math.hypot(dx, dy);
                      const ratio = dist / pinchDistRef.current;
                      const nextZoom = Math.min(3.2, Math.max(1, pinchBaseZoomRef.current * ratio));
                      setImgZoom(nextZoom);
                      if (nextZoom <= 1.02) setImgOffset({ x: 0, y: 0 });
                    } else if (e.touches.length === 1 && panStartRef.current && imgZoom > 1.05) {
                      const maxShift = (imgZoom - 1) * 120;
                      const nx = Math.max(
                        -maxShift,
                        Math.min(maxShift, panStartRef.current.ox + (e.touches[0].clientX - panStartRef.current.x))
                      );
                      const ny = Math.max(
                        -maxShift,
                        Math.min(maxShift, panStartRef.current.oy + (e.touches[0].clientY - panStartRef.current.y))
                      );
                      setImgOffset({ x: nx, y: ny });
                    }
                  }}
                  onTouchEnd={() => {
                    pinchDistRef.current = null;
                    panStartRef.current = null;
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeMediaTab}-${selectedColor.id}`}
                      initial={{ opacity: 0.35 }}
                      animate={{ opacity: 1, scale: imgZoom, x: imgOffset.x, y: imgOffset.y }}
                      exit={{ opacity: 0.35 }}
                      transition={{
                        opacity: { duration: 0.22 },
                        scale: { type: 'spring', stiffness: 260, damping: 28 },
                        x: { type: 'spring', stiffness: 260, damping: 28 },
                        y: { type: 'spring', stiffness: 260, damping: 28 },
                      }}
                      className="w-full h-full"
                    >
                      <SafeImage
                        src={activeMediaTab === 'model' ? currentModelSrc : currentStudioSrc}
                        alt={
                          activeMediaTab === 'model'
                            ? `موديل يرتدي ${product.name} بلون ${selectedColor.label}`
                            : `${product.name} بخلفية بيضاء — ${selectedColor.label}`
                        }
                        fallbackTitle={product.name}
                        className={`w-full h-full pointer-events-none ${
                          activeMediaTab === 'model'
                            ? 'object-cover object-top'
                            : 'object-contain p-4'
                        }`}
                      />
                    </motion.div>
                  </AnimatePresence>

                  <div className="absolute top-3 right-3 px-3 py-1.5 rounded bg-black/75 text-white text-xs font-medium pointer-events-none">
                    {activeMediaTab === 'model'
                      ? `على الموديل · ${selectedColor.label}`
                      : `القطعة لوحدها · ${selectedColor.label}`}
                  </div>

                  {!photoInteracted && (
                    <div className="absolute top-12 right-3 px-2.5 py-1 rounded bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium text-[#111111] dark:text-zinc-100 pointer-events-none">
                      قرّب بأصبعين أو اضغط مرتين للتكبير
                    </div>
                  )}

                  {/* Quick On-Frame Circular Color Switcher */}
                  {product.colors.length > 1 && (
                    <div className="absolute bottom-3 right-3 flex items-center gap-2 bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 rounded-full px-2.5 py-1.5 shadow-md">
                      {product.colors.map((color) => {
                        const isSelected = selectedColor.id === color.id;
                        return (
                          <button
                            key={color.id}
                            type="button"
                            onClick={() => setSelectedColor(color)}
                            title={color.label}
                            aria-label={`عرض بلون ${color.label}`}
                            aria-pressed={isSelected}
                            className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                              isSelected
                                ? 'ring-2 ring-[#C8102E] ring-offset-1 dark:ring-offset-zinc-950 border-zinc-400 scale-110'
                                : 'border-zinc-300 dark:border-zinc-600 hover:scale-105'
                            }`}
                            style={{ backgroundColor: color.hex }}
                          />
                        );
                      })}
                    </div>
                  )}

                  {/* Quick Zoom Controls */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 rounded-lg p-1 shadow-md">
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoInteracted(true);
                        setImgZoom((z) => Math.min(3.2, Number((z + 0.5).toFixed(2))));
                      }}
                      aria-label="تكبير الصورة"
                      className="p-1.5 rounded hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 transition-colors cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoInteracted(true);
                        setImgZoom((z) => {
                          const next = Math.max(1, Number((z - 0.5).toFixed(2)));
                          if (next <= 1.02) setImgOffset({ x: 0, y: 0 });
                          return next;
                        });
                      }}
                      aria-label="تصغير الصورة"
                      className="p-1.5 rounded hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 transition-colors cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    {imgZoom > 1.05 && (
                      <button
                        type="button"
                        onClick={() => {
                          setImgZoom(1);
                          setImgOffset({ x: 0, y: 0 });
                        }}
                        aria-label="إعادة ضبط التكبير"
                        className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Quick Preview Cards Below Main Frame */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveMediaTab('model')}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-start transition-colors cursor-pointer ${
                    activeMediaTab === 'model'
                      ? 'border-[#C8102E] bg-[#FEF2F2] dark:bg-crimson/10'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-400'
                  }`}
                >
                  <div className="w-11 h-9 rounded overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0">
                    <SafeImage
                      src={currentModelSrc}
                      alt="على الموديل"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                    على الموديل
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMediaTab('studio')}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-start transition-colors cursor-pointer ${
                    activeMediaTab === 'studio'
                      ? 'border-[#C8102E] bg-[#FEF2F2] dark:bg-crimson/10'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-400'
                  }`}
                >
                  <div className="w-11 h-9 rounded overflow-hidden bg-white border border-zinc-200 shrink-0">
                    <SafeImage
                      src={currentStudioSrc}
                      alt="القطعة لوحدها"
                      className="w-full h-full object-contain p-0.5"
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                    بخلفية بيضاء
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMediaTab('tryon')}
                  className={`flex items-center justify-center gap-1.5 p-2 rounded-lg border transition-colors cursor-pointer ${
                    activeMediaTab === 'tryon'
                      ? 'border-[#C8102E] bg-[#FEF2F2] dark:bg-crimson/10 text-[#C8102E]'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-[#111111] dark:text-white hover:border-zinc-400'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-[#C8102E] shrink-0" />
                  <span className="text-xs font-semibold">تخيل عليك</span>
                </button>
              </div>
            </div>

            {/* Contiguous Purchase + Specs + Height/Weight Size Calculator Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <div className="flex items-center gap-2">
                    <span>{product.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{product.sku}</span>
                    {product.editionTag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#C8102E] font-medium">{product.editionTag}</span>
                      </>
                    )}
                  </div>

                  <a
                    href="#product-reviews"
                    className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200 hover:text-[#C8102E] font-medium tabular-nums"
                  >
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{avgRating}</span>
                    <span className="text-zinc-400">({reviews.length} تقييم)</span>
                  </a>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <h1
                    id="pdp-title"
                    className="font-display font-bold text-2xl sm:text-3xl text-[#111111] dark:text-white"
                  >
                    {product.name}
                  </h1>
                  <span className="text-2xl font-bold text-[#C8102E] tabular-nums shrink-0">
                    {product.price.toLocaleString('en-US')} ج.م
                  </span>
                </div>

                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Fabric, Care & Delivery Specs */}
              <div className="p-4 rounded-lg bg-[#FAFAFA] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
                <p>
                  <strong className="text-[#111111] dark:text-white">الخامة: </strong>
                  {product.fabric}
                </p>
                <p>
                  <strong className="text-[#111111] dark:text-white">العناية والغسيل: </strong>
                  {product.care}
                </p>
                <p className="flex items-center gap-2 pt-1 text-[#C8102E] font-medium">
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>{product.deliveryEstimate}</span>
                </p>
              </div>

              {/* Interactive Circular Color Swatches (Instant Model & Standalone Piece Switch) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <div>
                    اللون المختار:{' '}
                    <span className="text-[#111111] dark:text-white font-bold">
                      {selectedColor.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    اضغط على أي دائرة لتغيير صورة الموديل فوراً
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3.5" role="radiogroup" aria-label="اختر لون القطعة">
                  {product.colors.map((color) => {
                    const isSelected = selectedColor.id === color.id;
                    const isLightSwatch =
                      color.hex.toUpperCase() === '#FFFFFF' ||
                      color.hex.toUpperCase() === '#F4F4F5' ||
                      color.hex.toUpperCase() === '#F5F5F4';
                    return (
                      <button
                        key={color.id}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={color.label}
                        className="group flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
                      >
                        <span
                          className={`w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all duration-200 shadow-xs ${
                            isSelected
                              ? 'ring-2 ring-[#C8102E] ring-offset-2 dark:ring-offset-zinc-950 border-white scale-110'
                              : 'border-zinc-300 dark:border-zinc-600 group-hover:scale-105'
                          }`}
                          style={{ backgroundColor: color.hex }}
                        >
                          {isSelected && (
                            <Check
                              className={`w-4 h-4 stroke-[2.75] ${
                                isLightSwatch ? 'text-[#C8102E]' : 'text-white'
                              }`}
                            />
                          )}
                        </span>
                        <span
                          className={`text-[11px] font-medium transition-colors ${
                            isSelected
                              ? 'text-[#C8102E] font-semibold'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {color.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Height & Weight Size Recommender */}
              <div className="p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#C8102E]" />
                    <h2 className="font-display font-semibold text-sm sm:text-base text-[#111111] dark:text-white">
                      اكتب طولك ووزنك ونطلعلك المقاس المناسب
                    </h2>
                  </div>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">حاسبة دقيقة</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      الطول (سم)
                    </label>
                    <input
                      type="number"
                      min={130}
                      max={220}
                      value={heightInput}
                      onChange={(e) => setHeightInput(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] tabular-nums text-[#111111] dark:text-white"
                      placeholder="175"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      الوزن (كجم)
                    </label>
                    <input
                      type="number"
                      min={35}
                      max={170}
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] tabular-nums text-[#111111] dark:text-white"
                      placeholder="74"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      بتحب اللبس إزاي؟
                    </label>
                    <select
                      value={fitPreference}
                      onChange={(e) =>
                        setFitPreference(e.target.value as 'regular' | 'oversized')
                      }
                      className="w-full h-10 px-3 text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] text-[#111111] dark:text-white cursor-pointer"
                    >
                      <option value="regular">مظبوط ومريح</option>
                      <option value="oversized">أوفر سايز واسع</option>
                    </select>
                  </div>
                </div>

                {recommendedSize ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-md bg-[#FAFAFA] dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-[#C8102E] shrink-0" />
                      <p className="text-xs sm:text-sm text-[#111111] dark:text-zinc-200">
                        المقاس الأنسب ليك هو{' '}
                        <strong className="text-[#C8102E] font-bold text-base tabular-nums">
                          {recommendedSize}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSize(recommendedSize)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                        selectedSize === recommendedSize
                          ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
                          : 'bg-[#C8102E] hover:bg-[#9E0B22] text-white'
                      }`}
                    >
                      {selectedSize === recommendedSize
                        ? `تم اختيار (${recommendedSize})`
                        : `اختار مقاس ${recommendedSize}`}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#C8102E]">
                    من فضلك اكتب طول بين 130 و220 سم ووزن بين 35 و170 كجم.
                  </p>
                )}
              </div>

              {/* Size Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    اختار المقاس
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowGuide((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#C8102E] hover:underline cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{showGuide ? 'إخفاء جدول المقاسات' : 'جدول المقاسات بالسنتيمتر'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`h-11 text-sm font-semibold rounded-md border transition-colors cursor-pointer tabular-nums relative ${
                        selectedSize === size
                          ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-[#111111] dark:border-white'
                          : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      {size}
                      {recommendedSize === size && (
                        <span className="block text-[10px] font-normal text-[#C8102E]">
                          مناسب ليك
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {showGuide && (
                  <div className="mt-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md p-3 overflow-x-auto">
                    <table className="w-full text-xs text-start tabular-nums">
                      <thead>
                        <tr className="text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                          <th className="py-1.5 text-start">المقاس</th>
                          <th className="py-1.5 text-start">الصدر</th>
                          <th className="py-1.5 text-start">الكتف</th>
                          <th className="py-1.5 text-start">الطول</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
                        {SIZE_GUIDE_ROWS.map((row) => (
                          <tr key={row.size}>
                            <td className="py-1.5 font-bold text-[#C8102E]">{row.size}</td>
                            <td className="py-1.5 text-[#111111] dark:text-zinc-200">{row.chest}</td>
                            <td className="py-1.5 text-[#111111] dark:text-zinc-200">{row.shoulder}</td>
                            <td className="py-1.5 text-[#111111] dark:text-zinc-200">{row.length}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Quantity & Purchase Buttons */}
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center border border-zinc-300 dark:border-zinc-700 rounded-md h-12 bg-white dark:bg-zinc-900">
                    <button
                      type="button"
                      aria-label="تقليل الكمية"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-10 h-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums text-[#111111] dark:text-white">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="زيادة الكمية"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="w-10 h-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={handleConfirmAdd}
                    className="flex-1 min-w-[180px] h-12 px-5 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>اتضاف للشنطة!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span className="tabular-nums">
                          ضيف للشنطة · {(product.price * quantity).toLocaleString('en-US')} ج.م
                        </span>
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onBuyNow(product, selectedSize, selectedColor, quantity)}
                    className="h-12 px-5 bg-[#111111] dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    اطلب دلوقتي
                  </motion.button>
                </div>

                {addedFeedback && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCart();
                    }}
                    className="w-full h-10 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[#111111] dark:text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    افتح شنطة التسوق وكمل الطلب
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Customer Reviews & Ratings Section */}
          <section
            id="product-reviews"
            className="pt-10 border-t border-zinc-200 dark:border-zinc-800 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#C8102E]">آراء عملاء رؤية</p>
                <div className="flex items-center gap-3">
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-[#111111] dark:text-white">
                    تقييمات القطعة
                  </h2>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#111111] dark:text-white tabular-nums">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{avgRating}</span>
                    <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                      من 5 ({reviews.length} تقييم)
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowReviewForm((prev) => !prev)}
                className="px-4 py-2.5 bg-white dark:bg-zinc-900 hover:border-[#C8102E] text-[#111111] dark:text-white text-xs sm:text-sm font-semibold border border-zinc-300 dark:border-zinc-700 rounded-md transition-colors cursor-pointer self-start sm:self-auto"
              >
                {showReviewForm ? 'إلغاء' : 'اكتب تقييمك للقطعة'}
              </button>
            </div>

            {revSubmitted && (
              <div className="p-3.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
                شكراً ليك! تم إضافة تقييمك بنجاح.
              </div>
            )}

            {showReviewForm && (
              <form
                onSubmit={handleReviewSubmit}
                className="p-5 sm:p-6 rounded-lg bg-[#FAFAFA] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      اسمك
                    </label>
                    <input
                      type="text"
                      required
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder="مثال: أحمد مصطفى"
                      className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      المحافظة
                    </label>
                    <input
                      type="text"
                      value={revCity}
                      onChange={(e) => setRevCity(e.target.value)}
                      placeholder="القاهرة"
                      className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      المقاس اللي طلبته
                    </label>
                    <select
                      value={revSize}
                      onChange={(e) => setRevSize(e.target.value as ProductSize)}
                      className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                    >
                      {product.sizes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    تقييمك بالنجوم
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        aria-label={`${star} نجوم`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            star <= revRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    رأيك في الخامة والمقاس
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="احكيلنا تجربتك مع القطعة..."
                    className="w-full p-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E]"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  نشر التقييم
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-[#111111] dark:text-white">
                        {review.author}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {review.city} · المقاس: {review.sizeBought} · {review.date}
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      aria-label={`تقييم ${review.rating} من 5`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {review.comment}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* You May Also Like Section */}
          <section className="pt-10 border-t border-zinc-200 dark:border-zinc-800 space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#C8102E]">تنسيقات مقترحة ليك</p>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#111111] dark:text-white">
                  قطع قد تعجبك
                </h2>
              </div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                مختارة بناءً على ستايل {product.categoryLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedProducts.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectProduct(rel)}
                  className="group text-start flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-[#C8102E] dark:hover:border-[#C8102E] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full bg-[#F4F4F5] dark:bg-zinc-800 overflow-hidden">
                    <SafeImage
                      src={rel.modelImage}
                      alt={rel.name}
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4 w-full space-y-1">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{rel.categoryLabel}</p>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-semibold text-sm text-[#111111] dark:text-white group-hover:text-[#C8102E] truncate">
                        {rel.name}
                      </h3>
                      <span className="text-sm font-bold text-[#C8102E] tabular-nums shrink-0">
                        {rel.price.toLocaleString('en-US')} ج.م
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
