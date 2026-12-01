=== Profotograaf ===
Contributors: profotograaf
Tags: photography, gallery, client gallery, portfolio, elementor
Requires at least: 6.9
Tested up to: 7.1
Requires PHP: 8.1
Stable tag: 0.2.12
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Show your Profotograaf galleries on your own site, give clients a way in, and send form enquiries to your Profotograaf inbox.

== Description ==

Profotograaf connects your WordPress site to your [Profotograaf](https://profotograaf.nl) account, the portfolio, client gallery and enquiry platform for photographers.

* **Connect in one step.** Approve the connection in Profotograaf. Your password never reaches your WordPress site.
* **Gallery block and shortcode.** Pick one of your galleries and place it on any page, in a grid, masonry or slideshow layout.
* **Full-page gallery block.** Show one gallery across the whole page, in sections of different shapes: large single photos, pairs, grids, masonry and a filmstrip. Choose the Calm, Editorial or Playful preset, or build your own sequence and pick the photo for each spot.
* **Elementor widget and Divi module.** Add "Profotograaf Gallery" in Elementor or Divi 4, choose a gallery, the layout, the columns and the lightbox. It shows the same gallery as the block, in the builder and on the page. Nothing of it loads without the builder.
* **Photography block patterns.** Seven ready-made sections in the Profotograaf and Photography pattern categories: portfolio grid, masonry showcase, wedding story with slideshow, services with gallery and enquiry form, testimonials with photos, contact page and client portal entry.
* **Paste a link.** A pasted gallery link turns into an embedded gallery.
* **Client galleries entry.** A "Find your gallery" block that leads clients to the client portal, on your Profotograaf address or on your own domain.
* **Copy to Profotograaf.** Optional, off by default. Copies the JPEG, PNG, WebP and GIF images of your Media Library, without their GPS position, to private galleries in your Profotograaf account. It is a copy made once. It does not follow later edits or deletions.
* **Photos in the editor.** Optional. Use the photos of your embeddable galleries in posts and pages through the block inserter, the Media Library and the media modal. A photo you use is stored on your site, so it stays when you unpublish it on Profotograaf.
* **Lead capture.** Send enquiries from Contact Form 7, WPForms and Gravity Forms to your Profotograaf inbox. The form never waits on Profotograaf.

You need a Profotograaf account. The plugin does nothing until you connect it.

**The Free plan shows a link.** On the Free plan a small "Powered by Profotograaf" link appears under your galleries. It cannot be switched off. Paid plans show no link. You accept this once, with a required checkbox in your WordPress admin, and your galleries stay hidden from visitors until you do. If your account moves to a paid plan the plugin forgets the acceptance, and it asks again if the account returns to the Free plan. See the plans at https://profotograaf.nl/pricing.

The block editor scripts are built from the source in the `blocks` folder of the public repository: https://github.com/webwiebe/profotograaf-wordpress. Run `npm ci && npm run build` to build them.

= Privacy =

The plugin sets no cookies and does not track your visitors. See "External services" for exactly what is sent and when.

**What the plugin sends when you connect.** Clicking "Connect to Profotograaf" sends the site address, the site title, the site language and the WordPress administrator email address to Profotograaf, so it can prefill your account if you create one. The settings page says this next to the button. See "External services" for the full request.

**What the plugin stores.** The connection to Profotograaf (tokens and a random identifier of this installation) and your settings are stored in the WordPress options table. The tokens are encrypted with a key derived from the security keys in your wp-config.php, so a copy of the database does not hold a usable token. If you change those keys, the plugin asks you to connect again. When you switch on a form, each submission is stored there as well, with the name, email address, phone, date, message and other fields of the form, until it is delivered to Profotograaf. A submission that cannot be delivered is kept for the retention period in the lead settings (7 days by default), so you can export or retry it.

**Suggested policy text.** The plugin adds text for your privacy policy under Settings, Privacy, Policy Guide. It covers the galleries, enquiries, the photo library, sending Media Library files, copying to Profotograaf and the connection.

**Export and erase.** Tools, Export Personal Data includes the waiting and failed enquiries of an email address, and Tools, Erase Personal Data removes them. The email address is matched without regard to case. Enquiries that were already delivered are held by Profotograaf and covered by its privacy policy.

**Photo library in the editor (only if you turn it on).** The "Use Profotograaf photos in the editor" setting is off by default. When it is on, your server keeps a list of your photos (id, size, title, caption, gallery and image links) in the options table. A photo an editor adds or imports is downloaded (the web size, at most 1600 px on the long side) and stored in your Media Library like any upload, with the photo and gallery identifiers as hidden fields. It stays on your site until you delete it. Deleting the plugin leaves those photos in place. To flag changes made on Profotograaf, each copy also keeps a sync state, the reason, hashes of the file and text as the plugin wrote them, and the id of the user who chose Keep or Stop watching, with the time. These fields stay on the site until you delete the copy, like the identifiers, and the plugin never sends them to Profotograaf. Visitors are not involved.

**Keeping photos on Profotograaf (only if you turn it on).** The "Keep photos on Profotograaf" setting is off by default. When it is on, an editor can add a photo to the Media Library without a download. Your site then stores only the photo's data and image links, and visitors' browsers load the photo from `https://profotograaf.nl`, so Profotograaf receives their IP address and browser details in the way any web server does. If you unpublish the gallery, copies already held by edge caches and visitors' browsers can keep showing the photo for up to a year.

**Sending Media Library files (only if you turn it on).** The "Send Media Library files to Profotograaf" setting is off by default, and nothing is sent while it is off. When it is on, a file leaves your site only after a person chooses a linked gallery for it, and it can go to any of your galleries, including a client gallery. Before an image is sent, the plugin removes the GPS position (Exif, XMP, and the raw profile chunks of PNG files). The rest of the metadata, such as camera, lens and date, is sent. We do not claim that Profotograaf removes it afterwards. HEIC, video and RAW files are not sent. Photos of people are personal data: you decide what to send and you need the right to send it. Per file, the Media Library keeps hidden fields (photo and gallery identifiers, send state and time). They stay when you delete the plugin.

**Copy to Profotograaf (only if you turn it on).** The "Copy the Media Library to Profotograaf" setting on the Copy to Profotograaf tab is off by default, and nothing is sent while it is off. Sharing anonymous usage data, using Profotograaf photos in the editor and sending Media Library files do not switch it on. When it is on, your server copies the Media Library files that the chosen scope selects to private galleries in your Profotograaf account: JPEG, PNG, WebP and GIF images, each with its file name and its metadata except the GPS position, which is removed first. Other types (RAW files, videos, HEIC, AVIF and TIFF) are left out, because their GPS position cannot be removed. The gallery names hold your site title. Photos of people are personal data: you need the right to send them. Per file, the Media Library keeps hidden fields (backup state, photo and gallery identifiers, a checksum). A copied file also keeps a record of the copy (its checksum and the photo and gallery identifiers), which stays when you delete the plugin so that a reinstall does not copy the file again.

**Uninstall.** Deleting the plugin removes the stored connection, settings, queued enquiries and the copy fields on Media Library items (except the record of each copy), unless you chose to keep the data on uninstall in the settings. The copies stay in your Profotograaf account until you delete them there.

**Photos kept on Profotograaf when you deactivate or delete the plugin.** A photo kept on Profotograaf has no file on your site, and only the plugin shows it. While the plugin is deactivated these photos show no image, and activating it again brings them back. Deleting the plugin leaves them in the Media Library without an image, also when you chose to delete the data, and sends the site's admin email address one short note with their number and the number of copies made by Copy to Profotograaf, which stay on Profotograaf. Before you deactivate or delete the plugin, use "Convert all to local" in the plugin's row on the Plugins screen, or run `wp profotograaf virtual convert --user=<admin>` for a large library. See the question below.

== External services ==

This plugin connects to Profotograaf (https://profotograaf.nl), the photography platform you sign in to. The plugin needs it to work. Profotograaf is operated by the plugin author.

Terms of service: https://profotograaf.nl/terms
Privacy policy: https://profotograaf.nl/privacy

= Connecting your site =

When you click "Connect to Profotograaf" on the settings page, the plugin sends a request to `https://profotograaf.nl/api/v1/auth/devices/initiate` with the site title, the site's host name, the plugin version, the WordPress and PHP versions and a random identifier of this installation. The same request sends the site address, the site title, the WordPress administrator email address and the site language (English, Dutch, German or French; other languages are not sent). Profotograaf shows the site title and email address on its connect page and uses them only to prefill the sign-up form if you create a new account there. A value that is not a valid address is left out. You confirm the connection on profotograaf.nl. While you wait, the plugin checks `https://profotograaf.nl/api/v1/auth/devices/token` every few seconds. Afterwards it calls `https://profotograaf.nl/api/v1/auth/devices/refresh` in the background to keep the connection alive, and `https://profotograaf.nl/api/v1/auth/devices/signout` when you disconnect, which removes this site from the devices connected to your account. The connection request names the permissions the plugin asks for: reading your galleries, sending enquiries, switching embedding on for a gallery and sending files to a gallery. These calls carry the access token the plugin stores for your account.

= Plugin status =

While your site is connected, the plugin sends `POST https://profotograaf.nl/api/v1/auth/devices/status` once a day in the background, and shortly after you open the settings page (at most once an hour). The request carries the access token, the plugin version, the WordPress version, the PHP version and the site address. Profotograaf answers with whether it may ask you for a review, with the settings for sending error reports and with the plan of your account (its name, and whether the "Powered by Profotograaf" link applies). The plugin keeps the plan in the WordPress options table. When you answer the review notice on your dashboard or the settings page (it was shown, you chose Leave a review, Later or Don't ask again), the plugin adds that choice to the next request, one choice per request. Nothing else about the notice is sent. The plugin keeps the answer in the WordPress options table. When the request fails, the plugin keeps the last answer and tries again later. Opening the settings page never waits for this request.

= Your galleries =

In the block editor and on the settings page, the plugin asks `https://profotograaf.nl/api/v1/embed/galleries` for the list of your galleries (title, link, photo count and a cover picture). Only you, signed in to WordPress with an administrator or editor account, can see this list.

When you open the Photos panel of a gallery block to leave photos out, the plugin asks `https://profotograaf.nl/api/v1/embed/galleries/<gallery id>/photos` for the photos of that gallery (id, size, title, alt text, caption and image links), 200 at a time, up to 500 photos. Only users who can edit posts see this list.

Only if you turn on "Use Profotograaf photos in the editor", the plugin asks `https://profotograaf.nl/api/v1/embed/photos` for the photos of your galleries that allow embedding (id, size, title, alt text, caption, gallery title and image links), 200 at a time, up to 2000 photos. It does this in the background twice a day and when an editor opens the photo library for the first time. The plugin keeps the list in the WordPress options table, so the editor still works when Profotograaf cannot be reached. Nothing is requested while the setting is off, and visitors of your site never trigger the request.

When you pick a gallery in the gallery block that does not allow embedding yet, the plugin sends `PUT https://profotograaf.nl/api/v1/embed/galleries/<gallery id>/embeddable` to switch "Allow embedding on other websites" on for that one gallery. Nothing else about the gallery changes. If your connection was made before this permission existed, Profotograaf refuses the call and the plugin asks you to connect again.

After you connect, and when you click "Check again" on the settings page, the plugin sends `POST https://profotograaf.nl/api/v1/embed/origins` with this site's address (for example `https://www.example.com`) and the access token. Profotograaf adds that one address to "Sites allowed to embed my pages" in your account, so your galleries may be shown on this site. Addresses you added yourself stay in the list. If your connection was made before this permission existed, the plugin only checks whether your public gallery page already allows this site, and the settings page tells you which address to add.

= Sending files to Profotograaf =

Sending Media Library files is off until you switch on "Send Media Library files to Profotograaf" in the plugin settings. Nothing is sent before that. No file leaves your site until a person chooses a linked gallery for it, either on the file in the Media Library, with the bulk action, or by switching on automatic sending for one linked gallery.

What is sent, and when. In the background (WP-Cron, never while an admin page loads), the plugin sends one file at a time with `POST https://profotograaf.nl/api/v1/embed/galleries/<gallery id>/photos`, a multipart request with the file and the access token. Before a file is sent, the plugin removes the GPS position from JPEG, PNG, WebP and GIF files: the GPS block of the Exif data and the GPS properties of XMP. In a PNG file, text chunks that hold Exif, IPTC or XMP as a raw profile are removed whole. The other metadata stays in the file: camera, lens, date, orientation and similar. Whether Profotograaf removes any of it after it receives the file is not stated here, so treat it as stored. HEIC, video and RAW files are not sent. After a file is sent, changes to its title, caption and alt text are sent with `PATCH https://profotograaf.nl/api/v1/embed/photos/<photo id>`. When a reply to an upload got lost, the plugin first asks `GET https://profotograaf.nl/api/v1/embed/galleries/<gallery id>/photos` whether the file is already there, so it is not sent twice. Linking a gallery lists your galleries with `GET https://profotograaf.nl/api/v1/embed/galleries`, and "Create a gallery" sends `POST https://profotograaf.nl/api/v1/embed/galleries` with the title. These calls need the galleries:write permission. When your storage on Profotograaf is full, Profotograaf refuses the upload and the plugin shows a notice.

Photos of people are personal data. You decide which files to send, and you are responsible for having the right to send them. A file can go to any of your galleries, including a client gallery.

What stays on your site: the file in the Media Library and a few hidden fields on it (`_profotograaf_photo_id`, `_profotograaf_gallery_id`, `_profotograaf_origin`, `_profotograaf_upload_gallery`, `_profotograaf_upload_state`, `_profotograaf_upload_error`, `_profotograaf_upload_attempts`, `_profotograaf_uploaded_at`, `_profotograaf_upload_next_at`, `_profotograaf_upload_started_at`, `_profotograaf_upload_check`, and hashes the plugin uses to see later edits). Deleting the plugin removes its settings, linked galleries and scheduled events and leaves these fields, as it leaves imported photos. Deleting a file in WordPress deletes nothing on Profotograaf.

= Copy to Profotograaf (only if you opt in) =

Copying is off until you switch on "Copy the Media Library to Profotograaf" on the Copy to Profotograaf tab of the plugin settings. Nothing is sent before that. The choices for anonymous usage data, for Profotograaf photos in the editor and for sending Media Library files do not switch it on.

What is sent, and when. In the background (WP-Cron, never while a page loads), the plugin creates private galleries in your account with `POST https://profotograaf.nl/api/v1/embed/galleries`, one per month, with your site title in the gallery name. It then sends one file at a time with `POST https://profotograaf.nl/api/v1/embed/galleries/<gallery id>/photos`, a multipart request with the file, its file name and the access token. The files are the originals of the Media Library items that the chosen scope selects: JPEG, PNG, WebP and GIF images. RAW files, videos, HEIC, AVIF and TIFF are skipped, because the plugin cannot remove their GPS position. Photos imported from Profotograaf are skipped. Each file is sent with its metadata, such as the camera and the date, but the GPS position is removed from a copy before the bytes leave your site. These galleries stay private, and the plugin never switches them on for embedding. These calls need the galleries:write permission, which the plugin asks for when you connect. A site connected before that permission existed is asked to connect again. The copies count towards your Profotograaf storage. When your storage is full, copying pauses for a day and sends nothing. The command `wp profotograaf backup run` sends the queue at once, for hosts where WP-Cron runs rarely.

Photos of people are personal data. You are responsible for having the right to send them, and Profotograaf stores the copies for you.

What stays. A file is copied once. Editing or deleting a file in WordPress later changes nothing on Profotograaf. Switching copying off or deleting the plugin leaves the copies in your Profotograaf account until you delete them there. Deleting the plugin removes the copy settings and the hidden fields copying keeps on Media Library items (`_profotograaf_backup_state` and the other fields that start with `_profotograaf_backup_`). It leaves the record of each copy (`_profotograaf_copy_sha256`, `_profotograaf_copy_photo_id`, `_profotograaf_copy_gallery_id`), so a reinstalled plugin recognises a file it copied before by its checksum and does not send it again.

= Checking for changes to imported photos =

While your site is connected, the plugin asks `https://profotograaf.nl/api/v1/embed/changes` once an hour in the background (WP-Cron, never while a page loads for a visitor) which photos and galleries changed on Profotograaf. The answer lists ids only. When a change names a photo you imported, or a gallery such a photo came from, the plugin also reads `https://profotograaf.nl/api/v1/embed/galleries` and `https://profotograaf.nl/api/v1/embed/photos`, and `https://profotograaf.nl/api/v1/embed/galleries/<gallery id>/photos` for a gallery whose photos it cannot account for, to see whether the photo is still listed. Nothing is sent from your site except the access token and the position in the change list. The plugin only records a state on the Media Library item. It never changes or deletes a file or a Media Library item by itself. Keep, Stop watching, Remove, Update text and Resolve conflict make no request to Profotograaf. Re-import and Keep both use the existing `/share/img/` download described under Photo library in the editor.

"Check now" under Settings, Profotograaf and on the Import screen runs the same check at once, and both screens show when photo changes were last checked. When the last check is more than six hours old, opening the Media Library, the Import screen or the settings page starts one check in the background, at most once every 15 minutes. These checks use the same request as the hourly one and run only for people who can upload files, never while a page loads for a visitor.

= Showing a gallery on your site =

A page that contains a Profotograaf gallery makes the visitor's browser load the gallery script from your own site (it ships in the plugin folder, `build/embed/embed.js`, and is the readable `@profotograaf/embed` package) and the gallery data and photos from `https://profotograaf.nl`. Profotograaf receives the visitor's IP address and browser details in the way any web server does. When the gallery scrolls into view, the script also reports one anonymous view (the gallery, the host name of your site) to `https://profotograaf.nl/share/embed/view`. It does not report a view when the visitor's browser sends Do Not Track or Global Privacy Control.

When a page with a gallery is rendered and no copy of the gallery is stored yet, your server asks `GET https://profotograaf.nl/api/v1/embed/galleries/<gallery id>` for the public gallery data (title, layout, photo sizes, captions and image links) and writes the gallery's markup into the page, so browsers that support declarative shadow DOM show it without waiting for the script. The request comes from your site's server, carries no token and holds no data about your site or its visitors. The plugin keeps the answer as a WordPress transient for 5 minutes, so at most one request per gallery is made in that time. After a failed request the plugin waits 1 minute before it asks again, and the page shows the gallery as before in the meantime. Terms of service: https://profotograaf.nl/terms. Privacy policy: https://profotograaf.nl/privacy.

Pasting a gallery link into the editor makes WordPress ask `https://profotograaf.nl/oembed` for the embed code of that gallery.

= Full-page gallery block =

To draw a full-page gallery, your server asks `https://profotograaf.nl/api/v1/embed/galleries/<gallery>` for the public gallery data (titles, captions, sizes and image links) and keeps the answer for 5 minutes. The request carries no token and no data about your visitors. The visitor's browser then loads the photos from `https://profotograaf.nl`, and Profotograaf receives the visitor's IP address and browser details in the way any web server does. When the gallery scrolls into view, the page reports one anonymous view (the gallery, the host name of your site) to `https://profotograaf.nl/share/embed/view`, the same report as the gallery block. It does not report a view when the visitor's browser sends Do Not Track or Global Privacy Control.

= Client galleries block =

The "Find your gallery" block is a plain link. It sends nothing to Profotograaf and asks for nothing while a visitor views your page. When a visitor clicks the button, their browser opens your client portal on profotograaf.nl (`https://profotograaf.nl/<your address>/client`), or on your own domain or Profotograaf subdomain when you entered one. The portal is where clients sign in, and the Profotograaf privacy policy covers that visit.

= Sending enquiries =

When you switch on a form in the lead settings, every submission of that form is sent to `https://profotograaf.nl/api/v1/leads`: the name, email address, phone, date, message and the other fields of the form, the address of the page it was sent from, and the name of the form. Nothing is sent for forms you have not switched on.

= Photo library in the editor (only if you opt in) =

These calls happen only when you switch on "Use Profotograaf photos in the editor" in the general settings. While it is off, none of them is made.

When an editor with permission to upload files browses or searches the photo library in the block editor (Media tab), in the media modal or on the Media > Import from Profotograaf screen, the plugin reads the list it stored. It calls `https://profotograaf.nl/api/v1/embed/photos` itself only to build that list: twice a day in the background and when the list does not exist yet. The request comes from your server and carries the access token the plugin stores for your account. It returns the photos of your galleries that allow embedding (id, size, title, caption, gallery and image links). When an editor adds or imports a photo (the block editor goes through a signed link on your own site), or re-imports one, your server downloads the image (the web size, at most 1600 px on the long side) from `https://profotograaf.nl/share/img/` and stores it in your Media Library as a normal attachment, once per photo. That download carries no token. The attachment keeps the photo and gallery identifiers as hidden fields. Imported photos are your site's content: they stay in the Media Library, with those fields, when you delete the plugin. The editor's browser loads the thumbnails of the photos it shows from `https://profotograaf.nl`, so Profotograaf receives that editor's IP address and browser details in the way any web server does. Visitors of your site are not involved.

= Anonymous usage data (only if you opt in) =

Telemetry is off until you switch on "Share anonymous usage data" in the advanced settings or answer the prompt in the admin. Once it is on, the plugin sends data every 24 hours with POST requests to two services operated by the plugin author: one usage event to FunnelBarn at `https://f.profotograaf.nl/api/v1/events` and one event per error to BugBarn, by default at `https://bb.profotograaf.nl/api/v1/events`. Profotograaf tells the plugin the error destination when the site checks its connection status, and the plugin sends no error reports until it has one. A host can replace the addresses with the `profotograaf_telemetry_usage_endpoint` and `profotograaf_telemetry_endpoint` filters. If a service answers 429 or 503, the plugin waits before it sends again. Nothing is sent when you have not opted in, when the request carries Do Not Track or Global Privacy Control, or when the endpoint is empty.

The usage event holds these fields and nothing else: a random identifier of this installation (replaced when you disconnect), the plugin version, the WordPress and PHP version (major and minor only), the site language, the names of the plugin's active modules, the number of successful, retried and failed token refreshes, delivered and failed enquiries in the last 24 hours, and a count per error code. Your site address, visitors, galleries, enquiries and tokens are never sent. The data is kept for 13 months. Turning the setting off or disconnecting deletes what is waiting to be sent. Details: https://github.com/webwiebe/profotograaf-wordpress/blob/main/docs/telemetry.md

BugBarn: https://bb.profotograaf.nl
FunnelBarn: https://f.profotograaf.nl

= Error events =

When you opt in to telemetry, the plugin also records an error event when a token refresh, an enquiry delivery or the connection fails. An event holds the error code, the HTTP status, the plugin file and line, and the plugin, WordPress and PHP versions. Tokens, email addresses, URLs and file paths are removed from it first, and the same error is reported once per day. Events leave your site only with the daily telemetry run.

== Help translate Profotograaf ==

The plugin ships in English, Dutch, German, French, Spanish and Italian. The German, French, Spanish and Italian texts are machine drafts that a native speaker has not reviewed yet, so corrections are welcome. To translate or improve a language, join the project on translate.wordpress.org, or send a pull request with a `.po` file. The steps are in CONTRIBUTING.md in the public repository: https://github.com/webwiebe/profotograaf-wordpress.

== Installation ==

1. Sign in at https://profotograaf.nl, open Plugins (https://profotograaf.nl/app/plugins) and download the WordPress plugin zip. The plugin is not in the plugin directory yet. Then upload the zip under Plugins, Add New Plugin, Upload Plugin.
2. Activate it.
3. Open Settings > Profotograaf and click "Connect to Profotograaf".
4. Confirm the code on the Profotograaf page that opens.

== Frequently Asked Questions ==

= How do I add the "Find your gallery" block? =

Add the block "Find your gallery" to a page. In the block settings, enter your Profotograaf address (for example `studio`), your Profotograaf subdomain (`studio.profotograaf.nl`) or your own domain (`photos.example.com`). The block works on a site that is not connected to your account. Until you enter an address, only editors see a note and visitors see nothing.

= Which address do I enter for a custom domain? =

The domain you connected in Profotograaf, for example `photos.example.com`. The button then opens `https://photos.example.com/client`, so your clients never leave your own domain.

= How do I show a gallery across the whole page? =

Add the "Full-page gallery" block, choose a gallery and a preset (Calm, Editorial or Playful), or choose Custom to set the sections yourself and pick a photo for a spot. In the page settings, under Template, choose "Profotograaf full page" to hide the site header and footer on that page. The template works with block themes and classic themes. To turn an existing gallery block into a full-page gallery, use Transform in the block toolbar.

= Do I need a Profotograaf account? =

Yes. Create one at https://profotograaf.nl.

= Why are my galleries hidden? =

Your account is on the Free plan, which shows a small "Powered by Profotograaf" link under galleries, and you have not accepted that yet. Tick the required checkbox in the notice in your WordPress admin and the galleries show. Visitors see nothing in the meantime. On a paid plan the link does not appear and nothing needs accepting.

= Can I remove the "Powered by Profotograaf" link? =

Not on the Free plan. A paid plan shows no link. The plugin stores your acceptance with the time and the plan, and drops it when your account moves to a paid plan.

= Does the plugin store my Profotograaf password? =

No. You approve the connection on profotograaf.nl. The plugin stores an access token and a refresh token in the WordPress options table and removes them when you disconnect or delete the plugin.

= How do I remove the connection completely? =

Click Disconnect on the settings page. The plugin asks Profotograaf to end the connection, which removes this site from the devices connected to your account, and deletes its tokens. If Profotograaf cannot be reached, the plugin deletes its tokens anyway; you can then remove the site under Connected apps in your Profotograaf account settings.

= How do I switch on the Profotograaf photo library? =

Connect the site, then open Settings > Profotograaf, General, and tick "Use Profotograaf photos in the editor". It is off by default, and while it is off the plugin requests no photos and shows no photo library anywhere. Only users who can upload files see the library. Importing needs the same permission.

= Where do I find my Profotograaf photos in the editor? =

In four places. In the block editor, Add block > Media has a Profotograaf category: click a photo to insert it as an Image block. Under Media > Import from Profotograaf you can search, filter by gallery, select several photos and import them in one go. The media modal (Add media, the Gallery block, the Image block, the classic editor) has a Profotograaf tab. In the Featured image panel, open the media modal and choose a Profotograaf photo to use it as the featured image. In the Media Library, the Source filter set to Profotograaf lists the photos you imported.

= Which photos are offered? =

The photos of galleries that are available and have "Allow embedding on other websites" switched on in Profotograaf. A gallery that does not allow embedding shows no photos. Photos are imported in the web size, at most 1600 px on the long side. Originals are not available. A photo of a watermarked gallery carries the watermark. Alt text comes from Profotograaf when it has one, and from the title otherwise.

= What does the plugin store on my site? =

A photo you use is downloaded once and stored in the Media Library as a normal attachment, with the hidden fields `_profotograaf_photo_id`, `_profotograaf_gallery_id` and `_profotograaf_version`. Using the same photo again reuses that copy. To tell what changed later, each copy also keeps `_profotograaf_origin` (imported or sent from your site), `_profotograaf_file_hash` and `_profotograaf_text_hash` (hashes of the file and the text as the plugin wrote them), and the marks `_profotograaf_sync_state`, `_profotograaf_sync_reason`, `_profotograaf_sync_since`, `_profotograaf_remote_version`, `_profotograaf_sync_decision` (who chose Keep or Stop watching, and when) and `_profotograaf_accepted_text`. The option `profotograaf_sync_counts` holds the counts shown in the notice. These fields hold no personal data besides the id of the user who made a decision. The plugin also keeps a list of your photos in the options table so the editor works when Profotograaf cannot be reached. The attachment details show the gallery the photo came from, with a link to it on Profotograaf. Deleting the plugin removes the list and leaves the photos in your Media Library.

= Can I import a photo again? =

Yes. Open the photo in the Media Library and click Re-import in the attachment details. The file is replaced with the current web size, the Media Library item and its id stay the same, and the image sizes are rebuilt. If the photo is gone from Profotograaf you get a notice and the copy stays as it is. A copy changed in both places has a "Resolve conflict" button instead.

= What happens when I remove a photo or gallery on Profotograaf? =

Imported copies stay on your site and keep working, because they are files in your Media Library. The plugin marks the copy and leaves the decision to you. It never removes a file or changes a copy by itself.

A copy gets one of these marks, shown in the "Profotograaf" column of the Media Library list and in the attachment details:

* Removed on Profotograaf: the photo or its gallery is gone there.
* Changed on Profotograaf: the file or the title, caption or alt text changed there.
* Changed in both places: it changed there and you edited the copy here.
* Kept: you chose to keep the copy as your own file.

The "Needs attention" filter in the Media Library list, a notice on the Media Library and Import screens, a section on the Import screen and Site Health show how many copies need a look. Each can be dismissed. The mark stays until you act.

For a copy removed on Profotograaf you can choose Keep, Stop watching (the plugin stops checking this copy, and "Watch again" starts it again) or Remove. Remove asks for confirmation and says how many posts use the file. The Import screen can remove all copies removed on Profotograaf in one go, after one confirmation. Removing a copy never deletes anything on Profotograaf.

For a copy changed on Profotograaf, Re-import takes the new file and "Update text" takes the new title, caption and alt text, field by field. For a copy changed in both places, "Resolve conflict" shows both versions side by side and offers Keep mine, Use Profotograaf's version (asks first when you edited the file) and Keep both (saves your version as a separate file). A change on Profotograaf is never applied without your click.

These actions use the photo list and the download the plugin already uses. They add no request to Profotograaf.

= What does Copy to Profotograaf do? =

It copies files from your Media Library to private galleries in your Profotograaf account, one gallery per month, named after your site title. It is off until you switch on "Copy the Media Library to Profotograaf" on the Copy to Profotograaf tab under Settings, Profotograaf. You choose what to copy: the files used on the site (the default), every file, or only the files you mark with the Media Library bulk action. Photos imported from Profotograaf are skipped. The copy runs in the background, so it can take a while on a large library. The files count towards your Profotograaf storage, and copying pauses for a day when it is full.

= Does the copy follow my edits and deletions? =

No. Each file is copied once, as it is when it is sent. Editing the file in WordPress later changes nothing on Profotograaf, and neither does deleting it. Switching copying off or deleting the plugin leaves the copies in your Profotograaf account until you delete them there. Treat it as a copy of your uploads, not as a mirror of your Media Library.

= How do I see what was copied? =

The Copy to Profotograaf tab shows a status line, the files that failed and the reason, and the buttons Copy now and Retry failed. The Media Library list has a Copy column per file, and Site Health reports files that could not be copied. The command `wp profotograaf backup run` copies the queue at once on hosts where WP-Cron runs rarely.

= What does the "Find your gallery" button do for my clients? =

It opens your client portal on Profotograaf, on your Profotograaf address or on your own domain, where clients sign in to see their galleries. The block is a plain link: it sends nothing to Profotograaf while your page loads.

= Does deleting a photo in WordPress delete it on Profotograaf? =

No. The plugin never deletes or changes anything on Profotograaf. Deleting an imported photo in the Media Library removes only the copy on your site, and you can import it again.

= What if Profotograaf cannot be reached? =

The library shows the last saved list with a notice, or an empty list with a message. Photos you already imported keep working and the editor keeps working.

= Photo changes are not checked on my host. What do I do? =

The hourly check runs from WP-Cron. Some hosts switch WP-Cron off (`DISABLE_WP_CRON`) and do not run it from the server. Site Health (Tools, Site Health) and the settings page then say that photo changes have not been checked for more than three hours. Use "Check now", or ask the host to run WordPress cron by adding this line to the crontab of the site, with your own address in place of the example:

`*/5 * * * * curl -fsS "https://example.com/wp-cron.php?doing_wp_cron" > /dev/null 2>&1`

= What happens to photos kept on Profotograaf when I deactivate or delete the plugin? =

They have no file on your site, so they show no image while the plugin is deactivated or after you delete it. Posts keep the image block, but the image is empty. Activating the plugin again brings them back. After a delete, install and connect the plugin again and use Convert to local in the Media Library.

To keep them, convert them to local first. While any exist, the plugin's row on the Plugins screen says how many there are and offers "Convert all to local". The conversion runs in the background through WP-Cron, 10 photos at a time, and the row shows how far it is when you reload the page. A photo that cannot be converted, for example because Profotograaf no longer serves it, stays kept on Profotograaf and is listed with the reason. For a large library, or on a host without WP-Cron, run `wp profotograaf virtual convert --user=<admin>` (add `--batch-size=<number>` to change the batch, `--dry-run` to only count). On a multisite network, run it for each site with `--url=<site address>`.

= Does it work on a WordPress multisite network? =

Yes. Every site in the network connects to Profotograaf on its own, because each site pairs with its own account and keeps its own settings. Network activation leaves each site disconnected. Network Admin, Settings, Profotograaf lists every site with its connection state and its failed enquiries, and links to each site's settings page.

== Screenshots ==

1. Connect your site to Profotograaf from Settings > Profotograaf.
2. Place a gallery with the gallery block.
3. Send clients to their galleries with the "Find your gallery" block.
4. Forward form enquiries to your Profotograaf inbox.
5. Add a Profotograaf photo from the Media tab of the block inserter.
6. Select several photos and import them under Media > Import from Profotograaf.
7. Choose a Profotograaf photo as the featured image in the media modal.

== Changelog ==

= 0.2.12 =
* Release: this version carries the changes listed under 0.2.11. Version 0.2.11 was never released, because one of its release checks failed on a test setup problem.

= 0.2.11 =
* Security: the connection tokens are encrypted in the options table with a key derived from the security keys in wp-config.php. Tokens stored by an earlier version are encrypted when an administrator opens an admin screen after the update, or at the next token refresh. If those keys change, the plugin asks you to connect again.
* Security: the pairing flow follows an approval link only when it points to the Profotograaf platform host. Any other link falls back to the platform's own approval page.
* Security: the gallery list, photos and preview routes of the block editor check that the user can edit the post being edited, and switching a gallery on for embedding also needs the Editor role or higher. Contributors no longer see the connected account's galleries.

= 0.2.10 =
* Add: three block patterns, Wedding story, Services with gallery and Testimonials with photos, and a Photography pattern category next to Profotograaf.
* Add: a core-only version of each pattern, built from core blocks and a link to the gallery block plugin, for the WordPress.org pattern directory. A test renders the patterns on the Twenty Twenty-Five theme.
* Change: the zip leaves out the folders for the separate Block Directory plugin and the pattern directory files.

= 0.2.9 =
* Change: every drop-down of the plugin lists its options alphabetically in the site language, with the default choice first. Options with a natural order, such as aspect ratios, column counts and On before Off, keep it.
* Fix: the daily usage event takes its destination and key from the platform status answer instead of a key built into the plugin, so connected sites no longer get a 401 for it. Without that destination no usage event is sent.

= 0.2.8 =
* Change: galleries drawn by the embed script use embed 0.6.1. Masonry columns come out more even, and the last row of the original-ratio grid fills the width.
* Docs: the virtual attachment notes record a run against the real platform, including a watermarked gallery and how long an image stays served after a gallery is unpublished.

= 0.2.7 =
* Fix: a gallery with random order is drawn on the server from a seed, so the page no longer holds an empty space until the script runs. A cached page keeps its order.
* Fix: the suggested privacy policy text for Copy to Profotograaf says the GPS position is removed from each copy and that only JPEG, PNG, WebP and GIF images are copied.
* Change: anonymous usage events, when you share them, are sent with a new ingest key. The old key keeps working.

= 0.2.6 =
* Fix: Copy to Profotograaf removes the GPS position from every copy before it leaves your site, as sending Media Library files already did. Earlier versions sent the file as stored. Only JPEG, PNG, WebP and GIF images are copied now. RAW files, videos, HEIC, AVIF and TIFF are skipped with the reason "Its location data cannot be removed, so it is not copied." The setting stays off until you switch it on.

= 0.2.5 =
* New: installs from the GitHub release zip see "update available" on the Plugins screen and update in one click, keeping settings and the connection. The check asks GitHub at most once every 12 hours. The build for the wordpress.org directory has no update source.
* Fix: the Dismiss link on the reconnect, waiting and new forms enquiry notices now stores the dismissal.
* Fix: an enquiry that fails again after a retry sends the fallback mail again.

= 0.2.4 =
* Fix: enquiries waiting to be sent are all retried, also when many failed enquiries are stored (job store in includes/leads).
* Fix: a rejected refresh request (HTTP 400) keeps the connection. Only a 401 answer disconnects.
* Fix: the token refresh lock has an owner and an expired lock is taken over by one request only. A run releases only its own lock.
* Fix: changing a connection flag no longer writes back an older token pair.

= 0.2.3 =
* Fix: the browser tests expect the server-drawn gallery after a failed platform call, so the release build completes. Same plugin code as 0.2.0, 0.2.1 and 0.2.2, which were never published.

= 0.2.2 =
* Fix: the release build now runs its browser tests to the end. Same plugin code as 0.2.0 and 0.2.1, which were never published.

= 0.2.1 =
* Fix: the release workflow could not start its browser tests, so 0.2.0 was never published. 0.2.1 carries the same plugin code.

= 0.2.0 =
* New: galleries are drawn on the server, so they show before the embed script loads and keep a fallback link without it.
* New: the approval link carries the connect surface and ref.
* New: release markers are sent on error events.

= 0.1.0 =
* New: on the Free plan the owner accepts the "Powered by Profotograaf" link once, with a required checkbox. The gallery block, the full-page gallery block and the shortcode show nothing to visitors until then. The acceptance is stored with its time and plan, dropped when the account moves to a paid plan, and asked again after a downgrade. Galleries keep showing while the plan is unknown, and the admin sees a notice. The status call now carries the account plan.
* Fix: the Dutch translation calls the Masonry layout "masonry" instead of "metselwerk", and the installation steps send you to the signed-in download on profotograaf.nl, then the zip upload, since the plugin is not in the plugin directory yet.
* Change: galleries no longer load JavaScript from profotograaf.nl. The interactive layer is the `@profotograaf/embed` package, built into the plugin (`build/embed/`) and served from your site. The daily lookup of the script version is gone, and so are the "Re-check the embed version" button and the version line in Site Health information.
* New: the FAQ and the README say what Copy to Profotograaf does and that it is a copy that does not follow later edits or deletions, and what the Find your gallery button opens for clients.
* New: a copy changed in both places has a Resolve conflict dialog with the two images side by side, the text fields compared, and Keep mine, Use Profotograaf's version and Keep both. Update text takes chosen title, caption and alt text fields only.
* New: copies that need attention show in a Profotograaf column and a Needs attention filter in the Media Library, a dismissible notice, a section on the Import screen with a bulk Remove for copies removed on Profotograaf, and Site Health.
* New: Keep, Stop watching, Watch again and Remove for a copy removed on Profotograaf. Remove asks first and names how many posts use the file.
* New: the FAQ, the Privacy section and the suggested policy text describe the sync marks and the hidden fields behind them.
* New: Copy to Profotograaf runs. With it switched on, WP-Cron checks the existing Media Library 200 items at a time, queues new files under the chosen scope, and sends queued files every five minutes for up to 20 seconds, one file per request, into one private gallery per month. Full storage pauses copying for a day. When Profotograaf asks to wait, copying waits 5, 15 and then 60 minutes, or as long as Profotograaf says. An upload without a clear answer is not sent again on its own. A checksum record that survives uninstall stops a reinstall from copying a file twice. `wp profotograaf backup run` sends the queue in the foreground.
* New: Copy to Profotograaf tab in the settings, with "Copy the Media Library to Profotograaf" (off by default) and the scope: files used on the site, every file, or only the files you mark. The tab, readme.txt and the suggested privacy policy text say what is sent and where, and that the copies stay on Profotograaf after uninstall. Uninstall removes the copy fields on Media Library items.
* New: "Keep photos on Profotograaf" setting, off by default. With it on, Media > Import from Profotograaf offers "Keep on Profotograaf" next to Import: the photo is added to the Media Library without a download and shown from Profotograaf. The screen and the setting explain that a photo you unpublish can keep showing from edge and browser caches. Only users who can upload files can use it.
* New: "Convert to local" for photos kept on Profotograaf, as a row action and a bulk action in the Media Library list view and as a button in the attachment details. It downloads the photo into the Media Library like Import, with the usual sizes, and keeps the attachment, so posts that use it keep working. A photo Profotograaf no longer lists gets a notice that offers the conversion while Profotograaf still serves it. Photos kept while the setting was on stay convertible after you switch it off.
* New: before you deactivate or delete the plugin, the Plugins screen offers "Convert all to local" for photos kept on Profotograaf, which have no file on your site and lose their image without the plugin. It runs in the background through WP-Cron, 10 at a time, and shows its progress in the plugin's row. `wp profotograaf virtual convert` does the same from the command line. Deleting the plugin leaves those photos in the Media Library and sends the site admin one short note with how many photos and backup copies stay on Profotograaf.
* New: photos kept on Profotograaf follow the change list of Profotograaf once an hour, with their own cursor stored on your site. A photo deleted on Profotograaf and a gallery that stops being available (deleted, a password, expired, embedding switched off) mark the kept photos as no longer served, and a gallery that comes back clears the mark. When the change list asks for a full check, the plugin reads the whole photo list once. A failed check changes nothing.
* New: "Check now" for photo changes on the settings page and the Import screen, a "last checked" line, and one background check from the Media Library, the Import screen and the settings page when the last check is more than six hours old. Site Health and the settings page notice name a photo change check that has not run for three hours and show the crontab line, for hosts without WP-Cron.
* New: the plugin checks Profotograaf for changes to imported photos once an hour in the background, with the cursor stored on your site, and hands them to the reconcile step. When the change list asks for a full check, copies are reconciled 50 at a time. The check follows the connection, so it keeps running when "Use Profotograaf photos in the editor" is off. It only records states and never deletes anything.
* Fix: the reconcile step no longer reads every imported original on each run. A file is hashed only when Profotograaf lists another version or other text than the copy holds.
* New: documentation for sending Media Library files: the External services entry names every request, the Privacy section and the suggested policy text say what location data is removed (and that other metadata is sent), which files are not sent and what stays after uninstall, and the README has a section for it.
* New: a reconcile step that decides, for every photo imported from Profotograaf, whether it is in sync, changed on Profotograaf, missing there or edited on both sides. It only records a state in the plugin's own attachment meta and never deletes or changes a file. Nothing is flagged from an outdated photo list, a failed request or after the site connected to a different account. No screen or schedule uses it yet.
* New: send Media Library files to Profotograaf, off by default. Link galleries under Settings > Profotograaf, then choose a linked gallery on a file, with a bulk action, or switch on automatic sending for one gallery. Files are sent one at a time in the background with retries, and GPS location data is removed first. Title, caption and alt text changes are sent along afterwards, a failed file is reported in Site Health, and a file sent from this site cannot be re-imported over itself.
* New: API client calls to create a gallery, upload a file to a gallery and update a photo's title, caption and alt text on Profotograaf. A full storage (413) is reported as its own error. No screen uses them yet.
* New: photos imported from Profotograaf now carry a baseline of what the plugin wrote (file, and title, caption and alt text), so a later check can tell an edited copy from an untouched one. Copies imported earlier get their baseline from their current values in the admin, so edits made before the update are not detected. Nothing is sent anywhere.
* New: the plugin asks for the galleries:write permission when it connects, for sending Media Library files to Profotograaf later. A connection made earlier keeps working. Only a site that switches sending on is asked to connect again, when the stored permissions lack it or Profotograaf refuses a write call (403).
* New: a review notice on the dashboard and the settings page, for administrators, once Profotograaf says your site has earned the request (a client downloaded photos, or your galleries were viewed 10 times). Leave a review opens the plugin's review page on WordPress.org, Later hides the notice for 14 days and Don't ask again removes it for good. Your choice is reported to Profotograaf with the next status call, and kept when that call fails.
* Change: the error reporting destination (address, project and key) comes from the Profotograaf status call. Without it the plugin sends no error reports, and the opt-in for anonymous usage data still gates everything. The key built into the plugin for errors is removed.
* Fix: a fixed photo shape no longer turns masonry into a square grid. Masonry keeps each photo's own shape and ignores the Photo shape of the block, the shortcode and the site-wide setting; the plugin sends no ratio for it. In the block editor the Photo shape control gives way to the hint "Masonry keeps each photo's own shape." when the layout is masonry, also when the site default layout is masonry. The Photo shape setting on the Galleries tab says it applies to grid and slideshow.
* Fix: a gallery whose layout on Profotograaf is not grid, masonry or slideshow (parallax, filmstrip, justified and others) was drawn as a square grid. A block left on the site default now shows it in the closest layout the site can draw: masonry for justified, mosaic and light table, slideshow for parallax, direct, cinema, filmstrip and slideout, grid for the rest. The plugin reads the layout from its stored gallery list, so a page view makes no extra request.
* New: under the Layout control the editor says what the site default means for the gallery, for example "Parallax on Profotograaf, shown as Slideshow on your site". A layout the plugin does not know is shown as a grid, and the hint says so. A gallery drawn as masonry also hides the Photo shape control.
* New: the Default gallery layout setting has a Profotograaf default choice, which is now the default.
* Fix: the duotone filter of the Gallery block (Styles) now tints the photos. The plugin passes the block's duotone, a preset or two colours, to the site embed, and a block without a duotone keeps the site-wide one.
* Fix: a gallery that draws nothing no longer leaves a blank box for 8 seconds before the page jumps. When embed.js reports that the gallery is empty or failed (`data-pf-state` and the `profotograaf:state` event), the reserved space is released at once and a failed gallery shows its fallback link right away. An older embed.js keeps the 8 second release.
* New: the Gallery block is wide by default, so a new gallery uses more of the screen on themes that support wide blocks.
* New: when you set only Columns, tablets show at most 3 columns, and phones at most 2 columns in a grid or 1 in masonry. A tablet or phone value you set still wins, and the editor shows the values that apply.
* Fix: the Photo shape control no longer offers Original for the grid layout, because the grid draws square photos. A grid block that already uses Original keeps working.
* New: a gallery without photos that can be shown has an empty state. In the editor the block shows "This gallery has no photos that can be shown on your site." with a hint (photos still processing, videos, or file types the site embed cannot show yet), based on the real photo count of the public embed payload (`GET /profotograaf/v1/galleries/{id}/showable`), and the picker reads "0 visible" for a gallery listed without photos. On the site the block holds no reserved space and shows no failed message, also when embed.js draws zero photos. People who can edit the post see a short hint there. The fallback link of a failed gallery stays visible inside the block.
* New: the plugin tells Profotograaf its version, the WordPress version and the PHP version when you connect, and once a day while connected. Profotograaf answers with the review prompt and error reporting settings, which the plugin stores. A failed call keeps the last answer.
* Internal: the connection keeps the list of scopes the platform granted. A site paired earlier fills it with one background token refresh, without a prompt.
* Fix: the "Load more photos" button in the media modal tab shows only when more photos are left.
* Fix: the suggested privacy policy text now says that usage data and error reports are sent when the site owner opts in.
* New: user documentation for the photo library (README, FAQ, privacy text) and an External services entry that lists the requests it makes.
* New: choose a Profotograaf photo as the featured image from the Featured image panel. The photo is stored in the Media Library once, the post gets a normal attachment as its featured image, and choosing the same photo on another post reuses that copy.
* New: the attachment details of a photo imported from Profotograaf link to its gallery on Profotograaf and offer a Re-import button. Re-import replaces the file with the current web size, keeps the Media Library item and its id, rebuilds the image sizes and deletes the old files. When the photo is no longer on Profotograaf you get a notice and the copy stays as it is. Route: `POST /profotograaf/v1/photos/reimport`.
* New: a Profotograaf tab in the media modal, which feeds the Gallery block, the Image block, the classic editor and the featured image box. It shows only with "Use Profotograaf photos in the editor" on and for users who can upload files. Search, filter by gallery, select several photos where the screen allows it, and choose the usual button: the photos are stored in the Media Library once and the screen receives normal attachments. If Profotograaf cannot be reached the tab shows a message and the other tabs keep working.
* Fix: importing the same Profotograaf photo twice at the same time creates one Media Library item. A photo download that Profotograaf redirects elsewhere is refused.
* New: a Profotograaf category in the block editor's Media tab (Add block > Media), only with "Use Profotograaf photos in the editor" on and for users who can upload files. Adding a photo stores it in the Media Library once, through a short-lived, signed link on your own site, and adding it again reuses that copy. If Profotograaf cannot be reached the list stays empty and the editor keeps working.
* New: Media > Import from Profotograaf, a screen for users who can upload files, shown only with "Use Profotograaf photos in the editor" on. Search your photos, filter by gallery, select several and import them with progress and per-photo errors. The Media Library gets a Source filter (Profotograaf) and imported photos show their gallery in the attachment details.
* New: REST route `POST /profotograaf/v1/photos/import` (up to 50 photos per request, taken from the stored photo list) and a `gallery` filter on `GET /profotograaf/v1/photos`.
* New: REST route `GET /profotograaf/v1/photos` for editors who can upload files, with search and paging over the photo library. It answers only while "Use Profotograaf photos in the editor" is on, and marks the list as stale when Profotograaf cannot be reached.
* New: import a Profotograaf photo into the Media Library (web size, once per photo, for users who can upload files, only with "Use Profotograaf photos in the editor" on). Imported photos stay when the plugin is deleted.
* New: the photo library behind "Use Profotograaf photos in the editor" reads your embeddable photos from Profotograaf into a stored list, refreshed twice a day while the setting is on. The stored list is used when Profotograaf cannot be reached.
* New: "Use Profotograaf photos in the editor" setting, off by default. Later releases use it to offer your Profotograaf photos in the editor. Nothing is requested while it is off.
* First version: connect to Profotograaf, settings page and the API client other features build on.
* New: "Find your gallery" block that links clients to the client portal.
* New: leave photos out of a gallery block (Photos panel) or shortcode (`exclude`). The editor lists up to 500 photos of the gallery, 200 per request.
* Dutch (nl_NL) and English.
* New: starting a connection sends the site address, site title, administrator email address and site language, so Profotograaf can prefill a new account.
* Connect adds this site to the sites allowed to embed your pages, Disconnect removes the site from your account's devices, and the gallery script ships with the plugin.

== Upgrade Notice ==

= 0.2.12 =
Security update: encrypted connection tokens, a host check on the approval link and permission checks on the gallery routes of the block editor. Version 0.2.11 was never released.

= 0.2.11 =
Security update: encrypted connection tokens, a host check on the approval link and permission checks on the gallery routes of the block editor.

= 0.2.10 =
Three new block patterns and a Photography pattern category.

= 0.2.9 =
Drop-downs list their options alphabetically, and the daily usage event no longer fails with a 401.

= 0.2.8 =
Galleries use embed 0.6.1 with more even masonry columns and a filled last row in the original-ratio grid.

= 0.2.7 =
Random galleries render in order on the server, and the privacy policy text for copying matches what the plugin sends.

= 0.2.6 =
Copy to Profotograaf now removes the GPS position from copied images and skips file types it cannot clean. Update before you switch copying on.

= 0.2.5 =
Updates now appear on the Plugins screen for the GitHub zip, plus two enquiry fixes.

= 0.2.4 =
Fixes in enquiry sending and in keeping the connection after a token refresh.

= 0.2.3 =
Same plugin as 0.2.0, which was never published.

= 0.2.2 =
Same plugin as 0.2.0, which was never published.

= 0.2.1 =
Same plugin as 0.2.0, which was never published.

= 0.2.0 =
Galleries are drawn on the server. Free accounts accept the Powered by link once before galleries show to visitors.

= 0.1.0 =
First release.
