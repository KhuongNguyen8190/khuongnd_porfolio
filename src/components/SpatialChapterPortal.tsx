import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { type ReactNode, useRef } from 'react';

export type SpatialEntranceMode = 'portal' | 'zoom' | 'glide';

interface SpatialChapterPortalProps {
  mode: SpatialEntranceMode;
  overlapClass?: string;
  children: ReactNode;
}

/**
 * Gracefully transitions the opening of a chapter following a 3D transition stage,
 * using compositor-friendly transforms (subtle elevation + smooth fade) without
 * distorting full-width layouts or lagging against smooth scroll.
 */
export function SpatialChapterPortal({
  mode,
  overlapClass = '-mt-16 sm:-mt-24',
  children,
}: SpatialChapterPortalProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start 95%', 'start 46%'],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.35, 0.85, 1], [0, 0.45, 0.96, 1]);
  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    mode === 'zoom' ? [0.98, 1] : mode === 'portal' ? [0.95, 1] : [0.992, 1],
  );
  const y = useTransform(
    scrollYProgress,
    [0, 1],
    mode === 'glide' ? [32, 0] : mode === 'portal' ? [40, 0] : [22, 0],
  );

  if (prefersReducedMotion) {
    return <div className="relative z-20">{children}</div>;
  }

  return (
    <div ref={wrapperRef} className={`relative z-20 ${overlapClass}`}>
      <motion.div
        style={{
          opacity,
          scale,
          y,
          transformOrigin: 'center 15%',
        }}
        className="will-change-[transform,opacity]"
      >
        {children}
      </motion.div>
    </div>
  );
}
