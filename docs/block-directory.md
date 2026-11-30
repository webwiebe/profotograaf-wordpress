# Block Directory plugin

`block-directory/` is a second build target in this repo: the single-block plugin
`profotograaf-gallery-block` for the WordPress Block Directory (professionals#1707, epic
#1704). It is a separate plugin from `profotograaf`, because the Block Directory takes one
top-level block, no admin pages, no settings and no upsell notices.

| Path | What it is |
|---|---|
| `profotograaf-gallery-block.php`, `includes/` | Registers the block and renders it on the server. No admin code. |
| `src/gallery/` | The block: `src/gallery/block.json` (title, keywords for the inserter search), the editor script, the editor style. |
| `webpack.config.js` | The wp-scripts default. The repo root config adds the main plugin's entries, so this plugin has its own. |
| `readme.txt` | The directory readme, with the External services section. |

The block takes a gallery share link or an embed id. A share link is turned into the embed id
through the platform's `/oembed` endpoint, and the answer is cached for twelve hours. The
gallery script is the one of `@profotograaf/embed`, copied to `build/embed.js` (build output) and served from
the plugin folder. The script draws the badge when the plan needs one. An empty block shows a
placeholder with a sign-up link (`utm_source=wordpress-block-directory`). The sidebar names the
full plugin in one line.

## Build and check

```
bin/build-block-directory.sh
```

Builds the block, packs `dist/profotograaf-gallery-block.zip` (build output) with `wp-scripts plugin-zip` and runs
`scripts/check-block-directory-zip.mjs` (one block.json, no admin calls, matching versions, the
files a reviewer expects). CI also runs `tests/e2e/block-directory-check.sh` on the e2e stack:
Plugin Check must report no errors and a post with the block must render the gallery host and
the plugin's own script.

## Open

- Submission to the directory waits on the wordpress.org account (wp#332).
- Install tracking as its own source (#1705) needs the platform side. The plugin sends no tracking of its own.
- The sidebar links to the full plugin at https://wordpress.org/plugins/profotograaf/, which works once that plugin is listed.

## Proof contract

- [ ] Only share links on Profotograaf hosts and bare embed ids are accepted as a gallery source. Evidence: `tests/unit/Block_Directory_Test.php::test_it_accepts_share_links_on_profotograaf_hosts_only` and `tests/unit/Block_Directory_Test.php::test_a_bare_embed_id_is_its_own_id`.
- [ ] A share link is resolved to an embed id through the platform's `/oembed` endpoint and the answer is cached for twelve hours. Evidence: `tests/unit/Block_Directory_Test.php::test_a_share_link_is_resolved_through_oembed_and_cached`.
- [ ] A failed lookup is cached for five minutes, and a cached id skips the request. Evidence: `tests/unit/Block_Directory_Test.php::test_a_failed_lookup_is_kept_for_five_minutes` and `tests/unit/Block_Directory_Test.php::test_a_cached_id_skips_the_request`.
- [ ] The server render outputs the gallery host and enqueues the plugin's own script, and an unknown layout falls back to auto. Evidence: `tests/unit/Block_Directory_Test.php::test_render_outputs_the_embed_host_and_enqueues_the_script` and `tests/unit/Block_Directory_Test.php::test_render_falls_back_to_auto_for_an_unknown_layout_and_links_the_share_page`.
- [ ] Visitors see nothing when the gallery cannot be shown, and editors get a note. Evidence: `tests/unit/Block_Directory_Test.php::test_visitors_see_nothing_when_the_gallery_cannot_be_shown` and `tests/unit/Block_Directory_Test.php::test_editors_get_a_note`.
- [ ] The packed zip has one block.json, no admin calls, matching versions and the files a reviewer expects. Evidence: `scripts/check-block-directory-zip.test.mjs` (tests "a complete zip has no problems", "an admin menu is reported", "differing versions are reported", "a second block is reported"), run by `bin/build-block-directory.sh` through `scripts/check-block-directory-zip.mjs`.
- [ ] Plugin Check reports no errors on the packed plugin, and a post with the block renders the gallery host and the plugin's own script on a real WordPress. Evidence: `tests/e2e/block-directory-check.sh`, run by the `block-directory` job in `.github/workflows/ci.yml`.
- [ ] An empty block shows a placeholder with the sign-up link, and the sidebar names the full plugin. Evidence: none yet (manual: insert the block in the editor with no source and read the placeholder and the sidebar, whose source is `block-directory/src/gallery/index.js`).
