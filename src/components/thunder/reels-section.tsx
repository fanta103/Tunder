'use client';

import { Play } from 'lucide-react';
import { useSiteData } from '@/lib/use-data';
import { motion } from 'framer-motion';
import { useMemo } from 'react';

interface Reel {
  img: string;
  title: string;
}

export function ReelsSection() {
  const { products, isLoading } = useSiteData();

  // Auto-generate reels from product media
  const reels = useMemo<Reel[]>(() => {
    const reelItems: Reel[] = [];
    products.forEach((product) => {
      // Use the first media image for each product as a reel
      if (product.media.length > 0) {
        reelItems.push({
          img: product.media[0].url,
          title: product.name,
        });
      }
      // Also add subsequent media as additional reels
      product.media.slice(1).forEach((m) => {
        if (m.type === 'image') {
          reelItems.push({
            img: m.url,
            title: product.name,
          });
        }
      });
    });
    return reelItems;
  }, [products]);

  if (isLoading || reels.length === 0) return null;

  return (
    <section id="reels" className="py-6 sm:py-8">
      <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
        <div className="h-5 w-1 sm:h-6 sm:w-1 rounded-full bg-thunder-accent" />
        <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">Reels</h2>
        <span className="text-[10px] sm:text-xs text-thunder-dimmed bg-thunder-accent/10 text-thunder-accent px-1.5 sm:px-2 py-0.5 rounded-full">
          Vidéos
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
        {reels.map((reel, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: Math.min(i * 0.05, 0.5) }}
            className="group relative aspect-[9/16] rounded-lg sm:rounded-xl overflow-hidden bg-card cursor-pointer"
          >
            <img
              src={reel.img}
              alt={reel.title}
              className="h-full w-full object-cover product-img-zoom"
              loading="lazy"
            />
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

            {/* Play button */}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-thunder-accent/80 flex items-center justify-center shadow-lg">
                <Play className="h-3 w-3 sm:h-5 sm:w-5 text-white ml-0.5" />
              </div>
            </div>

            {/* Title */}
            <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-3">
              <p className="text-[10px] sm:text-sm font-medium text-white truncate">{reel.title}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
