import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, Box, Check, Eye, Heart, Plus, Star } from 'lucide-react';
import { ColorOption, Product, ProductSize } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  index: number;
  isWishlisted: boolean;
  isCompared: boolean;
  onQuickAdd: (product: Product, size: ProductSize, color: ColorOption) => void;
  onOpenDetail: (product: Product, initialColor?: ColorOption) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
}

export function ProductCard({
  product,
  index,
  isWishlisted,
  isCompared,
  onQuickAdd,
  onOpenDetail,
  onToggleWishlist,
  onToggleCompare,
}: ProductCardProps) {
  const [selectedSize, setSelectedSize] = useState<ProductSize>('M');
  const [selectedColor, setSelectedColor] = useState<ColorOption>(product.colors[0]);
  const [justAdded, setJustAdded] = useState(false);

  const avgRating =
    product.reviews.length > 0
      ? (
          product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
        ).toFixed(1)
      : '5.0';

  const handleAdd = () => {
    onQuickAdd(product, selectedSize, selectedColor);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  // Switch displayed studio & model image based on selected color!
  const studioImg = selectedColor.studioImage || product.image;
  const modelImg = selectedColor.modelImage || product.modelImage;
  const hasDistinctStudio = studioImg !== modelImg;

  return (
    <motion.article
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.4,
        delay: (index % 3) * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={{ y: -3 }}
      className="group flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden transition-[box-shadow,border-color,background-color] duration-200 hover:shadow-xl dark:hover:border-zinc-700"
    >
      {/* Product Image Area with dynamic color + model reveal */}
      <div className="relative aspect-[4/3] bg-[#F4F4F5] dark:bg-zinc-800 overflow-hidden border-b border-zinc-100 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => onOpenDetail(product, selectedColor)}
          aria-label={`افتح صفحة ${product.name}`}
          className="w-full h-full block cursor-pointer relative focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C8102E]"
        >
          {/* Active colorway primary photo */}
          <SafeImage
            src={studioImg}
            alt={`${product.name} — ${selectedColor.label}`}
            fallbackTitle={product.name}
            className={`w-full h-full object-cover ${
              hasDistinctStudio
                ? product.imageObjectPosition || 'object-center'
                : 'object-top'
            } transition-opacity duration-300 ${
              hasDistinctStudio ? 'group-hover:opacity-0' : 'group-hover:scale-[1.03] transition-transform duration-500'
            }`}
          />
          {/* Model wearing the selected color on hover */}
          {hasDistinctStudio && (
            <SafeImage
              src={modelImg}
              alt={`موديل يرتدي ${product.name} بلون ${selectedColor.label}`}
              fallbackTitle={product.name}
              className="w-full h-full object-cover object-top absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-500 group-hover:scale-[1.03]"
            />
          )}
        </button>

        {/* Top-Right Wishlist & Compare Action Bar */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? `شيل ${product.name} من المفضلة` : `احفظ ${product.name} في المفضلة`}
            aria-pressed={isWishlisted}
            className={`w-9 h-9 rounded-md flex items-center justify-center border shadow-xs transition-colors cursor-pointer ${
              isWishlisted
                ? 'bg-[#C8102E] text-white border-[#C8102E]'
                : 'bg-white/95 dark:bg-zinc-900/95 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-[#C8102E] hover:text-[#C8102E]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-white' : ''}`} />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(product.id);
            }}
            aria-label={isCompared ? `إلغاء مقارنة ${product.name}` : `قارن ${product.name}`}
            aria-pressed={isCompared}
            className={`h-9 px-2.5 rounded-md inline-flex items-center gap-1 text-xs font-medium border shadow-xs transition-colors cursor-pointer whitespace-nowrap ${
              isCompared
                ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-[#111111] dark:border-white'
                : 'bg-white/95 dark:bg-zinc-900/95 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-[#C8102E]'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
            <span>{isCompared ? 'متحدد' : 'مقارنة'}</span>
          </motion.button>
        </div>

        {/* Bottom-Left Quick Open (Model & 3D) */}
        <button
          type="button"
          onClick={() => onOpenDetail(product, selectedColor)}
          className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/95 dark:bg-zinc-900/95 hover:bg-white dark:hover:bg-zinc-900 text-[#111111] dark:text-zinc-100 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700 shadow-xs transition-opacity opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[#C8102E]" />
          <span>شوف على الموديل</span>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">|</span>
          <Box className="w-3.5 h-3.5 text-[#C8102E]" />
          <span>3D</span>
        </button>
      </div>

      {/* Product Metadata & Contiguous Quick Controls */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <div className="flex items-center gap-2">
              <span>{product.categoryLabel}</span>
              {product.editionTag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#C8102E] font-medium">{product.editionTag}</span>
                </>
              )}
            </div>
            <span className="inline-flex items-center gap-1 tabular-nums text-zinc-600 dark:text-zinc-300">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{avgRating}</span>
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenDetail(product, selectedColor)}
              className="text-start font-display font-semibold text-base text-[#111111] dark:text-white hover:text-[#C8102E] dark:hover:text-[#C8102E] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
            <span className="text-[15px] font-bold text-[#C8102E] tabular-nums whitespace-nowrap shrink-0">
              {product.price.toLocaleString('en-US')} ج.م
            </span>
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Size & Color Selector + Add to Cart */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            {/* Interactive Size Tabs */}
            <div className="flex items-center gap-1" role="group" aria-label="اختر المقاس">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[34px] h-8 px-2 text-xs font-semibold rounded border transition-colors cursor-pointer tabular-nums ${
                    selectedSize === size
                      ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-[#111111] dark:border-white'
                      : 'bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>

            {/* Interactive Color Swatches — Changes Model & Studio Photo */}
            <div className="flex items-center gap-2" role="group" aria-label="اختر اللون">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 hidden sm:inline">
                {selectedColor.label}
              </span>
              <div className="flex items-center gap-1.5">
                {product.colors.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    title={color.label}
                    aria-label={color.label}
                    onClick={() => setSelectedColor(color)}
                    className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                      selectedColor.id === color.id
                        ? 'ring-2 ring-[#C8102E] ring-offset-1 dark:ring-offset-zinc-900 border-zinc-400 scale-110'
                        : 'border-zinc-300 dark:border-zinc-600 hover:scale-105'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleAdd}
            className={`w-full min-h-[42px] px-4 py-2.5 text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              justAdded
                ? 'bg-[#111111] dark:bg-zinc-100 text-white dark:text-[#111111]'
                : 'bg-[#C8102E] hover:bg-[#9E0B22] text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>اتضاف للشنطة ({selectedSize})</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" />
                <span>ضيف للشنطة</span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
