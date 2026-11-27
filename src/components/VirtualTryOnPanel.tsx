import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Check, Ruler, ScanLine, Sparkles, UserCheck } from 'lucide-react';
import { ColorOption, Product, ProductSize } from '../types/store';
import { SafeImage } from './SafeImage';

export interface HeightBand {
  id: string;
  label: string;
  cm: number;
}

export interface WeightBand {
  id: string;
  label: string;
  kg: number;
}

export const TRY_ON_HEIGHT_BANDS: HeightBand[] = [
  { id: 'h1', label: '155 – 162 سم', cm: 159 },
  { id: 'h2', label: '163 – 170 سم', cm: 167 },
  { id: 'h3', label: '171 – 178 سم (المتوسط)', cm: 175 },
  { id: 'h4', label: '179 – 186 سم', cm: 183 },
  { id: 'h5', label: '187 – 195 سم', cm: 191 },
];

export const TRY_ON_WEIGHT_BANDS: WeightBand[] = [
  { id: 'w1', label: '50 – 60 كجم', kg: 56 },
  { id: 'w2', label: '61 – 72 كجم', kg: 67 },
  { id: 'w3', label: '73 – 83 كجم', kg: 78 },
  { id: 'w4', label: '84 – 95 كجم', kg: 89 },
  { id: 'w5', label: '96 – 112 كجم', kg: 103 },
];

interface VirtualTryOnPanelProps {
  product: Product;
  selectedColor: ColorOption;
  selectedSize: ProductSize;
  onSelectSize: (size: ProductSize) => void;
  onOpenStandalonePiece: () => void;
  heightBandId: string;
  weightBandId: string;
  onChangeHeightBand: (id: string) => void;
  onChangeWeightBand: (id: string) => void;
}

const SIZE_INDEX: Record<ProductSize, number> = {
  S: 0,
  M: 1,
  L: 2,
  XL: 3,
};

const SIZE_LIST: ProductSize[] = ['S', 'M', 'L', 'XL'];

function getIdealSizeIndex(heightCm: number, weightKg: number): number {
  const effectiveWeight = weightKg + (heightCm > 183 ? 5 : heightCm < 165 ? -4 : 0);
  if (effectiveWeight < 65 && heightCm < 173) return 0;
  if (effectiveWeight < 78 && heightCm < 181) return 1;
  if (effectiveWeight < 92 && heightCm < 189) return 2;
  return 3;
}

export function VirtualTryOnPanel({
  product,
  selectedColor,
  selectedSize,
  onSelectSize,
  onOpenStandalonePiece,
  heightBandId,
  weightBandId,
  onChangeHeightBand,
  onChangeWeightBand,
}: VirtualTryOnPanelProps) {
  const [scanTick, setScanTick] = useState(0);

  const heightBand = useMemo(
    () => TRY_ON_HEIGHT_BANDS.find((h) => h.id === heightBandId) || TRY_ON_HEIGHT_BANDS[2],
    [heightBandId]
  );

  const weightBand = useMemo(
    () => TRY_ON_WEIGHT_BANDS.find((w) => w.id === weightBandId) || TRY_ON_WEIGHT_BANDS[2],
    [weightBandId]
  );

  // Trigger optical calibration sweep whenever body specs or size change
  useEffect(() => {
    setScanTick((t) => t + 1);
  }, [heightBandId, weightBandId, selectedSize, selectedColor.id]);

  // Baseline studio model is ~177cm / 74kg wearing size M/L
  const bodyScaleX = useMemo(() => {
    const bmiFactor = weightBand.kg / Math.pow(heightBand.cm / 100, 2);
    // Relative width proportion (bounded smoothly between 0.90 and 1.13)
    return Math.min(1.13, Math.max(0.9, 1 + (bmiFactor - 23.6) * 0.016));
  }, [heightBand.cm, weightBand.kg]);

  const bodyScaleY = useMemo(() => {
    return Math.min(1.08, Math.max(0.92, 1 + (heightBand.cm - 176) * 0.0045));
  }, [heightBand.cm]);

  const idealIdx = getIdealSizeIndex(heightBand.cm, weightBand.kg);
  const idealSize = SIZE_LIST[idealIdx];
  const chosenIdx = SIZE_INDEX[selectedSize];
  const fitDelta = chosenIdx - idealIdx; // -1 tighter, 0 tailored fit, +1 relaxed oversized

  // Garment drape expansion relative to chosen size vs body build
  const garmentDrapeX = Math.min(1.16, Math.max(0.92, bodyScaleX + fitDelta * 0.042));
  const garmentHemDropPx = fitDelta * 10 - (heightBand.cm - 176) * 0.4;

  const fitAnalysis = useMemo(() => {
    if (fitDelta <= -2) {
      return {
        badge: 'ضيق على الجسم',
        toneClass: 'bg-[#C8102E] text-white',
        shoulder: 'مشدود عند الكتف',
        chest: 'ضيق عند الصدر',
        length: 'أقصر من المعتاد',
        summary: `مقاس ${selectedSize} هيكون ضيق على الطول والوزن المختارين — بننصحك جداً بمقاس ${idealSize} لراحة وشكل أحسن.`,
      };
    }
    if (fitDelta === -1) {
      return {
        badge: 'مقاس محكم (Slim Fit)',
        toneClass: 'bg-amber-600 text-white',
        shoulder: 'على قد الكتف بالظبط',
        chest: 'ماسك على الجسم',
        length: 'عند بداية الخصر',
        summary: `مقاس ${selectedSize} هيديك قصة لازقة (Fitted)، ولو بتفضل الراحة اليومية اختار ${idealSize}.`,
      };
    }
    if (fitDelta === 0) {
      return {
        badge: 'مقاس مثالي (Perfect Fit)',
        toneClass: 'bg-emerald-600 text-white',
        shoulder: 'سقوط كتف مظبوط',
        chest: 'انسيابية مريحة',
        length: 'طول مثالي متوازن',
        summary: `مقاس ${selectedSize} متطابق مع مواصفات جسمك (${heightBand.label} · ${weightBand.label}) وهيديك نفس لوك الموديل الأصلي.`,
      };
    }
    if (fitDelta === 1) {
      return {
        badge: 'أوفر سايز مريح (Relaxed)',
        toneClass: 'bg-[#111111] dark:bg-zinc-700 text-white',
        shoulder: 'كتف ساقط عصري',
        chest: 'واسع ومريح جداً',
        length: 'أطول بـ 3 سم',
        summary: `مقاس ${selectedSize} هيديك ستايل أوفر سايز واسع وشيك مع كسرات طبيعية في الأكمام والخصر.`,
      };
    }
    return {
      badge: 'واسع جداً (Extra Oversized)',
      toneClass: 'bg-zinc-700 text-white',
      shoulder: 'سقوط كتف عريض',
      chest: 'مساحة كبيرة زيادة',
      length: 'طويل فوق الأرداف',
      summary: `مقاس ${selectedSize} هيكون واسع زيادة على جسمك — لو حابب ستايل متوازن اختار ${idealSize}.`,
    };
  }, [fitDelta, selectedSize, idealSize, heightBand.label, weightBand.label]);

  const modelPhoto = selectedColor.modelImage || product.modelImage;

  return (
    <div className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-zinc-950">
      {/* Body Spec Dropdown Bar */}
      <div className="p-3.5 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label
            htmlFor="tryon-height-select"
            className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1"
          >
            اختار الطول
          </label>
          <select
            id="tryon-height-select"
            value={heightBandId}
            onChange={(e) => onChangeHeightBand(e.target.value)}
            className="w-full h-9 px-2.5 text-xs font-medium bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] text-[#111111] dark:text-white cursor-pointer"
          >
            {TRY_ON_HEIGHT_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="tryon-weight-select"
            className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1"
          >
            اختار الوزن
          </label>
          <select
            id="tryon-weight-select"
            value={weightBandId}
            onChange={(e) => onChangeWeightBand(e.target.value)}
            className="w-full h-9 px-2.5 text-xs font-medium bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] text-[#111111] dark:text-white cursor-pointer"
          >
            {TRY_ON_WEIGHT_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="tryon-size-select"
            className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1"
          >
            المقاس المعروض
          </label>
          <select
            id="tryon-size-select"
            value={selectedSize}
            onChange={(e) => onSelectSize(e.target.value as ProductSize)}
            className="w-full h-9 px-2.5 text-xs font-semibold bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-[#C8102E] text-[#111111] dark:text-white cursor-pointer"
          >
            {product.sizes.map((size) => (
              <option key={size} value={size}>
                مقاس {size} {size === idealSize ? '(الأنسب لك)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive Optical Fit Mirror Stage */}
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-b from-zinc-100 via-zinc-50 to-zinc-200 dark:from-zinc-900 dark:via-zinc-950 dark:to-black flex items-center justify-center">
        {/* Subtle Architectural Calibration Grid */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-30 dark:opacity-20 pointer-events-none bg-[linear-gradient(to_right,#a1a1aa22_1px,transparent_1px),linear-gradient(to_bottom,#a1a1aa22_1px,transparent_1px)] bg-[size:28px_28px]"
        />

        {/* Dynamic Body-Morphed Model Visual + Drape Aura */}
        <motion.div
          animate={{
            scaleX: bodyScaleX,
            scaleY: bodyScaleY,
          }}
          transition={{ type: 'spring', stiffness: 180, damping: 22 }}
          className="relative w-[78%] h-[92%] rounded-xl overflow-hidden shadow-2xl border border-white/60 dark:border-zinc-700/70 origin-bottom"
        >
          <SafeImage
            src={modelPhoto}
            alt={`محاكاة ${product.name} على طول ${heightBand.label} ووزن ${weightBand.label}`}
            fallbackTitle={product.name}
            className="w-full h-full object-cover object-top"
          />

          {/* Garment Drape Contour Frame Overlay adapting to chosen Size */}
          <motion.div
            animate={{
              scaleX: garmentDrapeX / bodyScaleX,
              y: garmentHemDropPx,
            }}
            transition={{ type: 'spring', stiffness: 200, damping: 24 }}
            className="absolute inset-x-4 top-[18%] bottom-[12%] rounded-lg border-2 border-dashed border-[#C8102E]/75 pointer-events-none"
          >
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#C8102E] text-white text-[10px] font-bold whitespace-nowrap">
              قصة مقاس {selectedSize}
            </span>
          </motion.div>

          {/* Optical Laser Fit Scan Effect when specs change */}
          <AnimatePresence mode="wait">
            <motion.div
              key={scanTick}
              initial={{ top: '-8%', opacity: 0.95 }}
              animate={{ top: '108%', opacity: 0 }}
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              className="absolute inset-x-0 h-10 bg-gradient-to-b from-[#C8102E]/0 via-[#C8102E]/35 to-[#C8102E]/0 border-b-2 border-[#C8102E] pointer-events-none"
            />
          </AnimatePresence>
        </motion.div>

        {/* Top-Right Status Badge */}
        <div
          className={`absolute top-3 right-3 px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm ${fitAnalysis.toneClass}`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>{fitAnalysis.badge}</span>
        </div>

        {/* Floating Body Fit Callout Pills (Shoulder / Chest / Hem) */}
        <div className="hidden sm:flex flex-col gap-1.5 absolute top-3 left-3 max-w-[165px] pointer-events-none">
          <div className="px-2.5 py-1 rounded bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 text-[11px] text-[#111111] dark:text-zinc-100 shadow-xs">
            <span className="text-zinc-400">الأكتاف: </span>
            <strong className="font-semibold">{fitAnalysis.shoulder}</strong>
          </div>
          <div className="px-2.5 py-1 rounded bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 text-[11px] text-[#111111] dark:text-zinc-100 shadow-xs">
            <span className="text-zinc-400">الصدر: </span>
            <strong className="font-semibold">{fitAnalysis.chest}</strong>
          </div>
          <div className="px-2.5 py-1 rounded bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 text-[11px] text-[#111111] dark:text-zinc-100 shadow-xs">
            <span className="text-zinc-400">الطول: </span>
            <strong className="font-semibold">{fitAnalysis.length}</strong>
          </div>
        </div>

        {/* Bottom-Right Proportion Indicator */}
        <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/80 text-white text-[11px] font-medium inline-flex items-center gap-1.5 pointer-events-none">
          <ScanLine className="w-3.5 h-3.5 text-[#C8102E]" />
          <span>
            محاكاة: {heightBand.cm} سم · {weightBand.kg} كجم
          </span>
        </div>
      </div>

      {/* Fit Verdict & Quick Actions Bar */}
      <div className="p-3.5 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
        <div className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
          <Sparkles className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
          <p>{fitAnalysis.summary}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {selectedSize !== idealSize ? (
            <button
              type="button"
              onClick={() => onSelectSize(idealSize)}
              className="px-3 py-1.5 rounded-md bg-[#C8102E] hover:bg-[#9E0B22] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>جرّب المقاس المقترح ({idealSize})</span>
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>أنت حالياً على أنسب مقاس ({idealSize})</span>
            </span>
          )}

          <button
            type="button"
            onClick={onOpenStandalonePiece}
            className="px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 hover:border-[#C8102E] text-xs font-semibold text-[#111111] dark:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>عرض القطعة لوحدها</span>
          </button>
        </div>
      </div>
    </div>
  );
}
