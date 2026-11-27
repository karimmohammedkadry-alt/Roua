import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, ChevronUp, Ruler } from 'lucide-react';
import { SIZE_GUIDE_ROWS } from '../data/products';

export function BrandStory() {
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  return (
    <section
      id="story"
      className="bg-[#FAFAFA] dark:bg-zinc-900/60 border-y border-zinc-200 dark:border-zinc-800 py-14 lg:py-20 transition-colors duration-200"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Editorial Identity Statement */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-5"
          >
            <p className="text-xs font-medium text-[#C8102E]">
              فلسفة التصميم · صنع في مصر
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#111111] dark:text-white leading-snug [text-wrap:balance]">
              هوية مصرية بتمزج الحرف العربي مع خطوط الشارع العصري
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
              في «رؤية» اخترنا الأبيض النقي والأحمر القرمزي عشان يكونوا علامة مميزة لكل قطعة. قصاتنا مصممة في القاهرة بخامات قطن مصري صافي تناسب ذوقنا اليومي وتعيش معاك سنين.
            </p>

            <div className="pt-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowSizeGuide((prev) => !prev)}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-[#111111] dark:text-zinc-100 text-sm font-semibold border border-zinc-300 dark:border-zinc-700 rounded-md transition-colors cursor-pointer"
              >
                <Ruler className="w-4 h-4 text-[#C8102E]" />
                <span>جدول المقاسات بالسنتيمتر</span>
                {showSizeGuide ? (
                  <ChevronUp className="w-4 h-4 text-zinc-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-zinc-500" />
                )}
              </motion.button>
            </div>
          </motion.div>

          {/* 3 Craftsmanship Pillars */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 rounded-lg px-6 sm:px-8 transition-colors duration-200"
          >
            <div className="py-6 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
              <span className="text-sm font-semibold text-[#C8102E] tabular-nums shrink-0">
                01.
              </span>
              <div>
                <h3 className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  قطن مصري تقيل يعيش معاك
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  بنستخدم أقطان مصرية بوزن من 300 لـ 420 جم/م²، يعني القطعة ماسكة نفسها ومبتوبرش ولا بتفقد شكلها بعد الغسيل.
                </p>
              </div>
            </div>

            <div className="py-6 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
              <span className="text-sm font-semibold text-[#C8102E] tabular-nums shrink-0">
                02.
              </span>
              <div>
                <h3 className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  تطريز وحروفية عربية أصلية
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  كل تصميم على قطع رؤية مرسوم مخصوص بأسلوب خطي حديث بعيد عن التقليد، وبيبرز جمال الحرف العربي بشكل راقي.
                </p>
              </div>
            </div>

            <div className="py-6 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
              <span className="text-sm font-semibold text-[#C8102E] tabular-nums shrink-0">
                03.
              </span>
              <div>
                <h3 className="font-display font-semibold text-base text-[#111111] dark:text-white">
                  تقفيل يدوي وإصدارات محدودة
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  كل قطعة بتتراجع يدوياً قبل التغليف عشان نضمن نظافة الخياطة وثبات درجات الأحمر القرمزي والأبيض العاجي.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Expandable Size Guide Table */}
        {showSizeGuide && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-8 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 overflow-x-auto"
          >
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="font-display font-semibold text-base text-[#111111] dark:text-white">
                جدول مقاسات رؤية (قصة مريحة — Relaxed Fit)
              </h3>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                كل المقاسات بالسنتيمتر (سم)
              </span>
            </div>
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-4 text-start font-medium">المقاس</th>
                  <th className="py-3 px-4 text-start font-medium">محيط الصدر</th>
                  <th className="py-3 px-4 text-start font-medium">عرض الكتف</th>
                  <th className="py-3 px-4 text-start font-medium">الطول الكلي</th>
                  <th className="py-3 px-4 text-start font-medium">الوزن المقترح</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 tabular-nums">
                {SIZE_GUIDE_ROWS.map((row) => (
                  <tr key={row.size} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                    <td className="py-3 px-4 font-bold text-[#C8102E]">{row.size}</td>
                    <td className="py-3 px-4 text-[#111111] dark:text-zinc-200">{row.chest}</td>
                    <td className="py-3 px-4 text-[#111111] dark:text-zinc-200">{row.shoulder}</td>
                    <td className="py-3 px-4 text-[#111111] dark:text-zinc-200">{row.length}</td>
                    <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400">{row.weightRange}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </div>
    </section>
  );
}
