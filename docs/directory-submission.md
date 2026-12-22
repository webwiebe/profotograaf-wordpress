# wordpress.org directory submission

Checklist for submitting Profotograaf to the plugin directory. It maps each
[detailed plugin guideline](https://developer.wordpress.org/plugins/wordpress-org/detailed-plugin-guidelines/)
to where this plugin meets it, records the Plugin Check result and lists the steps that need a person.

Status legend: **Met** means the code or docs meet it today. **Review risk** means it is met
as far as we can tell but a reviewer may ask about it. **Open** needs work before submitting.

## Guidelines

| # | Guideline | Status | Where |
|---|---|---|---|
| 1 | GPL compatible | Met | `LICENSE` (GPL-2.0), `License: GPLv2 or later` in `readme.txt` and `GPL-2.0-or-later` in the plugin header. Only WordPress packages and our own code ship in the zip. The composer dev tools stay out (`.distignore`). |
| 2 | Developers are responsible for the files | Met | `.distignore` decides what ships. `bin/build-release.sh` builds the zip from it and the release workflow only publishes that build. The GitHub zip carries a GitHub update source (Update URI header, `includes/class-github-updates.php`, `includes/modules/class-update-source.php`) that wordpress.org does not allow; `bin/build-release.sh --wporg` leaves it out and the wordpress.org deploy step publishes that build (`bin/check-release-zip.sh --wporg` asserts both). `composer.json` requires no runtime packages. |
| 3 | A stable version is available in the directory | Met | The directory serves the tag in `Stable tag` (`readme.txt`), checked against the plugin header by `bin/check-version.sh` in CI and on release. |
| 4 | Code is human readable | Met | No minified or obfuscated source. The block JavaScript ships as the `wp-scripts` build of `blocks/*` and the source folder `blocks/` is published in the GitHub repository, linked from the `readme.txt` description. Build steps are in `CONTRIBUTING.md` (`pnpm install && pnpm build`). |
| 5 | No trialware | Met | Nothing is locked or time limited inside the plugin. The Profotograaf plans are a service, see guideline 6. |
| 6 | Software as a service is permitted | Met | The plugin needs a Profotograaf account, which is a real hosted service (client galleries, embeds, enquiry inbox) and not a licence check. The readme says so in the description and the External services section. The Client galleries block and the settings page work without the service being reachable. |
| 7 | No tracking without consent | Met | The plugin sets no cookies and loads nothing from Profotograaf in wp-admin until the photographer clicks Connect. The Client galleries block is a plain link and makes no request while a visitor views the page. The embed view counter (gallery block) honours Do Not Track and Global Privacy Control and is described in External services. |
| 8 | No executable code from third party systems | Resolved | The gallery script ships inside the plugin (`build/embed/embed.js`, build output of `make build`, built from the readable `@profotograaf/embed` package). No page loads JavaScript from profotograaf.nl. The script still requests gallery data from the platform API, which External services names. |
| 9 | Nothing illegal or offensive | Met | |
| 10 | No credits or links on the public site without opt-in | Review risk | On the Free plan the platform adds a "Powered by Profotograaf" link under galleries. The site owner accepts it once with a required checkbox (`includes/class-link-consent.php`, option `profotograaf_link_consent`) and the gallery blocks and the shortcode refuse to render without it. A paid plan shows no link and needs no consent. The client galleries block adds no credit. Confirm with the review team that a required acceptance counts as opt-in. |
| 11 | No hijacking of the admin | Met | One menu entry under Settings. Backup and sync notices (`includes/class-sync-attention.php`) show for a real problem and can be dismissed. No ads or upsells anywhere in wp-admin. A review request (`includes/modules/class-review-notice.php`) shows to users who can manage options, only on the dashboard and this plugin's settings page. It has a dismiss link, Later hides it for 14 days and Don't ask again removes it for good. |
| 12 | The readme does not spam | Met | Five tags, no competitor names, no affiliate links. Every link is to Profotograaf's terms, privacy policy or documentation. |
| 13 | Use WordPress' default libraries | Met | Blocks use `@wordpress/*` packages that `wp-scripts` maps to the WordPress handles. HTTP goes through `wp_remote_request` (`includes/class-wp-transport.php`). No bundled copy of jQuery or another core library. |
| 14 | Avoid frequent commits | Process | Release with the tag workflow only for real releases. Do not deploy every commit. |
| 15 | Increment the version for each release | Met | `bin/check-version.sh` fails a release when the tag, header and `Stable tag` differ. |
| 16 | A complete plugin at submission | Open | Submit when the gallery block, shortcode, oEmbed and lead bridges of the epic are merged. Each is named in the readme. |
| 17 | Respect trademarks | Met | The restricted term "wordpress" is out of the name: `Plugin Name` in `profotograaf.php`, the `readme.txt` title and the `Project-Id-Version` of the language files all read "Profotograaf". The slug `profotograaf` is fine. |
| 18 | Directory rights | Met | Nothing to do. |

Other requirements from the review team:

| Requirement | Status | Where |
|---|---|---|
| `readme.txt` with an External services section | Met | Names every endpoint, what is sent and when, with links to https://profotograaf.nl/terms and https://profotograaf.nl/privacy. Any new outbound call must be added there in the same change. |
| Escaping, nonces, capability checks | Met | `includes/modules/class-settings-page.php`: every action is an `admin_post` or `admin_ajax` handler that checks `manage_options` and a nonce first (tested in `tests/unit/Settings_Page_Test.php`, forged action in `tests/e2e/settings.spec.js`). Output of the client galleries block goes through `esc_html`, `esc_url` and `get_block_wrapper_attributes` (`tests/unit/Client_Galleries_Test.php`). |
| Prefixes | Met | PHP namespace `Profotograaf`, options, hooks, transients and cron events start with `profotograaf_`. Blocks use the `profotograaf/` namespace. |
| Translatable strings | Met | Text domain `profotograaf`, `languages/` holds the `.pot` and the `.po`, `.mo` and JSON files for nl_NL, de_DE, es_ES, fr_FR and it_IT. |
| PHP 8.1+, current and previous two WordPress majors | Met | PHPUnit runs on PHP 8.1 to 8.4, the E2E job on WordPress 7.2, 7.1, 7.0 and 6.9. `Requires at least: 6.9`. The weekly `wp-tested-up-to` workflow keeps `Tested up to` current. |
| Clean uninstall | Met | `uninstall.php` removes every `profotograaf_` option, transient and cron event. |
| Plugin URI and Author URI resolve | Open | Check both headers point at pages that exist on the day of submission. |
| `Contributors` are wordpress.org usernames | Open | `readme.txt` lists `profotograaf`. Replace it with the wordpress.org username of the account that submits, or create that account under this name. |


## Permissions and reconnecting

The plugin asks for four scopes when it connects: `galleries:read`, `leads:write`,
`galleries:embed` and `galleries:write` (`Config::SCOPES`). The platform decides the grant from the
`wordpress` client registration, so the request is what the approval page shows.
`galleries:embed` lets the gallery block switch "Allow embedding on other websites" on
for the one gallery a photographer picks, through
`PUT /api/v1/embed/galleries/{id}/embeddable`. It is named in the External services
section of `readme.txt`. The plugin never widens the grant on its own: a connection
made before the scope existed answers 403 to that call, the plugin says so, and the
settings page and an admin notice ask the photographer to connect again. A reviewer
can test this by connecting, then switching a gallery off in Profotograaf and picking
it in the block.

## Plugin Check

Run against the wordpress.org build (`dist/profotograaf` from `bin/build-release.sh --wporg`) with Plugin Check 2.1.0 on WordPress 7.1 (`make plugin-check`, the same script CI runs, with `WPORG_BUILD=1`):

- **Errors: 0.** One error shows whenever WordPress releases a major version the readme has not caught up with ("Tested up to" lower than the current release). The weekly `wp-tested-up-to` workflow opens the bump pull request after it tests the release.
- **Warnings: 1**, listed in `scripts/plugin-check-baseline.txt`:
  - `readme_parser_warnings_trimmed_section_description`: the Description section is about 9,000 characters and the directory shows the first 2,500. Shortening it is a copy decision about which features and privacy notes move to the FAQ, so it stays until the owner picks the wording.

Re-run `make plugin-check` after every change to a module. CI fails on any error, on a warning the baseline does not list and on a listed warning that is gone (`scripts/check-plugin-check.mjs`). Refresh the baseline with `node scripts/check-plugin-check.mjs --update-baseline < report` and explain each entry here.

## Steps for a person

1. Replace the placeholder artwork in `assets/wporg/` (see the README there). Optional for the review, wanted before the plugin page is public.
2. Do the open items above: settle the Free plan credit (guideline 10), fix `Contributors`.
3. Merge the rest of the epic, then tag a release: `git tag v<version> && git push origin v<version>`, with the version from `profotograaf.php`. The release workflow attaches `profotograaf.zip` and `profotograaf-<version>.zip` (the same file) to the GitHub release; `https://github.com/webwiebe/profotograaf-wordpress/releases/latest/download/profotograaf.zip` always serves the latest one. CI installs the zip on a clean WordPress and activates it (`tests/e2e/zip-install.sh`). It skips the wordpress.org deploy because the secrets do not exist yet.
4. Submit that zip at https://wordpress.org/plugins/developers/add/ from the account that will own the plugin. The review queue takes days to weeks and the review team replies by email. Answer within a few days, replies that come late close the request. Paste the "Anything else?" text from [review-notes.md](review-notes.md) into the form and add the reviewer account login from the owner (credentials go in the form only).
5. When approved, wordpress.org creates the SVN repository at `https://plugins.svn.wordpress.org/profotograaf/`. Add the two repository secrets, `SVN_USERNAME` (the wordpress.org username) and `SVN_PASSWORD` (the wordpress.org password or an SVN password):

   ```sh
   gh secret set SVN_USERNAME --repo webwiebe/profotograaf-wordpress
   gh secret set SVN_PASSWORD --repo webwiebe/profotograaf-wordpress
   ```

6. Re-run the release workflow for the tag (or tag the next version). The deploy step now runs: it pushes the plugin to `trunk`, tags it and uploads `assets/wporg/` as the directory artwork.
7. Check https://wordpress.org/plugins/profotograaf/ a few minutes later: banner, icon, screenshots, the External services section and the Dutch translation request on translate.wordpress.org.

## Proof contract

- [ ] Plugin Check reports no errors on the wordpress.org build, and no warning beyond the baseline. Evidence: `tests/e2e/plugin-check.sh` (run by `make plugin-check` and the Plugin Check job in `.github/workflows/ci.yml`) and `scripts/check-plugin-check.test.mjs` ("an error fails even when it looks baselined", "a warning missing from the baseline fails and is named", "a baselined warning that is gone fails as stale").
- [ ] No page loads JavaScript from profotograaf.nl, and the gallery script URL points into the plugin folder. Evidence: `tests/e2e/no-remote-code.spec.js` ("no script on the page comes from the platform") and `tests/unit/Embed_Script_Test.php::test_the_script_comes_from_the_plugin_not_from_the_platform`.
- [ ] The wordpress.org build leaves out the GitHub update source, the GitHub release zip carries it, and the zip installs and activates on a clean WordPress. Evidence: `bin/check-release-zip.sh` (with and without `--wporg`, run by `.github/workflows/release.yml`) and `tests/e2e/zip-install.sh` (the `zip-install` job in `.github/workflows/ci.yml`).
- [ ] The tag, the plugin header and `Stable tag` carry the same version. Evidence: `bin/check-version.sh` (run in `.github/workflows/ci.yml` and `.github/workflows/release.yml`).
- [ ] Every settings action checks the capability and a nonce, and a forged action is refused. Evidence: `tests/unit/Settings_Page_Test.php::test_every_action_refuses_a_user_without_the_capability`, `tests/unit/Settings_Page_Test.php::test_every_action_refuses_a_bad_nonce` and `tests/e2e/settings.spec.js` ("a forged action without a nonce is refused"). Output of the Client galleries block is escaped: `tests/unit/Client_Galleries_Test.php::test_render_uses_custom_text_and_escapes_it`.
- [ ] The Free plan link needs a recorded acceptance before galleries render. Evidence: `tests/unit/Link_Consent_Test.php::test_a_connected_free_site_needs_the_consent_before_it_renders`.
- [ ] The review notice offers a dismiss, Later and Don't ask again. Evidence: `tests/e2e/review-notice.spec.js` ("Later hides the notice and reports shown and later to the platform" and "Don't ask again removes the notice for good").
- [ ] User-facing text in the blocks goes through `__()`, the committed .pot matches the source and every bundled .po translates every string. Evidence: `scripts/check-i18n.test.mjs`, enforced by `make i18n-check` in `.github/workflows/ci.yml`.
- [ ] Uninstall removes the plugin's data on a multisite. Evidence: `tests/unit/Uninstall_Test.php::test_uninstall_removes_the_data_of_every_subsite_including_beyond_the_first_hundred`.
- [ ] The readme External services section names every outbound call, and the open rows (Free plan credit, `Contributors`, Plugin URI) are settled before submission. Evidence: none yet (manual: compare `readme.txt` against the outbound calls and read the Open rows above on the day of submission).
