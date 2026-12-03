# Gallery display matrix

Every display option of the gallery block (`blocks/gallery/block.json`) and the
`[profotograaf_gallery]` shortcode, where it takes effect and which
combinations need testing. Use it to decide which layer a display bug belongs
to and which E2E case covers it.

## How a gallery reaches the page

1. **Plugin markup.** `Gallery_Renderer::render()` writes one `div` with
   `data-profotograaf-gallery`, `data-layout` and one `data-*` attribute per
   option that has a value. Inside it sits the declarative shadow root the
   server draws (`Server_Gallery`), the fallback link to the gallery on
   Profotograaf and a `noscript` note. The block's own supports (alignment,
   colour, typography, border, spacing, anchor, class) reach the same `div`
   through `get_block_wrapper_attributes()`.
2. **CSS vars.** `Reserved_Space` adds `--pf-ar`, `--pf-ar-t` and `--pf-ar-m`
   to that `div` and a `style` element that turns them into an `aspect-ratio`
   on the `div`'s `::before`. The `div` is a CSS container, and the ratio
   changes at the container's width of 900px and below and 600px and below,
   the same widths embed.js uses (a viewport media query stands in for
   browsers without container queries). A theme column of 650px on a wide
   screen therefore holds the tablet ratio. The space is held until embed.js
   has drawn the gallery, and is released after 8 seconds when nothing is
   drawn. A gallery the server drew already holds its own height and reserves
   no space (`includes/class-gallery-renderer.php`).
3. **embed.js.** `build/embed/embed.js` in the plugin (build output, made by `make build`), from the `@profotograaf/embed` package (source:
   `packages/embed` in wiebe-xyz/professionals, vendored for the E2E
   run in `tests/e2e/fixtures/embed.js`) fetches
   `/api/v1/embed/galleries/{id}`, reads the `data-*` attributes and draws the
   gallery in an open shadow root where the server did not. Its CSS lives inside that root, so neither
   the theme nor block support CSS reaches the photos.

An option resolves block attribute first, then shortcode attribute, then the
site default on the Galleries settings tab. An empty value means "not set
here" and falls through. When nothing sets it, no `data-*` attribute is written
and embed.js uses its own default.

The value `auto` (the "Profotograaf default" choice in the block editor, allowed
for `layout` in `blocks/gallery/block.json`) stops the chain at that point. The setting below it
is skipped and the option renders as if nothing were set: the gallery's own
layout and order, all photos and automatic columns. A saved block can hold it, so
it stays valid. For duotone the same stop is the value `none`.

## Platform layouts

A gallery on Profotograaf can use any of 13 layouts, and embed.js draws four.
The table below (`includes/layout-map.json`, read by `Layout_Map` in PHP and
imported by the block editor from `blocks/gallery/layout-map.ts`) says which
one the site draws. It follows wiebe-xyz/professionals#2359.

| Platform layout | Drawn as |
|---|---|
| masonry, justified, mosaic, lighttable | masonry |
| editorial | editorial |
| parallax, direct, cinema, filmstrip, slideout | slideshow |
| flickr, instagram, duo, grid | grid |
| anything else (a layout added later) | grid |

When the block and the site setting leave the layout empty, the render writes
the drawn layout in `data-layout`. It reads the platform layout from the cached
gallery index (`Gallery_Index::drawn_layout()`), which the picker and the
background lookup fill from the gallery list, so a page view makes no platform
call. A gallery that is not in the index yet, or was stored before layouts were
kept, renders as a grid and schedules one lookup. A layout set in the block or
in the Galleries settings tab always wins.

A gallery that maps to masonry (masonry, justified, mosaic, lighttable) behaves as masonry everywhere else too: the render sends no `data-ratio` and the editor hides the Photo shape control and draws the default shape in its sketch (`platformDefaults()` fills the resolved layout for the controls and the preview). Editorial (staggered columns) does the same.

## The gallery's own look

The embed payload carries an optional `look`: the gallery's palette, a pinned light or dark scheme, corners and, for editorial, column width and gap. `Declarative_Theme` writes it into the server-drawn markup as embed.js does. `data-radius`, `data-gap*` and `data-columns*` on the host win. The gallery's fonts and cover are not drawn.

The Layout control shows the same mapping as a hint while it is on the site
default: "Parallax on Profotograaf, shown as Slideshow on your site". An
unknown layout says the plugin does not know it and that it is shown as a grid.

When the platform reports the layout it draws (`embed_layout` on the gallery
list rows, wiebe-xyz/professionals#2359), the index stores it and it wins over
the table, in the render and in the hint. Nothing breaks while the platform
does not send it.

## Options

| Option (block / shortcode) | Values | Default when unset | Plugin markup | CSS var (Reserved_Space) | embed.js |
|---|---|---|---|---|---|
| `layout` / `layout` | `editorial`, `grid`, `masonry`, `slideshow`; empty | site setting `default_layout`, itself empty by default (Profotograaf default): the gallery's platform layout mapped by `Layout_Map`, see "Platform layouts" | `data-layout` always written | picks the column defaults and tile shape | `pickLayout()`: attribute, else the gallery's platform layout, else `grid`. Platform layouts such as `parallax` or `instagram` fall back to `grid`, which is why the plugin sends the mapped layout |
| `columns` / `columns` | 1 to 8 (embed accepts 1 to 12) | grid: `auto-fill` of 140px minimum tiles; masonry: 220px wide columns; editorial: the gallery's column width, 280px (160px on phones) when it sets none | `data-columns` | `--pf-ar` (columns x rows) | `--cols`; `grid-template-columns` or `column-count` |
| `columnsTablet` / `columns_tablet` | 1 to 8 | with columns set (block, shortcode or site): min(columns, 3), sent as `data-columns-tablet`. Without columns: embed.js default | `data-columns-tablet` | `--pf-ar-t`, the value sent | `--cols-tablet` in a container 900px wide and below |
| `columnsMobile` / `columns_mobile` | 1 to 4 | with columns set: min(tablet, 2) for a grid and editorial, 1 for masonry, sent as `data-columns-mobile`. Without columns: embed.js default | `data-columns-mobile` | `--pf-ar-m`, the value sent | `--cols-mobile` at 600px and below |
| `gap` / `gap` | 0 to 96 px | 8px | `data-gap` | ignored | `--gap`; a gap of 0 also sets `--radius:0` |
| `ratio` / `ratio` | `original`, `1-1`, `4-3`, `3-2`, `16-9`, `3-4`, `2-3` | grid: square tiles; masonry: each photo's own shape; slideshow: 3:2 stage | `data-ratio`, `-` written as `:` | tile shape of the estimate; masonry always estimates 4:3 | `--ratio`, crops with `object-fit: cover`. Masonry gets no `data-ratio` at all (block, shortcode and the site-wide Photo shape are ignored for it), so embed.js sets no `--ratio` and keeps each photo's shape. `original` does not parse, so a grid stays square (professionals#2339). The block editor hides Original for the grid layout; a stored grid + original block keeps rendering, square |
| `captions` / `captions` | `off`, `below`, `overlay` | `off` | `data-captions` | none | `figcaption.below` or `span.cap`; text is title and caption joined |
| `sort` / `sort` | `newest`, `oldest`, `name`, `random` | platform order (oldest first) | `data-sort` | none | mapped to `reverse`, `default`, `title`, `random` |
| `perPage` / `per_page` | 1 to 200 (embed 1 to 500) | all photos | `data-per-page` | rows of the estimate | first page, drawn on the server (`Declarative_Paging`); with `loadMore` off the rest is dropped |
| `loadMore` / `load_more` | `on`, `off` | `on` | `data-load-more` | none | "Show more" button under grid and masonry, drawn on the server and hidden when the first page holds every photo; embed.js adds the later pages; ignored by the slideshow |
| `lightbox` / `lightbox` | `on`, `off` | `on` | `data-lightbox` | none | tile is a `button` that opens the lightbox in the shadow root |
| `excludedPhotoIds` / `exclude` | photo ids, up to 500 | none | `data-exclude`, comma separated | none | photos filtered out before sort and paging |
| `linkTo` / `link_to` | `none`, `page`, `site`, `file` | no link (inert tile) | `data-link-to` | none | used only with the lightbox off; tile becomes an `a` |
| `linkNewTab` / `link_new_tab` | `on`, `off` | `on` | `data-link-new-tab` | none | `target="_blank"` on the tile link |
| `imageText` / `image_text` | list of `{id, caption, alt}` | none | `data-image-text` JSON | none | the caption replaces the whole caption line (title and caption) of that photo and the alt replaces its alt text; read from professionals#2459 on, so the fixture of an older commit ignores it |
| site duotone / `duotone` | two hex colours | none | `data-duotone` | none | SVG filter `#pf-duo` on every tile image |
| block duotone (`style.color.duotone`) | preset or two colours | none | `data-duotone`: the plugin resolves a preset through `wp_get_global_settings( array( 'color', 'duotone' ) )`; WordPress still writes its own filter rule for `.wp-block-profotograaf-gallery img`, which finds no photo in the light DOM | none | SVG filter `#pf-duo` on every tile image. A preset that is missing or not two hex colours leaves the site duotone in place; `unset` turns duotone off |
| `align` | `wide`, `full` | `wide` for a new block (`blocks/gallery/block.json` default; a saved block without the attribute renders wide too). Shortcode: content width of the theme | `alignwide` / `alignfull` class | box width only | draws into whatever width the host has |
| color, typography, border, spacing | block supports | theme | inline style on the host `div` | none | `:host{all:initial}` resets inherited text styles; only the host box (background, border, padding, margin) shows |
| `gapRow` / `gap_row`, `gapColumn` / `gap_column` | 0 to 96 px; empty | `gap` | `data-gap-row`, `data-gap-column`; not written for a slideshow | ignored | row and column gap; each falls back to `data-gap`, then 8 |
| `radius` / `radius` | `none`, `subtle`, `rounded`, `full` | 4px | `data-radius`: `0`, `4`, `12` or `full` | none | `--radius` on tiles; `full` draws a circle on square crops only (a grid without `ratio`, or `1-1`). The editor offers Circle only for those |
| `hover` / `hover`, `hoverStrength` / `hover_strength` | `zoom`, `grow`, `none`; `subtle`, `strong` | `zoom`, `subtle` | `data-hover`, `data-hover-strength`; `grow` is not written for a slideshow | `[data-hover=grow]{overflow:visible}`, so a grown tile at the edge is not clipped | zoom inside the tile, or grow the tile above its neighbours; off under reduced motion, also on keyboard focus |
| `frameColor` / `frame_color`, `frameWidth` / `frame_width` | hex colour; 0 to 24 px | no frame | one `data-frame="#hex,width"`, only for a width above 0 (white when no colour); not written for a slideshow | none | a matte around each tile |
| `shadow` / `shadow` | `none`, `soft`, `strong` | `none` | `data-shadow`; not written for a slideshow | none | box shadow on each tile |

## Defaults for a new block

- **Alignment.** `blocks/gallery/block.json` sets `align` to `wide`, so the editor adds
  `alignwide` and the server render writes the same class on the host `div`.
  A theme without wide support (no `align-wide`, or a block theme with no
  `wideSize`) gives `alignwide` no rule, and the gallery keeps the content
  width.
- **Columns.** `Gallery_Renderer` writes `data-columns-tablet` and
  `data-columns-mobile` whenever it writes `data-columns` and the block,
  shortcode and site settings leave them empty. `Reserved_Space::step_down()`
  holds the numbers, and `style()` estimates with them. The editor shows the
  same values as placeholders in the tablet and phone controls.

## States

embed.js (platform change professionals#2338) sets `data-pf-state` on the host
when it finishes: `drawn`, `empty` or `error`. It also dispatches a bubbling
`profotograaf:state` event with `detail: { state }`. `data-pf-ready` is
unchanged and still marks the start. The stylesheet from `Reserved_Space::rule()`
releases the box at once for `empty` and `error` and keeps it for `drawn`. The
footer watcher (`Empty_Gallery::script()`) marks the host from the state: `empty`
sets `data-pf-empty`, `error` sets `data-profotograaf-failed`. An embed.js that
sets no state keeps the 8 second release timer, and the watcher keeps its
request based detection for it.

| State | Plugin markup | CSS var | embed.js |
|---|---|---|---|
| Drawn | host with data attributes | ratio box until content sets the height | shadow root with tiles, `data-pf-state="drawn"` |
| Platform error (non-200) or script error | fallback link stays, failed look at once | released at once on `data-pf-state="error"` | sets `data-pf-ready` and `data-pf-state="error"`, draws nothing |
| Older embed.js: platform error | fallback link stays | box held 8 seconds, then released | sets `data-pf-ready` only, draws nothing |
| Script does not load | fallback link in the failed look | box held 8 seconds, then released | none |
| Gallery with no photos | fallback link hidden, editor hint | released at once on `data-pf-state="empty"` | `data-pf-state="empty"`, draws nothing |
| All photos excluded | as above | as above | `data-pf-state="empty"`, draws nothing |
| PNG photos (professionals#2330, fixed) | as drawn | as drawn | served through JPEG variants and drawn like any photo |
| No JavaScript | fallback link and `noscript` note | released at once by the `noscript` rule | none |
| Gallery deleted on the platform | notice for editors, nothing extra for visitors | as above | draws nothing |

## Combinations that matter

Testing every product of the options is neither possible nor useful. These
are the pairs and triples where one option changes what another does.

| Combination | Why it matters | Covered by |
|---|---|---|
| layout x lightbox | grid and masonry tiles open the lightbox; the slideshow stage opens it too; with the lightbox off the slideshow tile is inert | `tests/e2e/gallery-display.spec.js` (grid, slideshow), `tests/e2e/sample-pages.spec.js` |
| lightbox x linkTo x linkNewTab | `linkTo` only applies with the lightbox off | `tests/e2e/sample-pages.spec.js` (`combo-link-page`), `tests/e2e/embed-options.spec.js` |
| layout x platform layout | a block on the platform default draws a parallax gallery as a slideshow; a block that picks the grid keeps the grid | `tests/e2e/gallery-display.spec.js` (mock gallery `g-e2e-parallax`), `tests/unit/Gallery_Layout_Test.php`, `blocks/gallery/layout-map.test.ts` |
| layout x server render | grid, masonry and slideshow are drawn on the server; a slideshow shows slide 1 with its arrows and dots (a counter above 12 photos), embed.js fetches the gallery once and swaps in the interactive slideshow. A random order is drawn from a seed (one order per rendered page, so a cached page keeps it) and embed.js draws a fresh shuffle after it adopts the page. `data-ratio="original"` and an empty gallery stay with the client | `tests/unit/Declarative_Renderer_Test.php`, golden fixtures `tests/fixtures/embed/slideshow*` |
| layout x perPage x loadMore | slideshow ignores both; grid and masonry show one page with or without the button | `tests/e2e/gallery-display.spec.js`, `tests/e2e/embed-layout.spec.js`, `tests/e2e/sample-pages.spec.js` (`combo-load-more`, `combo-first-page`) |
| loadMore x Reserved_Space | the box must grow with Show more and never clip | `tests/e2e/embed-layout.spec.js`, `tests/e2e/embed-cls.spec.js` |
| layout x ratio | grid crops to the ratio (square without one), masonry ignores the ratio and keeps each photo's shape (the plugin sends none; the editor hides the control and says so), slideshow letterboxes inside 3:2 | `tests/e2e/embed-options.spec.js` (masonry with a block ratio and with a site-wide 1:1), `tests/e2e/sample-pages.spec.js` (`grid-landscape`, `grid-portrait`, `slideshow-portrait`) |
| ratio `original` x grid | embed.js draws a grid square whatever the ratio, so the editor does not offer Original for a grid. A block that already holds it keeps rendering | `tests/e2e/sample-pages.spec.js` (`grid-landscape`) |
| columns x breakpoints | columns alone step down: tablet min(columns, 3), phone min(columns, 2) for a grid and 1 for masonry; an explicit tablet or phone value wins | `tests/e2e/gallery-display.spec.js` (5 columns at 1440, 800 and 390px), `tests/e2e/embed-options.spec.js`, `tests/e2e/sample-pages.spec.js` (`combo-wide` at 390px) |
| columns x photo count | a gallery with fewer photos than columns leaves empty cells | `tests/e2e/sample-pages.spec.js` (`grid-few`, `masonry-few`) |
| align x layout | wide and full change the width the columns divide; full width has no side gutter | `tests/e2e/sample-pages.spec.js` (`combo-wide`, `combo-full`) |
| duotone (site) x duotone (block) | the block value replaces the site value in `data-duotone`; without a block value the site value stays | `tests/unit/Gallery_Renderer_Test.php`, `tests/e2e/gallery-display.spec.js`, `tests/e2e/sample-pages.spec.js` (`combo-duotone`) |
| gap 0 x radius | a gap of 0 squares the corners | `tests/e2e/embed-options.spec.js`, `tests/e2e/sample-pages.spec.js` (`combo-flush`) |
| captions x ratio x width | overlay captions sit on cropped tiles; on a phone embed.js puts them below the tile so they do not cover it (professionals#2360); captions below add height masonry must balance | `tests/e2e/sample-pages.spec.js` (`combo-captions` at 1280 and 390px) |
| empty or failed x layout | the reserved box shows as a blank area until it is released | `tests/e2e/embed-empty.spec.js`, `tests/e2e/gallery-display.spec.js` (failed platform call), `tests/e2e/sample-pages.spec.js` (`slideshow-empty`, `combo-empty`) |

## Sample pages

`tests/e2e/sample-pages.js` creates the pages "Sample: Grid", "Sample:
Masonry", "Sample: Slideshow", "Sample: Combinations", "Sample: Spacing and
shape" and "Sample: Full page" on a site with wp-cli. Each block has an anchor
that `tests/e2e/sample-pages.spec.js` looks up. The galleries come from the platform by
title ("Sample – Landscape", "Sample – Portrait", "Sample – Mixed", "Sample –
Large (40+)", "Sample – Few (1 to 3)", "Sample – Empty", "Sample – PNG",
"Sample – Fifty") or from `--<role>=<gallery id>`.

```
node tests/e2e/sample-pages.js --compose=../profotograaf-wordpress-cms/docker-compose.yml
E2E_BASE_URL=https://localhost:8443 E2E_SCREENSHOT_DIR=docs/review \
  pnpm exec playwright test sample-pages --workers=2
```

The pages show the site defaults wherever a block leaves an option empty, so
the Galleries settings tab changes what they look like. The review screenshots
in `docs/review/` were taken with every gallery display setting empty.

## Proof contract

- [ ] An option resolves block first, then shortcode, then site default, and `auto` stops the chain, and with nothing set, no `data-*` display attribute is written. Evidence: `tests/unit/Option_Precedence_Test.php::test_auto_stops_the_shortcode_layer_too` and `tests/unit/Option_Precedence_Test.php::test_a_block_on_auto_gets_the_built_in_behaviour_whatever_the_site_says` and `tests/unit/Gallery_Renderer_Test.php::test_without_any_setting_no_display_attribute_is_sent`.
- [ ] Every platform layout maps to one of the three layouts embed.js draws, and an unknown layout is drawn as a grid. Evidence: `tests/unit/Layout_Map_Test.php::test_every_platform_layout_maps_to_a_layout_embed_js_draws` and `tests/unit/Layout_Map_Test.php::test_an_unknown_or_empty_layout_is_drawn_as_a_grid`.
- [ ] A block on the platform default draws the mapped layout, a layout chosen in the block wins, and a gallery missing from the index renders as a grid and schedules one lookup. Evidence: `tests/unit/Gallery_Layout_Test.php::test_a_block_on_the_platform_default_draws_the_mapped_layout`, `tests/unit/Gallery_Layout_Test.php::test_a_layout_chosen_in_the_block_wins_over_the_platform` and `tests/unit/Gallery_Layout_Test.php::test_a_gallery_missing_from_the_index_is_a_grid_and_asks_for_a_lookup`.
- [ ] A gallery drawn as masonry sends no `data-ratio`. Evidence: `tests/unit/Gallery_Layout_Test.php::test_a_gallery_drawn_as_masonry_sends_no_ratio`.
- [ ] Columns alone step down to tablet min(columns, 3) and phone min(tablet, 2) for a grid, and an explicit tablet or phone value wins. Evidence: `tests/unit/Gallery_Renderer_Test.php::test_columns_alone_step_down_for_a_grid`, `tests/unit/Gallery_Renderer_Test.php::test_explicit_tablet_and_phone_values_win_over_the_step_down` and `tests/e2e/gallery-display.spec.js` (`a 5 column grid with no tablet or phone value steps down to 3 and 2 columns`).
- [ ] The reserved space follows the container widths embed.js reports and is given back for an undrawn gallery. Evidence: `tests/unit/Reserved_Space_Test.php::test_the_rule_follows_the_container_width_like_embed_js`, `tests/unit/Reserved_Space_Test.php::test_an_undrawn_gallery_and_a_page_without_scripts_get_the_space_back` and `tests/e2e/gallery-display.spec.js` (`the container widths the plugin reserves space for are the ones embed.js reports`).
- [ ] An `empty` or `error` state releases the box at once and shows the failed look or the fallback link. Evidence: `tests/unit/Gallery_Renderer_Test.php::test_the_stylesheet_releases_the_space_at_once_for_an_empty_or_failed_state` and `tests/e2e/embed-empty.spec.js` (`embed.js reports empty: the box is released within a second`, `embed.js reports error: the failed look and the fallback link show within a second`).
- [ ] The server draws the first page with a Show more button, and a slideshow draws its first slide and ignores the page size. Evidence: `tests/unit/Declarative_Renderer_Test.php::test_a_paged_gallery_draws_the_first_page_and_the_show_more_button` and `tests/unit/Declarative_Renderer_Test.php::test_a_slideshow_draws_its_first_slide_and_ignores_the_page_size`.
- [ ] The host box stays stable through Show more at every layout and width. Evidence: `tests/e2e/embed-cls.spec.js` (`... stays under ... from load through Show more`) and `tests/e2e/embed-layout.spec.js` (`... keeps the host box around its tiles before and after Show more`).
- [ ] `linkTo` is ignored while the lightbox is on, and with the lightbox off a tile links to the photo. Evidence: `tests/e2e/embed-options.spec.js` (`link_to is ignored while the lightbox is on`).
- [ ] A block duotone replaces the site duotone, and `none` turns it off. Evidence: `tests/unit/Option_Precedence_Test.php::test_a_block_duotone_in_any_colour_format_or_an_unknown_preset_hides_the_site_duotone` and `tests/e2e/sample-pages.spec.js` (`a block duotone wins over the site duotone, and off means off (#197)`).
- [ ] A new block is wide by default and the alignment class reaches the host `div`. Evidence: `tests/unit/Gallery_Renderer_Test.php::test_alignment_classes_reach_the_host_div_for_wide_and_full_galleries` and `tests/e2e/gallery-display.spec.js` (`a new block is wide by default`).
