# My Shop

A complete online shop: a client-facing storefront and a professional admin dashboard where
everything — products, prices, images, copy, colours, delivery fees, payment methods and the
administrator list — is editable without touching code.

Built with **React 19 + TypeScript + Vite + Tailwind CSS v4** on **Firebase** (Auth, Firestore,
Storage, Hosting).

---

## What is in the box

### Storefront (`/`)

| Page | Route | What it does |
| --- | --- | --- |
| Home | `/` | Rotating hero, trust badges, category tiles, featured / new / best-seller rows, two promo banners, testimonials, newsletter. Every block can be reordered, re-worded or switched off from the dashboard. |
| Shop | `/shop` | Search, category filter, price slider, on-sale / in-stock filters, five sort orders. |
| Product | `/product/:slug` | Gallery, variants (size, colour…), stock state, quantity picker, add-to-bag, buy-now, related products. |
| Categories | `/categories` | Every category with a live product count. |
| Bag & checkout | `/cart`, `/checkout` | Persistent cart, free-delivery progress bar, discount codes, delivery + tax maths, guest checkout. |
| Order confirmation | `/order/:id` | Printable receipt with the order reference. |
| About / Contact | `/about`, `/contact` | Contact form writing straight into the dashboard inbox, plus an optional embedded map. |

### Dashboard (`/admin`)

| Screen | What an administrator can do |
| --- | --- |
| **Dashboard** | Revenue, orders, products and customers at a glance, a 14-day sales chart, low-stock and unread-message alerts. |
| **Products** | Create, edit, duplicate, publish, archive and delete. Images by drag-and-drop upload or URL, variants, tags, cost/margin, stock, home-page placement. Bulk publish / feature / delete. |
| **Categories** | Create, edit, reorder, feature, delete. Renaming a category updates every product that uses it. |
| **Inventory** | Spreadsheet-style stock editing across the whole catalogue, saved in one batch. |
| **Orders** | Live order feed, full detail drawer, status and payment changes, internal notes, CSV export. Confirming an order subtracts its items from stock. |
| **Customers** | Everyone who ever ordered, with lifetime spend, VIP flag and CSV export. Newsletter list included. |
| **Discounts** | Percentage or fixed-amount codes with minimum spend, usage limit and expiry. |
| **Inbox** | Messages from the contact form, read state, one-click reply. |
| **Home builder** | Reorder or hide any home-page section; edit every headline, image and button on the page. |
| **Store settings** | Name, logo, currency, brand colours, corner radius, typeface, announcement bar, delivery fees, tax, payment methods, contact details, social links, footer columns, SEO and maintenance mode. |
| **Team & access** | Add any Google account as an administrator, set their role, suspend or remove them, and read the audit trail. |

---

## Access model

The shop is a **marketplace**: one owner, many sellers.

| | Owner (`techubwenge@gmail.com`) | Admin | Seller |
| --- | --- | --- | --- |
| Sees every seller's products and data | yes | yes | **no — only their own** |
| Add / edit / delete products | any | any | own only |
| Promotions | any | any | own only |
| Orders | all, and changes status | all | reads orders containing their items |
| Customers, inbox, subscribers | yes | yes | no |
| Categories, home page, store settings | yes | yes | no |
| Payment details (the MoMo pay code) | yes | yes | no |
| Add or remove sellers | yes | no | no |

A seller fills in their own name, shop name, phone and logo under **My shop**. That shop name is
stamped onto every product they list and shown to shoppers as "Sold by …".

**All payments go to the platform's MoMo pay code**, never to a seller's own number — payment
settings are owner-only, and a seller account cannot reach them. The owner sees every order and
settles with each seller.

This is enforced in `firestore.rules`, not just in the interface. A seller may only create a row
stamped with their own e-mail address, may only change rows already stamped with it, and cannot
promote themselves or lift their own suspension. Run the tests:

```bash
npm run test:rules      # 33 checks against the Firestore emulator
```

The suite covers the attacks that matter: editing another seller's product, re-stamping someone
else's listing to steal it, reading another seller's orders, reading the customer list, changing
the payment settings, and a suspended seller trying to reinstate themselves.

### Sign-in



* Sign-in is **Google only** — no passwords are ever stored or shared.
* The bootstrap owner is **`techubwenge@gmail.com`**. On its first sign-in the account is created
  automatically, so the dashboard works against a completely empty database.
* The owner can grant access to any other Google account from **Dashboard → Team & access**. That
  person then just clicks *Continue with Google* and they are in.
* Roles: `owner` (everything, including managing the team), `admin` (everything except the team),
  `staff` (day-to-day work). The bootstrap owner can never be suspended or deleted, so the shop
  cannot be locked out.
* The same rules are enforced server-side in `firestore.rules` and `storage.rules`, not just in the
  UI.

---

## Running it locally

```bash
npm install
cp .env.example .env      # already filled in with the my-shop-84749 project
npm run dev               # http://localhost:3000
```

Other scripts:

```bash
npm run lint              # TypeScript type-check
npm run build             # production build into dist/
npm run preview           # serve the production build
```

Starting from an empty catalogue? Open **Dashboard → Products** and press
**Load demo catalogue** for eight sample products across four categories, then edit or delete them.

---

## Firebase setup (one time)

1. **Authentication → Sign-in method** → enable **Google**.
2. **Authentication → Settings → Authorised domains** → add the domain you deploy to
   (`localhost` is allowed by default).
3. **Firestore Database** → create the database in production mode.
4. **Storage** → create the default bucket (needed for image uploads).
5. Deploy the rules that ship with this repo:

   ```bash
   npx firebase-tools deploy --only firestore:rules,storage --project my-shop-84749
   ```

6. Sign in at `/admin` with `techubwenge@gmail.com` — the owner record is created for you.

> The Firebase web keys in `.env.example` are public client identifiers, not secrets. Access is
> controlled entirely by the security rules in this repository.

---

## GitHub environment configuration

`.github/workflows/deploy.yml` builds on every push to `main` and reads its configuration from the
**`production`** GitHub Environment.

Create it under **Settings → Environments → New environment → `production`**, then add these
**environment secrets**:

| Secret | Value |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `AIzaSyCRD4Lni_kp2ndrcjxQA_vPbhAFPvA2J-c` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `my-shop-84749.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `my-shop-84749` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `my-shop-84749.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `627398185087` |
| `VITE_FIREBASE_APP_ID` | `1:627398185087:web:182804c7a7ee2aaee16f4a` |
| `VITE_FIREBASE_MEASUREMENT_ID` | `G-2HHKEENZ84` |
| `VITE_OWNER_EMAIL` | `techubwenge@gmail.com` |
| `FIREBASE_SERVICE_ACCOUNT` | *(optional)* the JSON key of a service account with the **Firebase Hosting Admin** role — deployment is skipped until this exists |

---

## Troubleshooting

**`Uncaught FirebaseError: Firebase: Error (auth/invalid-api-key)`**

The build was handed a *blank* `VITE_FIREBASE_API_KEY`. This happens when a CI job references a
secret that has not been created yet — GitHub substitutes an empty string, not nothing at all.

The app now treats a blank value as "not set" and falls back to the committed project config, so
this should no longer break the site. If you still see it, the key itself is wrong: check
**Firebase console → Project settings → General → Your apps → SDK setup and configuration**, and
make sure the value starts with `AIza`.

**Still seeing `auth/invalid-api-key` after a fix?** You are almost certainly looking at an old
bundle. Check which build is live before debugging anything else:

```js
// in the browser console, on the deployed site
window.myShopBuild        // → "7ffe625 · 2026-09-10 09:21Z"
```

The same string is printed to the console on load and shown in small type at the bottom of
`/admin`. If the commit does not match what you deployed, the site was not rebuilt — or the browser
is holding a cached `index.html`. Force a clean reload with **Ctrl/Cmd + Shift + R**, or open the
site in a private window.

Asset filenames are content-hashed (`index-Dba53Z7g.js`), so identical filenames across two page
loads means identical code. Different code can never produce the same filename.

**`Uncaught (in promise) Error: Could not establish connection` / `localhost/getjson.php`**

Not your site — that is a browser extension talking to itself. Confirm by opening the shop in an
incognito window with extensions disabled.

**`auth/unauthorized-domain` when signing in**

Add the domain you are serving from under **Firebase console → Authentication → Settings →
Authorised domains**.

---

## Data model

| Collection | Purpose | Who can read | Who can write |
| --- | --- | --- | --- |
| `products` | The catalogue | everyone | admins |
| `categories` | Product groups | everyone | admins |
| `settings/store` | The entire storefront configuration | everyone | admins |
| `coupons` | Discount codes | everyone | admins |
| `orders` | Placed orders | admins, and the buyer if signed in | anyone may create; admins may change |
| `customers` | Contact details captured at checkout | admins | upserted at checkout |
| `messages` | Contact-form inbox | admins | anyone may create |
| `subscribers` | Newsletter e-mails | admins | anyone may create |
| `admins/{email}` | The administrator roster | admins (and your own record) | owners only |
| `activity` | Audit trail | admins | admins |

---

## Project layout

```
src/
  components/     Navbar, Footer, ProductCard, CartDrawer, HomeSections, ImageInput, ui primitives
  context/        Auth, Store (settings + catalogue), Cart, Toast
  hooks/          useAdminData (one set of dashboard listeners), useSettingsDraft
  lib/            firebase, types, defaults, utils, upload, activity
  pages/          Storefront pages
  pages/admin/    Dashboard screens
  data/seed.ts    Optional demo catalogue
```

The dashboard is code-split — a shopper never downloads it.

## Virtual try-on (`/try-on`, flag `VITE_FEATURE_TRY_ON=true`)

Live camera fitting: pose-based size verdict and a real-time garment overlay, on-device (MediaPipe). Embeddable on any site with `public/try-on-embed.js`. Garment images are read through `api/img.mjs` (same-origin proxy).

Roadmap: replace the 2D overlay with a 3D garment (three.js + GLB per product, free tool chain) that turns with the person. Full design, phases and acceptance criteria: `src/features/try-on/README.md`.
## 3D showroom (`/showroom`, flag `VITE_FEATURE_SHOWROOM=true`)

Walk-through virtual store like the Nike reference video: one clothes rail, tabs = Store + one per category, drag/scroll to walk, tap a garment to bring it close and turn it, pick size, add to cart. Code: `src/features/showroom/`.
Rail shows the GLB in `Product.model3d`. A product without a GLB is shown as a flat photo plane and counted in the "without 3D model" badge. Rule for sellers: every clothing product needs a GLB (see `ml/progress.md`, showroom track). GLBs from `ml/tools/garment_to_glb_inflate.py` are y-up (no flip); add `?flip=1` only for a GLB that appears upside down. Front+back pairs (consecutive photos in `ml/data/test`) become ONE two-sided GLB each: `python ml/tools/batch_pairs.py` (hanger removed, back photo on the back face, smooth Delaunay edges). Older per-photo test: `python ml/tools/batch_garments.py` scores every photo in `ml/data/test`, writes cutouts + `_sheet.jpg` to `ml/data/cutouts/`, builds GLBs for the best into `public/showroom/` (git-excluded) and open `/showroom?local=1`.

### 2D showroom (`/showroom2d`, same flag)
Same rail idea in plain DOM, no three.js: front photo cut-outs hang from the rail, tap to bring one forward, tap again (or "Show back") to flip to the back photo. Shop products use `images[0]` as front and `images[1]` as back when present. Local test: `python ml/tools/batch_pairs.py` then `/showroom2d?local=1` (manifest now has `back`).

### Gemini styling (`ml/tools/gemini_style.py`)
Restyles each raw phone cut-out into a ghost-mannequin studio shot (wrinkle-free, white background removed again) through the Gemini image API, front and back, and points `manifest.json` at the styled PNGs. Needs `GEMINI_API_KEY` (env or `.env.local`, no `VITE_` prefix). Default run does 2 garments; `--all` does everything; `--revert` restores the raw cut-outs. It prints a colour-drift warning and writes `ml/data/styled/_compare.jpg` (raw vs styled). Always compare before publishing: a generator can change prints, lettering or colour, which is a wrong product for the buyer. For real shop products, upload the approved styled PNGs as the product images.

### Gemini styling without an API key
`.\tools\gemini-prompts.ps1` walks the garments one by one: copies the prompt to the clipboard and opens the white-background photo to attach in the Gemini app (front prompt with the front photo, back prompt with back + front). Save each result as `ml/data/styled/in/gNN_f.png` and `gNN_b.png`, then `python ml/tools/styled_import.py` removes the background, checks colour drift and points `manifest.json` at the styled images (raw ones are kept as `image_raw`/`back_raw`). Garment descriptions are written by hand in the script for the 13 current pairs; edit them when the photo set changes.

### Cloth-physics showroom (`/showroomfx`, same flag; "Store view" in the nav)
Cut-outs hang from a drawn hanger on the rail and move: wind sway, push with the pointer/finger, drag-scroll makes them drift, tap = bring forward, tap again = flip to the back photo (`images[1]`), "Float" toggle = no rail, garments bob in the air. One WebGL canvas for the whole rail. Each garment is a 12x16 point sheet (springs back to the photo shape, neighbours keep spacing, fold shading from stretch/tilt). It is a game-style approximation tuned by eye, not real fabric simulation. The old static rail stays at `/showroom2d`. Gemini images: copy the image in Gemini, run `.\tools\save-styled.ps1 g01_f` (or `g01_b`), then `python ml\tools\styled_import.py`, then open `/showroomfx?local=1`. Ask Gemini for the ghost-mannequin look with NO hanger: the page draws the hanger.
