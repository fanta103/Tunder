---
Task ID: 1
Agent: Main
Task: Fix hero carousel duplicate images, integrate videos, replace admin gear icon

Work Log:
- Analyzed hero-carousel.tsx: found productImages was cycling through rawImages causing duplicates
- Changed image collection logic to use Set<string> for URL deduplication
- Added productVideos field to CarouselSlide interface
- Updated slide builder to collect unique images AND videos from product media (type: "image" | "video")
- Updated right column rendering: when videos exist, they replace the middle/center cards with auto-play muted <video> elements
- Added "Vidéo" badge overlay on video cards with play icon
- Replaced navbar Settings gear button from onClick={setAdminOpen(true)} to <a href="https://thunder3d.vercel.app/admin" target="_blank">
- Build completed successfully with no errors

Stage Summary:
- Hero carousel now uses only unique images (no duplicates across categories)
- Videos from product media are automatically detected and displayed in overlapping card layout
- Admin gear icon now opens https://thunder3d.vercel.app/admin in new tab instead of inline Sheet
