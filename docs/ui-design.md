# UI design guide

> **Change (30 Nov 2026):** there is no landing page. The main page (`/`) is the Now Showing film grid with a search by title. The home-page sections below (hero, visit, the cinema bleed, closing footer, Coming Soon) and the design skill's landing-page gate no longer apply; the colours, type, buttons, seats and the rest still do.

The shared look for every ticket, redesigned with the **tasteskill 2.5** design skill (`design-taste-frontend`). Each ticket's **UI design** section uses the pieces defined here. Terms follow [CONTEXT.md](../CONTEXT.md).

## 1. Kind and deal

- **Kind: place.** People come to the Cinema, so the site follows the skill's *place* rules: real pictures, type and flat colour carry it; the interface is one ground, one ink, hairlines and one button style. No dark theme, gradients, glass, blur, shader effects, carousels, swipe rows, scroll fades or tilt.
- **Trade dealt as:** restaurant (the skill has no cinema trade; an evening venue is the nearest match).
- **The deal** (run with `start.mjs` and `moments.mjs`; never re-chosen by taste):

| Part | Dealt |
|---|---|
| Palette | `green-mat-chocolate`: a warm stone ground, chocolate ink and a deep green accent, so the posters supply the colour and the interface stays quiet, like a lit foyer |
| Type pairing | `zilla`: **Zilla Slab** (display, 400) and **Rethink Sans** (text, 400 and 500) |
| Radius | place: square photographs, posters and cards; 2px buttons and controls |
| Buttons | `block` (48px, 2px radius) |
| Nav | `nav-cards` |
| Footer | `footer-columns` |
| Rhythm | `space` (one ground throughout, sections separated by space) |
| Mark | `stack` (the logo mark beside the Cinema's name) |
| Offer composition | `pair` |
| Place composition | `bleed` |
| Type moment | `address` (the district set large) |
| Moment | `picture-develops` (one large photograph develops once as it comes on screen) |

## 2. Tokens

Kept exactly as `start.mjs css` printed them. Map shadcn/ui's theme variables onto these; add nothing beside them.

```css
:root {
  --p-bg: #e5e1d8; --p-surface: #dad5ca; --p-ink: #2a1d17; --p-muted: #65564c;
  --p-accent: #456f3a; --p-accent-ink: #ffffff; --p-action: #456f3a; --p-action-ink: #ffffff;
  --p-inv-bg: #2a1d17; --p-inv-surface: #352822; --p-inv-ink: #e5e1d8; --p-inv-muted: #9e968e;
  --p-inv-accent: #e5e1d8; --p-inv-accent-ink: #2a1d17; --p-inv-action: #e5e1d8; --p-inv-action-ink: #2a1d17;
  --font-display: "Zilla Slab", Georgia, serif;
  --font-text: "Rethink Sans", system-ui, sans-serif;
  --display-weight: 400;
  --display-tracking: -0.018em;
}
```

- **The interface stays 90–95% neutral.** Colour comes from TMDB posters and backdrops.
- **One accent (green)**, used only for the single primary button in any view, the focus ring, text links, and the Selected Seat state.
- **Hairlines:** 1px of the ink at 12–15%.
- **Error and destructive text:** one ink-red, `#9b2c1f` (7:1 on the ground). It is used for text and field borders only, never as a filled button.
- **Never violet or lavender**, which is why the old purple Premium marker is gone.
- **Contrast:** every text is 4.5:1 or more. Body text is in the ink.
- **No dark sections.** The dealt rhythm is `space` (one ground throughout) and the footer is `footer-columns` on the page ground. The `--p-inv-*` tokens stay unused unless a later deal adds a brand band.

## 3. Type

Google Fonts with `display=swap`, loaded through `next/font`.

| Level | 1440 | 390 |
|---|---|---|
| h1 (hero, page titles) | 48/53 | 32/37 |
| h2 (section heads) | 32/40 | 24/30 |
| Names (Movie titles on cards, Hall names) | 20/28 | 18/26 |
| Sub-line | 20/30 | 18/28 |
| Body, list rows, Seat summaries | 16/26 | 16/26 |
| Small | 14/20 | 14/20 |
| Labels (13/500, sentence case) | 13/16 | 13/16 |

- **Weights:** headlines at 400 in Zilla Slab with tight tracking. Text uses only 400 and 500, never 700.
- **Nothing under 13px.** Lines are at most 62 characters.
- **Letter case:** sentence case everywhere. No tracked capitals and no small caps, so the old "SCREEN" label becomes "Screen".
- **Highlighting:** by size and weight, never by colour. No coloured words.
- **Booking Code:** set in the display face. Prices use tabular figures.

## 4. Layout

- **Width:** the `.wrap` is 1200px wide with a 120px side gutter from 1024px up, and 16px on phones (the skill's place tokens). Left and right content edges are always equal.
- **Grid:** 12 columns with a 24px gap (12px under 640). Everything sits on the column lines.
- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Use 48px from a heading to its content (32px on a phone), and 24px between cards.
- **Heights:** the home page is planned in screens. Each section is one or two screens tall at 1440×900, with its h2 first and top-aligned.
- **Header** (`nav-cards`):
  - Fixed, 72px tall (56px on phones), on an opaque ground with a 1px hairline under it. No blur, shrink or hide.
  - Left: the `stack` mark and the Cinema's name at 20px in the display face.
  - Then four to six one-word nouns at 15px/500: *Movies*, *Visit*, *Bookings* (when signed in), *Admin* (Admins only).
  - Right: one primary button, **Book tickets**, with *Sign in* as a plain word before it.
  - Under 640px: a 44px menu button opens a full-screen sheet with 56px rows.
- **Phone bar** (required on a place): under 640px a fixed bottom bar holds one full-width **Book tickets** button. It is hidden while the hero's button is on screen and on any screen that already shows that action. On the seat map and summary pages it becomes that page's own action (Continue, or Pay and confirm).
- **Footer** (`footer-columns`, on the page ground; the home page adds the closing screen above it, inner pages end in the plain footer row):
  - Columns for Visit, Movies and Account.
  - A legal row with the name, the year, Privacy and Terms.
  - **One credits line:** "Movie data and images from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB", with the TMDB logo in its own colours, plus the photograph credits. There are no captions under any image anywhere else.

## 5. One system

The site has exactly one of each element.

- **Buttons:** `.btn--primary` (filled green, the only filled button in any view) and `.btn--secondary` (1px ink outline), both 48px tall, 16px labels, 24px side padding, 2px radius, at most two in a row, and full width on phones.
  - Labels are always a verb plus an object: *Book tickets*, *Choose seats*, *Pay and confirm*, *Cancel booking*, *Create showtime*.
  - The primary button carries the drawn arrow only where it moves the user forward.
- **Card:** a flat fill one step off the ground (`--p-surface`) or a 1px hairline, with no shadow and square corners. Never a box inside a box.
- **Rows:** `.rows` lists are used for showtimes per Hall, the Seat list in the summary, booking lists and the Admin schedule. Each row closes with its own 1px rule and is 44px tall, or 64px with a second line.
- **Text links:** `.link`, with an underline that draws on hover.
- **Forms:** one recipe everywhere.
  - Fields are 48px tall, with a visible `<label>` above each one (labels 14px, input text 16px).
  - Errors are checked on submit and shown under their own field with `aria-invalid`. The reason names the field and what to type.
  - One status line sits under the button.
  - The button names the action.
  - Never a modal form.
- **shadcn/ui:** kept only for behaviour primitives (AlertDialog, Popover with Calendar, Select, Sheet, Sonner toasts), restyled with the tokens above. Buttons, cards, rows and fields come from the one system, never shadcn's own variants. No tabs, accordions, carousels or swipe rows.

## 6. Pictures

- **Posters** (TMDB, 2:3, square corners) are the Movie's own art.
  - A linked poster sits in an `m-zoom` frame and zooms to 1.03 inside it on hover, while its card lifts 2px.
  - Never overlay words on a poster, and never put a caption under one. The title sits below the poster as the card's name, not as a caption.
- **Backdrops** (TMDB, 16:9) are used full-bleed in heroes with nothing on them. No text, scrim or gradient.
- **Cinema photographs:** there are no real ones yet, so stand-ins of the same kind (a foyer, a hall's seat rows, the projection booth) come from `photos.mjs search`.
  - Each stand-in is listed in the README for later replacement and credited in the one footer line.
  - Never show a stand-in with another cinema's name or logo.
- **Every visual renders at 1440, 1024, 768 and 390.** A missing TMDB image falls back to a flat `--p-surface` frame holding the Movie's title in the display face, never an empty box.

## 7. Motion

The skill's three layers, and nothing else.

1. **Hero entrance:** once on load. The h1 enters line by line, then the sub-line and button, then the picture settles, in about 1.1s.
2. **One dealt moment:** `picture-develops` on the home page's `bleed` photograph of the Cinema's hall. It develops once as it comes on screen, from a faint grey print to full colour, in about 1.6s.
3. **Hover and press:**
   - A linked card lifts 2px and a linked photograph or poster zooms 1.03.
   - Buttons step on hover and press on click, and arrows move 3px.
   - Nav words and links draw their underline.
   - Seats answer the pointer: an Available Seat's outline darkens and the Seat steps up 1px.
   - The transition tokens are `--m-in` 150ms and `--m-out` 120ms, with the curve `cubic-bezier(.2,.8,.2,1)`.

Nothing fades in on scroll and there is no parallax. The one exception is a Seat that was just taken: it pulses once when the map reloads, because it carries information. Under `prefers-reduced-motion` everything stays at rest and remains visible.

## 8. Seats

A Seat is a button: 28px on desktop and 24px on phones, with square corners and a chair-back top bar. It uses the same green as the rest of the site and adds no new colour.

| State | Look |
|---|---|
| Available, Normal | 1px ink outline (40%), ground fill |
| Available, Premium | `--p-surface` fill, 1px ink outline, a 3px ink top bar |
| Selected | Green (`--p-action`) fill, white Seat number |
| Taken | Ink at 15% fill, a small × glyph, not focusable |

- **Colour is never the only signal:** Taken Seats show a ×, Premium Seats have the top bar, and Selected Seats show their number.
- **Labels:** each Seat has an `aria-label`, for example "Row F, seat 7, Premium, 220 baht, available".
- **Tap size:** at 390 the map scrolls sideways inside its own frame, never the page. Every Seat keeps a 44px tap target through its spacing.

## 9. States

- **Loading:** skeleton blocks in `--p-surface`, shaped like the final content: posters, rows, the Seat grid. They don't shimmer.
- **Empty:** one short sentence in the ink plus one action, for example "No showtimes on Tuesday. Pick another date."
- **Errors:** form errors under their field; transient failures in a toast.
- **Focus:** the kit's 2px green ring appears at once and is never hidden under the header. Every control can be reached by keyboard, and the skip link comes first.

## 10. Copy rules

These apply to every page.

- **Headings name things.** The home page's h1 names the Cinema and where it is.
- **Buttons are a verb plus an object.** At most two actions in the hero.
- **Invent nothing.** No reviews, ratings or figures that TMDB or the database don't give.
- **The Cinema's name:** a coined name is searched before use and kept in `names.json`.
- **Location:** only the district is given, never a street number, postcode or phone number in a real format. Contacts go on `.example` addresses.
- **Hours:** opening hours that are assumed rather than given carry `data-assumed`, and nothing says "open now" based on them.

## 11. Checking

The skill's checker and finish gate run against the home page on the dev server, following the skill's step 6:

- **Copy check:** `copy-lint`.
- **Layout check:** `consistency.mjs` and `check.mjs` at 1440, 1024, 820, 768 and 390.
- **Finish gate:** `gate.mjs --start http://localhost:3000/ --kind place`.

The app screens (seat map, booking flow, My Bookings, Admin) are checked by eye against this guide at 1440 and 390.
