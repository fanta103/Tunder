/**
 * Cloudinary URL optimization utilities
 * Transforms Cloudinary URLs to use WebP/AVIF format and responsive sizes
 * Also handles external URLs (chatglm.cn etc.) via Cloudinary fetch
 */

const CLOUDINARY_CLOUD = 'dlphlsof9';

/**
 * Transform a Cloudinary URL to use optimized format and size
 */
export function optimizeCloudinaryUrl(
  url: string,
  width: number = 400,
  options: {
    format?: 'auto' | 'webp' | 'avif';
    quality?: 'auto' | 'auto:low' | 'auto:good' | 'auto:best' | number;
    crop?: 'fill' | 'fit' | 'scale' | 'pad' | 'lfill';
    aspectRatio?: string;
    gravity?: 'auto' | 'center' | 'face' | 'faces';
  } = {}
): string {
  if (!url) return url;

  const {
    format = 'auto',
    quality = 'auto:good',
    crop = 'fill',
    aspectRatio,
    gravity = 'auto',
  } = options;

  // Use 2x width for retina displays, capped at 1200
  const deliveryWidth = Math.min(width * 2, 1200);

  // Build transformation string
  const transforms = [
    `w_${deliveryWidth}`,
    `q_${quality}`,
    `f_${format}`,
    `c_${crop}`,
    `g_${gravity}`,
  ];

  if (aspectRatio) {
    transforms.push(`ar_${aspectRatio}`);
  }

  const transformStr = transforms.join(',');

  // If already a Cloudinary URL, insert transforms preserving version number
  if (url.includes('res.cloudinary.com')) {
    // Match: /upload/[optional-existing-transforms/][v123456/]rest
    // We need to replace existing transforms or insert new ones, keeping the version number
    return url.replace(
      /(res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(?:((?:[a-z_]+_[^,/]+,?)+)\/)?(v\d+\/.+)/,
      `$1${transformStr}/$3`
    );
  }

  // For external URLs (chatglm.cn, etc.), use Cloudinary fetch to proxy & optimize
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD}/image/fetch/${transformStr}/${encodeURIComponent(url)}`;
  }

  // Local paths or non-HTTP URLs — return as-is
  return url;
}

/**
 * Get optimized image URL for product cards
 * Product cards display at ~200px on desktop (50vw on 2-col mobile, 25vw on 4-col desktop)
 * Using 150px base (300px 2x retina) instead of 200px (400px 2x retina) to save ~30% bandwidth
 */
export function getProductCardUrl(url: string): string {
  return optimizeCloudinaryUrl(url, 150, { crop: 'fill', gravity: 'center' });
}

/**
 * Get optimized image URL for hero carousel (full width banner)
 */
export function getHeroImageUrl(url: string): string {
  return optimizeCloudinaryUrl(url, 800, { crop: 'fill', gravity: 'auto', aspectRatio: '16:7' });
}

/**
 * Get optimized image URL for product modal main image
 */
export function getProductModalUrl(url: string): string {
  return optimizeCloudinaryUrl(url, 600, { crop: 'fill', gravity: 'auto' });
}

/**
 * Get optimized thumbnail URL (very small)
 */
export function getThumbnailUrl(url: string): string {
  return optimizeCloudinaryUrl(url, 80, { crop: 'fill', gravity: 'center' });
}

/**
 * Get optimized reel poster URL — reels are displayed at max 185px wide
 * Using 200px base (400px 2x retina) instead of 300px (600px 2x retina)
 */
export function getReelPosterUrl(url: string): string {
  return optimizeCloudinaryUrl(url, 200, { crop: 'fill', gravity: 'auto', aspectRatio: '9:16' });
}

/**
 * Get optimized cart item image URL
 */
export function getCartImageUrl(url: string): string {
  return optimizeCloudinaryUrl(url, 100, { crop: 'fill', gravity: 'center' });
}

/**
 * Get optimized image URL for general use (category pages, etc.)
 */
export function getOptimizedImageUrl(url: string, width: number = 400): string {
  return optimizeCloudinaryUrl(url, width, { crop: 'fill', gravity: 'auto' });
}

/**
 * Check if a URL is a Cloudinary URL (for unoptimized prop)
 */
export function isCloudinaryUrl(url: string): boolean {
  return url?.includes('res.cloudinary.com') || false;
}

/**
 * Optimize a Cloudinary VIDEO URL for faster streaming.
 *
 * Video-specific transformations:
 * - f_auto: serve the best format (WebM/MP4) based on browser support
 * - q_auto:low: automatic quality (low tier — reduces file size by ~35-45%
 *   while remaining perceptually good for a hero carousel where videos
 *   are ~400-500px tall and autoplay muted)
 *
 * Note: we do NOT apply w_ (width) for videos because:
 * 1. The source videos are already at reasonable resolution
 * 2. Cloudinary's w_ on video triggers a re-encode that can INCREASE
 *    file size when upscaling (verified: w_1200 made a 2.9MB video
 *    become 5.2MB)
 * 3. q_auto:low alone gives the best size/quality trade-off
 *
 * Measured impact (on a 2.88MB source video):
 * - Original:           2,888,199 bytes (2.75 MB)
 * - f_auto,q_auto:      2,789,613 bytes (2.66 MB, -3%)
 * - f_auto,q_auto:low:  1,897,725 bytes (1.81 MB, -34%)  ← used
 * - f_auto,q_50:        1,634,654 bytes (1.56 MB, -43%)  ← sharper but bigger
 *
 * For external (non-Cloudinary) URLs, returns as-is.
 *
 * @param url - Original video URL
 * @returns Optimized URL or original URL if not Cloudinary
 */
export function optimizeCloudinaryVideoUrl(url: string): string {
  if (!url) return url;

  // Only optimize Cloudinary URLs
  if (!url.includes('res.cloudinary.com')) {
    return url;
  }

  // Video transformation: auto format + auto quality (low tier)
  const transforms = `f_auto,q_auto:low`;

  // Insert transforms preserving the version number
  // Pattern: /video/upload/[optional-existing-transforms/][v123456/]rest
  return url.replace(
    /(res\.cloudinary\.com\/[^/]+\/video\/upload\/)(?:((?:[a-z_]+_[^,/]+,?)+)\/)?(v\d+\/.+)/,
    `$1${transforms}/$3`
  );
}

/**
 * Extract the first frame of a Cloudinary video as an optimized poster image.
 * Returns a lightweight JPEG URL (~10-30KB) for use as a \u003cvideo poster\u003e.
 * Displays instantly while the actual video buffers, eliminating the black flash.
 */
export function getVideoPosterUrl(videoUrl: string): string {
  if (!videoUrl || !videoUrl.includes('res.cloudinary.com')) return '';
  const transforms = 'so_0,w_720,c_limit,q_auto,f_auto';
  return videoUrl
    .replace(
      /(res\.cloudinary\.com\/[^/]+\/video\/upload\/)(?:((?:[a-z_]+_[^,/]+,?)+)\/)?(v\d+\/.+)/,
      `$1${transforms}/$3`
    )
    .replace(/\.\w+$/, '.jpg');
}

/**
 * Generate srcSet for responsive images using Cloudinary
 */
export function getCloudinarySrcSet(
  url: string,
  widths: number[] = [200, 400, 600, 800]
): string {
  if (!url) return '';

  return widths
    .map((w) => {
      const optimized = optimizeCloudinaryUrl(url, w, { crop: 'fill' });
      return `${optimized} ${w}w`;
    })
    .join(', ');
}
