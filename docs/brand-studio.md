# DRIX Brand Studio

The Brand Library at `/brand` is being upgraded into a cloud-backed identity workspace.

## Included in this release
- Multiple owner-scoped brand identities with draft, in-review, approved and archived states.
- JSONB identity profiles for colour tokens, typography, brand voice, imagery direction, graphic patterns, logo variants and broadcast settings.
- Private project-media logo/image uploads with signed previews and asset metadata.
- Colour format inspection (HEX, HSL, CMYK) and WCAG text/surface contrast checks.
- Broadcast lower-third and watermark safe-zone preview.
- Brand-linked graphic template records that can be opened in the existing Graphics Template Designer.
- Version snapshots on explicit identity saves.
- JSON brand package, CSS token and print-to-PDF guideline exports.
- One-time migration of legacy `drix_brand_kits_v1` browser data into cloud brand records.

## Database rollout
Apply `supabase/migrations/20261212000100_brand_library_platform.sql` to the intended Supabase project before deploying this UI. The migration adds `brand_kits`, `brand_kit_versions` and `brand_graphic_templates`, enables RLS and restricts records to their owner. Project-linked identities additionally require owner/editor project access.

The migration has been committed as source but has **not** been applied to a live Supabase project in this change. Use the repository's normal Supabase CLI migration workflow after confirming the target project and reviewing the SQL.

## Current boundaries
- Approval states and revision history are functional for the identity owner. Delegated reviewers, invitations and per-member permissions are not yet implemented.
- SVG uploads are intentionally disabled until a server-side SVG sanitization pipeline is added; PNG, JPEG and WebP are accepted.
- The template vault stores brand-linked editable template data and links to the existing Graphics Template Designer. It is not a public marketplace.
- PDF output uses the browser print dialog; choose “Save as PDF”.
- Uploaded source assets remain in the existing private `project-media` bucket and are not deleted by Brand Studio.
