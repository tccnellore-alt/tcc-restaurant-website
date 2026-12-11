# TCC Menu Redesign V1

This branch is an isolated experiment for the customer-facing menu experience.

## Scope
- Premium forest-green, sage and warm-cream visual direction aligned with TCC.
- Clearer menu introduction and shortcuts to customer favourites and combos.
- Category navigation with item counts, clearer subcategory navigation and a search clear action.
- Consistent product-card sizing, photography treatment, bestseller/special labels and availability presentation.
- Dedicated responsive combo-card layouts, including weekly specials and existing combo choices.
- Keyboard focus states and reduced-motion support.

## Ordering and data safety
The redesign is a presentation layer. The existing menu catalogue, product prices, product photo mapping, add-on selection, cart, combo configuration, checkout, order submission, order history and live availability integrations remain authoritative and are not reimplemented here.

Do not hardcode availability or replace the existing cart/order handlers. Favourites are resolved against the actual menu DOM so their names, photos, prices and add actions stay connected to the existing product cards.

## Preview and production boundary
- Work branch: `menu-redesign-v1`
- Production branch remains: `main`
- Cloudflare preview branch allow-list includes this branch only for preview deployments.
- No production deployment, merge or main-branch edit is authorized by this work.

## QA checklist before approval
- Verify desktop and mobile layout, especially sticky category navigation and combo cards.
- Test all six main categories and food subcategory jumps.
- Search for products across categories and clear the search.
- Test product add, quantity changes, add-ons, notes, cart, dine-in/takeaway and checkout.
- Test combo selection and variant choices.
- Confirm sold-out states update from the live availability endpoint.
- Confirm menu assets load and no console errors occur.
