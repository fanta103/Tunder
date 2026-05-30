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
    text: 'Le renard flexible est incroyable ! La qualité d\'impression est parfaite, les articulations sont fluides. Ma fille l\'adore, elle le manipule sans arrêt. Livraison rapide à Nabeul, je recommande à 100% !',
    product: 'Renard Flexible',
  },
  {
    id: 2,
    name: 'Syrine M.',
    avatar: 'S',
    rating: 5,
    text: 'J\'ai commandé le tableau islamique en calligraphie, le résultat est magnifique ! Un vrai chef-d\'œuvre imprimé en 3D. Le rendu est élégant et moderne, parfait pour mon salon.',
    product: 'Tableau Islamique Calligraphie',
  },
  {
    id: 3,
    name: 'Youssef K.',
    avatar: 'Y',
    rating: 5,
    text: 'Le support pieuvre articulé est trop beau ! Je l\'utilise tous les jours au bureau, tous mes collègues veulent le même. La qualité est au rendez-vous pour le prix.',
    product: 'Support Pieuvre Articulé',
  },
  {
    id: 4,
    name: 'Nour E.',
    avatar: 'N',
    rating: 5,
    text: 'Clicker champignon Mario = addiction garantie ! Le son est satisfaisant et les couleurs sont super. J\'ai pris les 3 couleurs, impossible de s\'arrêter de cliquer !',
    product: 'Clicker Champignon Mario',
  },
  {
    id: 5,
    name: 'Mehdi R.',
    avatar: 'M',
    rating: 5,
    text: 'La tirelire bateau pirate est une œuvre d\'art ! Les détails sont incroyables, la coque, les voiles, tout est parfait. Un cadeau exceptionnel pour mon neveu qui a adoré !',
    product: 'Tirelire Bateau Pirate',
  },
  {
    id: 6,
    name: 'Rania T.',
    avatar: 'R',
    rating: 5,
    text: 'La fleur articulée est un pur bonheur ! Les pétales bougent si doucement, c\'est très relaxant. Parfait comme gadget anti-stress. Le prix est très raisonnable en plus.',
    product: 'Fleur Articulée Jaune',
  },
];

const avatarColors = [
  'bg-thunder-accent/20 text-thunder-accent',
  'bg-green-500/20 text-green-400',
  'bg-amber-500/20 text-amber-400',
  'bg-rose-500/20 text-rose-400',
  'bg-blue-500/20 text-blue-400',
  'bg-purple-500/20 text-purple-400',
];

export function TestimonialsSection() {
  return (
    <section className="py-12">
      {/* Section Header */}
      <div className="text-center mb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
            Nos Clients Parlent de <span className="text-thunder-accent">Nous !</span>
          </h2>
          <p className="text-sm text-thunder-dimmed max-w-lg mx-auto">
            Découvrez ce que nos clients pensent de nos produits 3D. Des avis authentiques de passionnés d&apos;impression 3D à travers la Tunisie.
          </p>
        </motion.div>
      </div>

      {/* Testimonials Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {testimonials.map((testimonial, index) => (
          <motion.div
            key={testimonial.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
            className="relative rounded-xl border border-border bg-card p-5 hover:border-thunder-accent/30 transition-all group"
          >
            {/* Quote icon */}
            <Quote className="absolute top-3 right-3 h-8 w-8 text-thunder-accent/10 group-hover:text-thunder-accent/20 transition-colors" />

            {/* Stars */}
            <div className="flex gap-0.5 mb-3">
              {Array.from({ length: testimonial.rating }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
              ))}
            </div>

            {/* Text */}
            <p className="text-sm text-thunder-dimmed leading-relaxed mb-4">
              &ldquo;{testimonial.text}&rdquo;
            </p>

            {/* Author */}
            <div className="flex items-center gap-3 pt-3 border-t border-border">
              <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${avatarColors[index % avatarColors.length]}`}>
                {testimonial.avatar}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{testimonial.name}</p>
                <p className="text-xs text-thunder-dimmed">{testimonial.product}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
