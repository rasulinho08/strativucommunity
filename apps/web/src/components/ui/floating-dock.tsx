'use client';
/**
 * Floating Dock from Aceternity UI. Note: use position fixed according to your needs.
 * Desktop navbar is better positioned at the bottom. Mobile navbar at bottom right.
 *
 * Local changes (Tailwind classes, timings and springs are the source's):
 *  - our `cn` helper
 *  - links have accessible names, open external URLs in a new tab, and show the tooltip on
 *    keyboard focus too; the mobile toggle has a label and aria-expanded
 *  - reduced motion: no magnification and no entrance movement (the source had no handling)
 */

import { IconLayoutNavbarCollapse } from '@tabler/icons-react';
import {
  AnimatePresence,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { useRef, useState } from 'react';
import { cn } from '@/lib/cn';

interface DockItem {
  title: string;
  icon: React.ReactNode;
  href: string;
}

/** Attributes for links that leave the site. */
function linkTarget(href: string) {
  return href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {};
}

export const FloatingDock = ({
  items,
  desktopClassName,
  mobileClassName,
  toggleLabel,
  linkSuffix,
}: {
  items: DockItem[];
  desktopClassName?: string;
  mobileClassName?: string;
  /** Accessible name of the mobile open/close button. */
  toggleLabel: string;
  /** Appended to each link's accessible name, e.g. "(opens in a new tab)". */
  linkSuffix?: string;
}) => {
  const names = (title: string) => (linkSuffix ? `${title} ${linkSuffix}` : title);
  return (
    <MotionConfig reducedMotion="user">
      <FloatingDockDesktop items={items} className={desktopClassName} names={names} />
      <FloatingDockMobile
        items={items}
        className={mobileClassName}
        names={names}
        toggleLabel={toggleLabel}
      />
    </MotionConfig>
  );
};

const FloatingDockMobile = ({
  items,
  className,
  names,
  toggleLabel,
}: {
  items: DockItem[];
  className?: string;
  names: (title: string) => string;
  toggleLabel: string;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={cn('relative block md:hidden', className)}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            layoutId="nav"
            className="absolute inset-x-0 bottom-full mb-2 flex flex-col gap-2"
          >
            {items.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: 10,
                  transition: {
                    delay: idx * 0.05,
                  },
                }}
                transition={{ delay: (items.length - 1 - idx) * 0.05 }}
              >
                <a
                  href={item.href}
                  key={item.title}
                  aria-label={names(item.title)}
                  {...linkTarget(item.href)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 dark:bg-neutral-900"
                >
                  <div className="h-4 w-4">{item.icon}</div>
                </a>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={toggleLabel}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 dark:bg-neutral-800"
      >
        <IconLayoutNavbarCollapse className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
      </button>
    </div>
  );
};

const FloatingDockDesktop = ({
  items,
  className,
  names,
}: {
  items: DockItem[];
  className?: string;
  names: (title: string) => string;
}) => {
  const mouseX = useMotionValue(Infinity);
  return (
    <motion.div
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={cn(
        'mx-auto hidden h-16 items-end gap-4 rounded-2xl bg-gray-50 px-4 pb-3 md:flex dark:bg-neutral-900',
        className,
      )}
    >
      {items.map((item) => (
        <IconContainer mouseX={mouseX} key={item.title} {...item} name={names(item.title)} />
      ))}
    </motion.div>
  );
};

function IconContainer({
  mouseX,
  title,
  icon,
  href,
  name,
}: DockItem & { mouseX: MotionValue; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };

    return val - bounds.x - bounds.width / 2;
  });

  const widthTransform = useTransform(distance, [-150, 0, 150], [40, 80, 40]);
  const heightTransform = useTransform(distance, [-150, 0, 150], [40, 80, 40]);

  const widthTransformIcon = useTransform(distance, [-150, 0, 150], [20, 40, 20]);
  const heightTransformIcon = useTransform(distance, [-150, 0, 150], [20, 40, 20]);

  const width = useSpring(widthTransform, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });
  const height = useSpring(heightTransform, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });

  const widthIcon = useSpring(widthTransformIcon, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });
  const heightIcon = useSpring(heightTransformIcon, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });

  const [hovered, setHovered] = useState(false);

  return (
    <a
      href={href}
      aria-label={name}
      {...linkTarget(href)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="rounded-full"
    >
      <motion.div
        ref={ref}
        style={reduceMotion ? { width: 40, height: 40 } : { width, height }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative flex aspect-square items-center justify-center rounded-full bg-gray-200 dark:bg-neutral-800"
      >
        <AnimatePresence>
          {hovered && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, y: 10, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 2, x: '-50%' }}
              className="absolute -top-8 left-1/2 w-fit rounded-md border border-gray-200 bg-gray-100 px-2 py-0.5 text-xs whitespace-pre text-neutral-700 dark:border-neutral-900 dark:bg-neutral-800 dark:text-white"
            >
              {title}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div
          style={
            reduceMotion ? { width: 20, height: 20 } : { width: widthIcon, height: heightIcon }
          }
          className="flex items-center justify-center"
        >
          {icon}
        </motion.div>
      </motion.div>
    </a>
  );
}
