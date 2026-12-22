# Notes for the wordpress.org review team

How to try Profotograaf for WordPress from a clean install. The plugin is the connector for a hosted service (guideline 6), so most of it works once a Profotograaf account is connected. The submission form carries the login of a reviewer account that holds one sample gallery. No login is stored in this repository.

Submit only the wordpress.org build (`bin/build-release.sh --zip --target=wporg`). It leaves out the GitHub update source.

## Before you start

- WordPress 6.9 to 7.2 and PHP 8.1 or later. The plugin is tested on the current and the previous two WordPress majors (7.2, 7.1 and 7.0) and needs 6.9 at least.
- Install and activate the zip under Plugins, Add New, Upload Plugin.
- Contact Form 7 is only needed for step 8. Install it from the directory.
- Sign in to https://profotograaf.nl with the reviewer account from the submission form in a second browser tab. Step 3 uses it.
- If the account is on the Free plan, galleries stay hidden on the public site until an administrator accepts the "Powered by Profotograaf" link once. The hidden gallery shows a "Review the condition" link to where this is done. Step 6 says when.

## Steps

Each step lists what you should see and which requests the plugin makes. Every request is also named in the External services section of `readme.txt`. Nothing is requested to profotograaf.nl before step 3, and nothing in wp-admin loads a script or style from Profotograaf.

| # | Do | Expected | Outbound requests |
|---|---|---|---|
| 1 | Activate the plugin. Open Settings, Profotograaf. | The page says "Not connected" and a "Connect to Profotograaf" button. It names what connecting shares: the site name, address, language and the administrator email address. | None. |
| 2 | Add the "Find your gallery" block (Client galleries) to a page and view it. | It works without an account. The block is a plain link to the client portal and sends nothing while a visitor views the page. | None. |
| 3 | On the settings page click "Connect to Profotograaf". Click "Open the approval page" and approve the connection in the reviewer account. | The settings page shows a short code and "Waiting for you to approve", the approval page shows the same code and the site address, and after approval the settings page reloads with "Connected to Profotograaf." and a "Disconnect" button. | `POST /api/v1/auth/devices/initiate` with the site name, host, address, administrator email, language, plugin, WordPress and PHP versions and a random installation id. `POST /api/v1/auth/devices/token` every few seconds while waiting. After connecting: `POST /api/v1/embed/origins` with the site address, and `POST /api/v1/auth/devices/status` (once a day and when the settings page opens, at most once an hour). |
| 4 | Add a new post. Insert the "Profotograaf gallery" block. | The block lists the sample gallery with its cover picture, title and photo count. | `GET /api/v1/embed/galleries` from the server, for administrators and editors only. |
| 5 | Pick the sample gallery. Choose a layout in the block sidebar. Publish. | The block shows the gallery in the editor. The Photos panel lists its photos and lets you leave some out. | `PUT /api/v1/embed/galleries/<id>/embeddable` when the gallery does not allow embedding yet (that one gallery only). `GET /api/v1/embed/galleries/<id>/photos` when the Photos panel opens. |
| 6 | Open the post in a private window, signed out. On the Free plan, accept the link condition first (see Before you start). | The gallery shows in the layout you chose, with real `img` tags, and the fallback link points to the gallery's share page. The page loads `build/embed/embed.js` from the plugin folder and no script from profotograaf.nl. | Your server asks `GET /api/v1/embed/galleries/<id>` without a token and keeps the answer for 5 minutes. The visitor's browser loads the photos from `profotograaf.nl` and reports one anonymous view to `/share/embed/view` when the gallery scrolls into view. The view is not reported when the browser sends Do Not Track or Global Privacy Control. |
| 7 | Add a Shortcode block with `[profotograaf_gallery id="<gallery id>" layout="slideshow"]`. Paste the gallery's share link on an empty line in another post. | The shortcode shows the same markup as the block. The pasted link turns into the embedded gallery. | Same as step 6. The pasted link makes WordPress ask `https://profotograaf.nl/oembed`. |
| 8 | Install and activate Contact Form 7. Open Settings, Enquiry forms. Each form has "Send submissions of this form to Profotograaf" and a field mapping that starts on Automatic. Leave a form on and save, then submit it on a page. | The form answers at once. The next WP-Cron run delivers the enquiry and it shows in the reviewer account. A form that is switched off and saved sends nothing. | `POST /api/v1/leads` from WP-Cron, once per submission, only for forms that are switched on. |
| 9 | Click "Disconnect" on the settings page. | The page returns to "Not connected" and the site disappears from the connected devices of the account. | `POST /api/v1/auth/devices/signout`. |

Deactivate and delete the plugin to check the uninstall: the stored connection, settings, queued enquiries and scheduled events are removed (`uninstall.php`).

## What was run

Steps 3 to 9 run in CI on every change against a mock of the Profotograaf API, in `tests/e2e/settings.spec.js` (connect and disconnect), `gallery.spec.js` (block, shortcode, oEmbed, logged-out view), `client-galleries.spec.js`, `leads.spec.js` (Contact Form 7) and `no-remote-code.spec.js`. The mock stands in for profotograaf.nl, so the approval on the real site (step 3) and the enquiry arriving in a real account (step 8) are checked by hand with the reviewer account, not in CI.

Last run on the wordpress.org build, one run per WordPress version in the E2E stack:

| WordPress | Result |
|---|---|
| 7.2 | 38 of 38 passed |
| 7.1 | 38 of 38 passed |
| 7.0 | 38 of 38 passed |

## Text for the "Anything else?" field

Paste the block below into the submission form and add the reviewer login on the lines marked.

```text
Profotograaf for WordPress connects a site to the Profotograaf photography platform (a hosted service, guideline 6). It needs an account to do anything useful, so a reviewer account with one sample gallery is included:

Login page: https://profotograaf.nl/app
Email: <reviewer email>
Password: <reviewer password>

Steps are in docs/review-notes.md in the repository (https://github.com/webwiebe/profotograaf-wordpress/blob/main/docs/review-notes.md): install, Settings > Profotograaf > Connect to Profotograaf, approve in the reviewer account, insert the "Profotograaf gallery" block, pick the sample gallery, view the page logged out, then optionally switch on a Contact Form 7 form under Settings > Enquiry forms.

Every outbound request is listed in the External services section of readme.txt. Nothing is requested from profotograaf.nl before the administrator clicks Connect. The gallery script ships in the plugin folder (build/embed/embed.js, built from the readable @profotograaf/embed package), so no page loads code from our servers. The plugin sets no cookies and its view counter honours Do Not Track and Global Privacy Control.

On the Free plan the platform adds a small "Powered by Profotograaf" link under galleries. The administrator accepts it once with a checkbox before galleries render. Please tell us if the review team needs this handled differently.
```
