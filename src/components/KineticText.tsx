import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export type KineticTitleVariant =
  | 'stretch-snap'
  | 'center-fan'
  | 'skew-wave'
  | 'caustic-rise'
  | 'editorial-glide';

export interface KineticScrollTitleProps {
  text: string;
  variant?: KineticTitleVariant;
  className?: string;
  delay?: number;
}

function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * On-scroll character/word choreography ported from Codrops
 * (`OnScrollTypographyAnimations` + `ScrollBlurTypography`).
 * Keeps semantic DOM text accessible while scrubbing graphemes seamlessly.
 */
export function KineticScrollTitle({
  text,
  variant = 'stretch-snap',
  className = '',
  delay = 0,
}: KineticScrollTitleProps) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean), [text]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || prefersReducedMotion) {
      return undefined;
    }

    const chars = el.querySelectorAll<HTMLElement>('[data-kinetic-char]');
    const wordEls = el.querySelectorAll<HTMLElement>('[data-kinetic-word]');
    if (chars.length === 0) {
      return undefined;
    }

    const triggerConfig = {
      trigger: el,
      start: 'top 98%',
      fastScrollEnd: true,
      toggleActions: 'play none none none',
    };

    const ctx = gsap.context(() => {
      if (variant === 'editorial-glide') {
        const targets = wordEls.length > 0 ? wordEls : chars;
        gsap.fromTo(
          targets,
          {
            opacity: 0.35,
            yPercent: 28,
            scale: 0.96,
            filter: 'blur(5px)',
          },
          {
            opacity: 1,
            yPercent: 0,
            scale: 1,
            filter: 'blur(0px)',
            duration: 1.15,
            delay,
            stagger: 0.095,
            ease: 'power2.out',
            clearProps: 'filter,transform',
            scrollTrigger: triggerConfig,
          },
        );
      } else if (variant === 'stretch-snap') {
        gsap.fromTo(
          chars,
          {
            opacity: 0.35,
            yPercent: 32,
            scaleY: 1.28,
            scaleX: 0.88,
            filter: 'blur(5px)',
            transformOrigin: '50% 0%',
          },
          {
            opacity: 1,
            yPercent: 0,
            scaleY: 1,
            scaleX: 1,
            filter: 'blur(0px)',
            duration: 1.08,
            delay,
            stagger: 0.028,
            ease: 'power2.out',
            clearProps: 'filter,transform',
            scrollTrigger: triggerConfig,
          },
        );
      } else if (variant === 'center-fan') {
        gsap.fromTo(
          chars,
          {
            opacity: 0.35,
            x: (i: number, _t: Element, list: Element[]) =>
              (i - list.length / 2) * 6,
            filter: 'blur(5px)',
          },
          {
            opacity: 1,
            x: 0,
            filter: 'blur(0px)',
            duration: 1.12,
            delay,
            stagger: { each: 0.025, from: 'center' },
            ease: 'power2.out',
            clearProps: 'filter,transform',
            scrollTrigger: triggerConfig,
          },
        );
      } else if (variant === 'skew-wave') {
        gsap.fromTo(
          wordEls.length > 0 ? wordEls : chars,
          {
            opacity: 0.35,
            skewX: -8,
            yPercent: 22,
            filter: 'blur(5px)',
          },
          {
            opacity: 1,
            skewX: 0,
            yPercent: 0,
            filter: 'blur(0px)',
            duration: 1.08,
            delay,
            stagger: 0.085,
            ease: 'power2.out',
            clearProps: 'filter,transform',
            scrollTrigger: triggerConfig,
          },
        );
      } else {
        gsap.fromTo(
          chars,
          {
            opacity: 0.35,
            yPercent: 26,
            filter: 'blur(5px)',
          },
          {
            opacity: 1,
            yPercent: 0,
            filter: 'blur(0px)',
            duration: 1.05,
            delay,
            stagger: 0.026,
            ease: 'power2.out',
            clearProps: 'filter,transform',
            scrollTrigger: triggerConfig,
          },
        );
      }
    }, el);

    let active = true;
    document.fonts?.ready.then(() => {
      if (active) {
        ScrollTrigger.refresh();
      }
    });

    return () => {
      active = false;
      ctx.revert();
    };
  }, [text, variant, delay, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span ref={rootRef} aria-label={text} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wIdx) => (
          <span
            key={`${wIdx}-${word}`}
            data-kinetic-word=""
            className="inline-block py-[0.04em] whitespace-nowrap"
          >
            {splitGraphemes(word).map((ch, cIdx) => (
              <span
                key={`${wIdx}-${cIdx}-${ch}`}
                data-kinetic-char=""
                className="inline-block"
              >
                {ch}
              </span>
            ))}
            {wIdx < words.length - 1 ? <span>{'\u00A0'}</span> : null}
          </span>
        ))}
      </span>
    </span>
  );
}

const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>=+*[]';

export interface ScrambleBadgeTextProps {
  text: string;
  trigger?: 'mount' | 'hover';
  className?: string;
}

/**
 * Character glyph-decoding scramble text adapted from
 * `codrops/TextCharacterAnimations` (`cursorScramble.js`).
 */
export function ScrambleBadgeText({
  text,
  trigger = 'mount',
  className = '',
}: ScrambleBadgeTextProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [scrambleState, setScrambleState] = useState<{
    source: string;
    value: string;
  }>(() => ({ source: text, value: text }));
  const rafRef = useRef<number>(0);

  const runScramble = useCallback(() => {
    if (prefersReducedMotion || typeof window === 'undefined') {
      return;
    }

    window.cancelAnimationFrame(rafRef.current);
    const total = text.length;
    const durationMs = Math.min(1350, Math.max(720, total * 32));
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      if (progress >= 1) {
        setScrambleState({ source: text, value: text });
        return;
      }

      const settledCount = Math.floor(progress * total);
      let nextStr = '';
      for (let i = 0; i < total; i += 1) {
        const ch = text[i];
        if (ch === ' ' || ch === '·' || i < settledCount) {
          nextStr += ch;
        } else if (i === settledCount || i === settledCount + 1) {
          const glyphIndex = Math.floor((now * 0.08 + i * 7) % SCRAMBLE_GLYPHS.length);
          nextStr += SCRAMBLE_GLYPHS[glyphIndex];
        } else {
          nextStr += ch;
        }
      }
      setScrambleState({ source: text, value: nextStr });
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [text, prefersReducedMotion]);

  useEffect(() => {
    if (trigger === 'mount' && !prefersReducedMotion) {
      const kick = window.requestAnimationFrame(() => {
        runScramble();
      });
      return () => {
        window.cancelAnimationFrame(kick);
        window.cancelAnimationFrame(rafRef.current);
      };
    }
    return () => {
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [trigger, prefersReducedMotion, runScramble]);

  const display = scrambleState.source === text ? scrambleState.value : text;

  return (
    <span
      onMouseEnter={runScramble}
      className={className}
      aria-label={text}
    >
      {display}
    </span>
  );
}
