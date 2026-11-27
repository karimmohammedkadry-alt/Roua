import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RoyaLogo } from './RoyaLogo';

interface SplashLoaderProps {
  onFinish: () => void;
}

export function SplashLoader({ onFinish }: SplashLoaderProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1350);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence onExitComplete={onFinish}>
      {visible && (
        <motion.div
          key="roya-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white dark:bg-zinc-950 px-6"
          aria-label="جاري تحميل متجر رؤية"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center gap-5"
          >
            <RoyaLogo size="lg" />

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                أهلاً بيك في دار رؤية · براند مصري
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                بنجهزلك أحدث قطع الكوليكشن القرمزي والأبيض...
              </p>
            </div>

            {/* Smooth animated loading track */}
            <div className="w-48 h-1 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden mt-1">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full bg-[#C8102E]"
              />
            </div>

            <button
              type="button"
              onClick={() => setVisible(false)}
              className="mt-2 text-xs text-zinc-400 hover:text-[#C8102E] transition-colors cursor-pointer"
            >
              تخطي والدخول مباشرة
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
