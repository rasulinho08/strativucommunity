'use client';

import { motion } from 'motion/react';
import type { CarouselPost } from './BlogCarousel';
import { PostCard } from './PostCard';

/** How each card lies once it has landed, degrees. */
const LIE = [-2, 1.4, -1.2, 2];

/** The latest four posts (large screens): they drop into a row once and then stay put. */
export function BlogDrop({
  posts,
  opensInNewTab,
}: {
  posts: CarouselPost[];
  opensInNewTab: string;
}) {
  return (
    <motion.ul
      initial="above"
      whileInView="landed"
      viewport={{ once: true, amount: 0.35 }}
      className="grid grid-cols-4 gap-6"
    >
      {posts.map((post, i) => (
        <motion.li
          key={post.key}
          variants={{
            above: { y: -260, opacity: 0, rotate: 0 },
            landed: {
              y: 0,
              opacity: 1,
              rotate: LIE[i % LIE.length],
              transition: { duration: 0.8, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] },
            },
          }}
          className="h-[27rem]"
        >
          <PostCard post={post} index={i} opensInNewTab={opensInNewTab} />
        </motion.li>
      ))}
    </motion.ul>
  );
}
