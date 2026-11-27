import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { HERO_CAMPAIGN_IMAGE } from '../data/products';
import { SafeImage } from './SafeImage';

export function Hero() {
  return (
    <section
      id="hero"
      className="bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 transition-colors duration-200"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Editorial Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col justify-between bg-[#FAFAFA] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-7 sm:p-10 transition-colors duration-200"
          >
            <div className="space-y-6">
              <div className="text-xs font-medium text-[#C8102E] tracking-wide">
                براند مصري 100% · الكوليكشن الأول
              </div>

              <h1 className="font-display font-bold text-[#111111] dark:text-white leading-[1.2] text-[clamp(2.1rem,3.6vw,3.35rem)] [text-wrap:balance]">
                شياكة مصرية بروح عربية حديثة
              </h1>

              <p className="text-base text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-[52ch]">
                براند «رؤية» بيجمع بين نقاء الأبيض وجرأة الأحمر القرمزي في قصات عصرية مريحة، معمول من قطن مصري تقيل وتطريز حروفي عربي أصيل.
              </p>
            </div>

            <div className="pt-8 mt-8 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-4">
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                href="#collection"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[44px] bg-[#C8102E] hover:bg-[#9E0B22] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
              >
                <span>اتفرج على الكوليكشن</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </motion.a>

              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                href="#story"
                className="inline-flex items-center justify-center px-5 py-3.5 min-h-[44px] text-sm font-semibold text-[#111111] dark:text-zinc-100 hover:text-[#C8102E] dark:hover:text-[#C8102E] border border-zinc-300 dark:border-zinc-700 hover:border-[#C8102E] bg-white dark:bg-zinc-950 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                حكاية البراند
              </motion.a>
            </div>
          </motion.div>

          {/* Dominant Campaign Visual Anchor */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 relative rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 min-h-[320px] sm:min-h-[420px] lg:min-h-[500px] group"
          >
            <SafeImage
              src={HERO_CAMPAIGN_IMAGE}
              alt="حملة رؤية الأولى للأزياء المصرية باللونين الأحمر القرمزي والأبيض"
              className="w-full h-full object-cover object-center lg:h-full transition-transform duration-700 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-6 sm:p-8 flex items-end justify-between gap-4">
              <div className="text-white">
                <p className="text-xs text-white/80">إصدار شتاء — ربيع · 01</p>
                <p className="text-lg font-display font-semibold mt-1">
                  توازن القرمزي والأبيض في كل تفصيلة
                </p>
              </div>
              <span className="hidden sm:inline-block text-xs font-medium text-white border border-white/40 px-3 py-1.5 rounded">
                6 قطع حصرية
              </span>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column Storefront Assurance Strip */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 grid grid-cols-2 lg:grid-cols-4 border border-zinc-200 dark:border-zinc-800 rounded-lg divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-900 transition-colors duration-200"
        >
          <div className="p-4 sm:p-5">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">الخامة المصرية</p>
            <p className="text-sm font-semibold text-[#111111] dark:text-white mt-1 tabular-nums">
              قطن مصري 300 – 420 جم
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">الشحن لكل المحافظات</p>
            <p className="text-sm font-semibold text-[#111111] dark:text-white mt-1 tabular-nums">
              مجاني فوق 1,500 ج.م
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">طرق الدفع</p>
            <p className="text-sm font-semibold text-[#111111] dark:text-white mt-1">
              عند الاستلام · فيزا · انستاباي
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">ضمان المقاس</p>
            <p className="text-sm font-semibold text-[#111111] dark:text-white mt-1 tabular-nums">
              استبدال مجاني خلال 14 يوم
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
