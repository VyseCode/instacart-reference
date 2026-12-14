# Cartly — Design Anatomy (Instacart-inspired, fictional brand)

## Reference anatomy observed (Instacart web)
- **Green header** (~64px): logo left, delivery address pill, large centered search pill, account + cart button right. Sticky, white text on green (#0AAD0A family). Cart button shows item count badge.
- **Home**: "Stores near you" grid of store cards (logo tile, name, delivery fee, minimum, hours, rating). Category chips row. Hero promo strip.
- **Storefront**: store banner, left aisle nav (sticky), product grid 4-6 cols, product cards with image, price, unit price, Add button / stepper, deal badges (red % off).
- **Cart drawer**: right slide-over (~400px), store name, line items with steppers, substitution note, subtotal, checkout CTA.
- **Checkout**: sections for address, delivery window grid, tip pills, payment (test cards), order summary with fees.
- **Orders**: list cards with status pill; detail with timeline (Shopping → Delivering → Delivered), items, rate stars.

## Cartly tokens (CSS vars in app/globals.css)
- --accent: #0AAD0A (Cartly green), --accent-hover: #078A08, --accent-soft: #E6F7E6
- --bg-app: #FFFFFF, --bg-panel: #F6F6F6, --bg-hover: #EEEEEE, --bg-input: #F6F6F6
- --text-primary: #343434, --text-secondary: #5A5A5A, --text-muted: #8A8A8A
- --border-subtle: #E5E5E5, --danger: #C1272D (deal red), --success: #0AAD0A, --star: #F5A623
- Radii: sm 6px, md 12px, lg 18px, pill 999px. Font: system sans stack (Helvetica/Arial) — closest open match to Instacart's sans.
- Spacing base 4px. Header 64px. Card radius 12px. Drawer 400px desktop, full-width mobile.

## Iconography
Inline SVG 24px grid, 1.8px stroke, rounded caps, currentColor. No emoji as UI icons. No copied logos — Cartly mark is a simple geometric cart SVG.

## Product images
CSS gradient placeholders (hue pairs per product) with label pill — no photos, no copied assets.

## Micro-interactions
Hover: one token-step bg shift. Add→stepper morph on cards. Drawer slide 200ms ease-out. Toast bottom-center. prefers-reduced-motion respected.
