'use client';

import { Star, Quote } from 'lucide-react';
import { motion } from 'framer-motion';

interface Testimonial {
  id: number;
  name: string;
  avatar: string;
  rating: number;
  text: string;
  product: string;
}

const testimonials: Testimonial[] = [
  {
    id: 1,
    name: 'Ahmed B.',
    avatar: 'A',
    rating: 5,
    text: 'Wallah le renard flexible hchouma! Qualité mte3 l\'impression 3jbethni bzar, les articulations yemshou mli7. Binti 3jbha barcha, mazlet tlawej bih. Livraison s3iba f Nabeul, n3awenkom 100%!',
    product: 'Renard Flexible',
  },
  {
    id: 2,
    name: 'Syrine M.',
    avatar: 'S',
    rating: 4,
    text: 'Jibt tableau islamique calligraphie, l\'résultat raw3a! Chef-d\'œuvre 3ala 7sab 3d. Rendu chic w moderne, haka mlawem f bit el meida. Ken n9drr ngoul we7d okhr yjini!',
    product: 'Tableau Islamique Calligraphie',
  },
  {
    id: 3,
    name: 'Youssef K.',
    avatar: 'Y',
    rating: 4,
    text: 'Support pieuvre articulé s3iib! N3mlou kol youm f bureau, zouz ml collègues y7ebbou el même. Qualité mawjouda w prix mahouch ghali. Ystahel koll chay!',
    product: 'Support Pieuvre Articulé',
  },
  {
    id: 4,
    name: 'Nour E.',
    avatar: 'N',
    rating: 3,
    text: 'Clicker champignon Mario addiction! Son mte3ou y3jbni w les couleurs zwinin. Jibthom tlawthom thlawth, mat9derch t7ebes! Mais 3lèhach chwaya s8ir 3la 7sabi.',
    product: 'Clicker Champignon Mario',
  },
];

const avatarColors = [
  'bg-thunder-accent/20 text-thunder-accent',
  'bg-green-500/20 text-green-400',
  'bg-amber-500/20 text-amber-400',
  'bg-rose-500/20 text-rose-400',
];

export function TestimonialsSection() {
  return (
    <section className="py-8 sm:py-12">
      {/* Section Header */}
      <div className="text-center mb-8 sm:mb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground mb-2 sm:mb-3">
            Achnouwa <span className="text-thunder-accent">Y9oulou 3lina?</span>
          </h2>
          <p className="text-xs sm:text-sm text-thunder-dimmed max-w-lg mx-auto px-4">
            Avis 7a9i9iyyin m3a clients mte3na. Ye7bbo produits 3D mte3na f tounes kolha.
          </p>
        </motion.div>
      </div>

      {/* Testimonials Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {testimonials.map((testimonial, index) => (
          <motion.div
            key={testimonial.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
            className="relative rounded-xl border border-border bg-card p-4 sm:p-5 hover:border-thunder-accent/30 transition-all group"
          >
            {/* Quote icon */}
            <Quote className="absolute top-3 right-3 h-6 w-6 sm:h-8 sm:w-8 text-thunder-accent/10 group-hover:text-thunder-accent/20 transition-colors" />

            {/* Stars */}
            <div className="flex gap-0.5 mb-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${i < testimonial.rating ? 'fill-amber-400 text-amber-400' : 'fill-none text-thunder-dimmed/30'}`} />
              ))}
            </div>

            {/* Text */}
            <p className="text-xs sm:text-sm text-thunder-dimmed leading-relaxed mb-3 sm:mb-4">
              &ldquo;{testimonial.text}&rdquo;
            </p>

            {/* Author */}
            <div className="flex items-center gap-3 pt-3 border-t border-border">
              <div className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-xs sm:text-sm font-bold ${avatarColors[index % avatarColors.length]}`}>
                {testimonial.avatar}
              </div>
              <div>
                <p className="text-xs sm:text-sm font-semibold text-foreground">{testimonial.name}</p>
                <p className="text-[10px] sm:text-xs text-thunder-dimmed">{testimonial.product}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
