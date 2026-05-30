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
    <section id="reels" className="py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-6 w-1 rounded-full bg-thunder-accent" />
        <h2 className="text-xl sm:text-2xl font-bold text-foreground">Reels</h2>
        <span className="text-xs text-thunder-dimmed bg-thunder-accent/10 text-thunder-accent px-2 py-0.5 rounded-full">
          Vidéos
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {reels.map((reel, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: Math.min(i * 0.05, 0.5) }}
            className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-card cursor-pointer"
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
              <div className="h-12 w-12 rounded-full bg-thunder-accent/80 flex items-center justify-center shadow-lg">
                <Play className="h-5 w-5 text-white ml-0.5" />
              </div>
            </div>

            {/* Title */}
            <div className="absolute bottom-0 left-0 right-0 p-3">
              <p className="text-sm font-medium text-white truncate">{reel.title}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
