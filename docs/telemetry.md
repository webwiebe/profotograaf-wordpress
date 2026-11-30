# Telemetry Design

## Overview

The Profotograaf plugin sends usage and error telemetry when the site owner explicitly opts in. This document defines what data is collected, how it is protected, where it goes, and how owners can revoke consent at any time.

Telemetry is off by default. It respects Do Not Track (DNT) and Global Privacy Control (GPC) headers when available. No data is sent without consent. Revoking consent stops sending immediately and clears queued payloads.

## What We Collect

### Usage telemetry (daily batch)

Every 24 hours, one batch contains:

- **Installation identifier**: a random UUID assigned on first connect, rotated on disconnect
- **Plugin version**: the installed version of Profotograaf
- **WordPress version**: the major and minor version (not micro)
- **PHP version**: the major and minor version (not micro)
- **Site locale**: the WordPress locale, for example `nl_NL` or `en_US`
- **Active modules**: a list of enabled Profotograaf modules (for example: `gallery_embed`, `leads`, `client_galleries`, `full_page_gallery`)
- **Refresh outcomes**: count of successful, failed and retried token refresh attempts in the last 24 hours
- **Delivery outcomes**: count of successful and failed lead deliveries in the last 24 hours
- **Error codes**: a count of each distinct error code encountered during token refresh or lead delivery

No other fields are included. Every count begins at zero if no events occurred.

### Error telemetry (when an error occurs)

When a plugin error is reported (see "Error collection" below), the event contains:

- **Error code**: the slug that identifies this error type (for example: `api_timeout`, `invalid_token`, `lead_delivery_failed`)
- **HTTP status code**: when a request failed, the HTTP status code (0 if no response)
- **Error location**: the file name and line number where the error was handled
- **Plugin version**: the installed version of Profotograaf
- **WordPress version**: the major and minor version (not micro)
- **PHP version**: the major and minor version (not micro)
- **Timestamp**: when the error was detected

Additional context is removed: no access tokens, no API responses, no request bodies, no stack traces containing variables, no file paths outside the plugin directory.

Error events are rate-limited and deduplicated by (error_code, error_location, http_status). A fingerprint is reported once per 24 hours, and at most 10 new fingerprints are reported per hour.

## What We Never Collect

Never collected, even from error events:

- Site URL or domain name
- Page URLs that users visit
- User accounts, names or email addresses (except as context when a form submission failed, and only the field name, not the value)
- Gallery content (titles, photos, descriptions, lead data)
- Lead form submissions (names, email addresses, phone numbers, message text)
- IP addresses (except the server logs of the destination, which is outside the plugin)
- Cookies or session identifiers
- Request or response bodies from API calls
- File paths or code outside the plugin directory

## Destination and Endpoint

Telemetry goes to two services operated by the plugin author, one request per event:

| Data | Service | Base URL | Request |
|------|---------|----------|---------|
| Error events | BugBarn | from the platform status call, for example `https://bb.profotograaf.nl` | `POST /api/v1/events` |
| Daily usage | FunnelBarn | from the platform status call, for example `https://f.profotograaf.nl` | `POST /api/v1/events` |

The plugin appends `/api/v1/events` to the base URL. Both destinations (`endpoint`, `project`, `key`, `environment`) come from the platform status call: the `error_reporting` block for errors and the `usage_reporting` block for the daily usage event. Without its block nothing of that kind is sent, and a new status answer replaces the stored blocks, so a rotated key reaches the site without a plugin update. Each base URL can be replaced with a filter, and an empty string turns that destination off:

```php
add_filter( 'profotograaf_telemetry_endpoint', function () {
    return 'https://errors.example.com';
} );
add_filter( 'profotograaf_telemetry_usage_endpoint', function () {
    return 'https://usage.example.com';
} );
```

`profotograaf_telemetry_endpoint` sets the error destination and `profotograaf_telemetry_usage_endpoint` sets the usage destination.

If an endpoint is empty, nothing is sent to it even when consent is given.

## Authentication and Batching

Both services take an ingest-only collector key. The key can write events and cannot read anything. Both keys come from the status call, and the plugin source holds none. The plugin sends no `Authorization` or `x-api-key` header, both services answer 401 to them.

| Service | Headers |
|---------|---------|
| BugBarn | `X-BugBarn-Api-Key` and `X-BugBarn-Project`, both from the status call block |
| FunnelBarn | `X-FunnelBarn-Api-Key` and `X-FunnelBarn-Project`, both from the `usage_reporting` block |

Common rules:

- **Frequency**: once every 24 hours, via WP-Cron scheduled job `profotograaf_send_telemetry_batch`. The job queues one usage event and one event per error, then sends the queue.
- **Format**: JSON POST, content-type `application/json`. A service answers 202 when it accepts an event.
- **Timeout**: 10 seconds (respects the `profotograaf_http_timeout` filter)
- **Retry**: a failed send is attempted up to 3 times in total. The first retry waits 5 seconds and the second 10 seconds. After the third failed attempt the queue is dropped.
- **Throttling**: on a 429 or 503 answer the plugin stops sending until the time in the `Retry-After` header (five minutes without one, at most one day) and keeps the queue. These answers do not count towards the 3 attempts.

### Usage event (FunnelBarn)

One `daily_usage` event per day. The install id is the session id. Counters stay numbers, the module list is one comma-separated string and every error code becomes a `error_code_<code>` count.

```json
{
  "name": "daily_usage",
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "environment": "production",
  "properties": {
    "plugin_version": "0.2.0",
    "wordpress_version": "6.9",
    "php_version": "8.3",
    "locale": "en_US",
    "active_modules": "client_galleries,gallery_embed,leads",
    "refresh_success": 24,
    "refresh_failed": 0,
    "refresh_retried": 0,
    "delivery_success": 15,
    "delivery_failed": 2,
    "error_code_lead_delivery_timeout": 1
  }
}
```

### Error events (BugBarn)

- **Timing**: queued with the daily job
- **Rate limiting**: one per (error_code, error_location, http_status) per 24 hours, and at most 10 new fingerprints per hour
- **Format**: one BugBarn event per error, at most 50 per day (the newest are kept). The plugin stores them in `profotograaf_telemetry_queued_errors` until the daily job runs. The error code is the `body`, the exception type and the message. The stack trace has one frame, the plugin file and line.

```json
{
  "body": "lead_delivery_timeout",
  "severityText": "error",
  "timestamp": "2024-10-01T09:30:00Z",
  "exception": {
    "type": "lead_delivery_timeout",
    "message": "lead_delivery_timeout",
    "stacktrace": [
      { "function": "unknown", "filename": "includes/leads/class-delivery.php", "lineno": 87 }
    ]
  },
  "attributes": {
    "install_id": "550e8400-e29b-41d4-a716-446655440000",
    "http_status": 0,
    "error_location": "includes/leads/class-delivery.php:87",
    "plugin_version": "0.2.0",
    "release": "profotograaf-wordpress@0.2.0",
    "wordpress_version": "6.9",
    "php_version": "8.3",
    "surface": "wordpress"
  }
}
```

`surface` is the fixed value `wordpress`, so BugBarn can count issues per product surface. It carries no data about your site.

`release` is `profotograaf-wordpress@` and the plugin version, so BugBarn can show which version an error occurs in. It adds no data: it repeats `plugin_version`. An event without a plugin version carries no `release`.

## Error Collection

Errors are collected from these hooks and processes:

- `profotograaf_refresh_succeeded`: triggered when a token refresh stored a new pair (counted as `refresh_success`)
- `profotograaf_refresh_retried`: triggered when a request is sent again with a refreshed token after a 401 (counted as `refresh_retried`)
- `profotograaf_refresh_failed`: triggered when token refresh fails
- `profotograaf_lead_failed`: triggered when lead delivery fails
- `profotograaf_lead_delivered`: triggered when a lead is sent successfully
- `profotograaf_lead_skipped`: triggered when a lead is skipped
- `profotograaf_lead_not_queued`: triggered when a lead cannot be queued

Additionally, errors logged to the WordPress error log (via `WP_Error` with a plugin-specific error code) are scraped and included.

Each error event is processed through scrubbing to ensure no tokens, URLs, email addresses or sensitive data leak into the telemetry. Scrubbing replaces common patterns:

- Tokens and API keys: replaced with `[TOKEN]`
- Email addresses: replaced with `[EMAIL]`
- URLs and domains: replaced with `[URL]`
- File paths outside the plugin directory: replaced with `[PATH]`

## Data Retention

The telemetry destination (server) retains:

- **Usage telemetry**: 13 months
- **Error events**: 13 months

Older data is deleted automatically. The plugin has no way to delete telemetry that was already sent (see "Revoke and Data Deletion" below). Whether the platform should offer a deletion request is open in #313.

The plugin itself keeps in `wp_options`:

- `profotograaf_install_id`: the random UUID, used to identify this installation across telemetry events
- `profotograaf_telemetry_queued_*`: pending batches (cleared on successful send or after 3 failed attempts)

Both are removed when the plugin is uninstalled (see `uninstall.php`).

## Opt-In and Consent

### Initial consent prompt

After the site owner connects to Profotograaf for the first time, the plugin displays a one-time, dismissible consent prompt on the WordPress admin. The prompt:

- Explains that the plugin will send anonymous usage and error data to improve quality
- Includes a link to this document (`docs/telemetry.md`)
- Offers an "Enable telemetry" button and a "Not now" button
- Does not appear on sites that have never connected

The prompt can be dismissed without enabling telemetry. Choosing "Not now" does not prevent the prompt from appearing again the next week.

### Consent setting

The setting `profotograaf_telemetry_enabled` in WordPress options controls telemetry:

- **Default**: false (off)
- **Translatable name**: "Share anonymous usage data"
- **Description**: "Help improve Profotograaf by sharing anonymous usage and error data. This is optional and you can turn it off at any time. No personal information is collected. Turning it off stops sending at once and deletes data that is waiting to be sent."
- **Link**: a link labelled "What is shared" to `docs/telemetry.md` (`Settings_Schema::TELEMETRY_DOC_URL`)

The setting is visible in the WordPress settings screen under Settings > Profotograaf.

### Programmatic control

Hosts can force telemetry off with the filter:

```php
add_filter( 'profotograaf_telemetry_enabled', '__return_false' );
```

### Consent with Do Not Track and Global Privacy Control

If the WordPress site receives a request with the DNT or GPC header set, the plugin respects it:

- When `DNT: 1` or `Sec-GPC: 1` is detected, telemetry is not sent in that request context (though the batch is still queued)
- For scheduled telemetry (WP-Cron), DNT and GPC are not checked (the job runs in the background with no HTTP client context)

Hosts should respect Do Not Track via `$_SERVER['HTTP_DNT']` and Global Privacy Control via `$_SERVER['HTTP_SEC_GPC']` if their use case requires it.

## Revoke and Data Deletion

### Revoking consent

Toggling `profotograaf_telemetry_enabled` off:

- Stops all telemetry immediately (queued batches are discarded)
- Does not delete already-sent telemetry (cannot be recalled)
- Can be toggled back on at any time

### Disconnecting the plugin

When the site disconnects from Profotograaf (the `profotograaf_disconnected` hook fires):

- The install ID is rotated (a new UUID is generated)
- All queued telemetry is discarded
- Already-sent telemetry is not deleted (it is associated with the old install ID)

A new install ID means the old telemetry is no longer associated with this WordPress site.

### Uninstalling the plugin

When the plugin is uninstalled and `keep_data_on_uninstall` is off (the default):

- All telemetry options are removed (`profotograaf_install_id`, `profotograaf_telemetry_enabled`, `profotograaf_telemetry_queued_*`)
- Already-sent telemetry remains on the server (cannot be deleted by the plugin)

Hosts can request deletion of a specific install ID's data by contacting the telemetry endpoint operator.

## readme.txt External services entry

Add the following section to the External services section in `readme.txt`:

```
= Telemetry =

When you opt in to telemetry, Profotograaf sends anonymous usage and error data daily to https://f.profotograaf.nl (usage) and https://bb.profotograaf.nl (errors), or to the endpoints you configure. The data includes plugin, WordPress and PHP versions, locale, active modules, counts of successes and failures, and anonymized error codes. The site URL, user data, and gallery or lead content are never sent. The data is retained for 13 months. You can revoke consent by disconnecting from Profotograaf or toggling the telemetry setting off. That stops sending and deletes what is still waiting to be sent. Data that was already sent is deleted after 13 months. See the telemetry design document for full details.
```

For the default configuration, also add:

```
The default destinations are https://bb.profotograaf.nl (BugBarn, errors, handed out by the platform) and https://f.profotograaf.nl (FunnelBarn, usage, also handed out by the platform). Both are operated by the plugin author.
```

## Summary

| Aspect | Detail |
|--------|--------|
| **Consent** | Off by default, opt-in required, one-time prompt after connect |
| **What is sent** | Plugin, WordPress, PHP versions, locale, module list, refresh/delivery counts, error codes |
| **What is not sent** | Site URL, user data, lead content, gallery content, IP addresses, tokens |
| **Destination** | Errors to BugBarn (`bb.profotograaf.nl`), usage to FunnelBarn (`f.profotograaf.nl`), both filterable |
| **Frequency** | Daily batch via WP-Cron, 24-hour batching window |
| **Authentication** | Ingest-only collector keys in the `X-BugBarn-Api-Key` and `X-FunnelBarn-Api-Key` headers |
| **Retry** | Up to 3 attempts with exponential backoff on failure, a pause on 429 and 503 |
| **Revoke** | Toggle off in settings, or disconnect (rotates install ID) |
| **Retention** | 13 months on server, removed when plugin uninstalls locally |
| **Identifier** | Random install UUID, rotated on disconnect |
| **Rate limiting** | One error per fingerprint per 24 hours, at most 10 new fingerprints per hour |
| **Respects** | Do Not Track, Global Privacy Control, WordPress preferences |

## Proof contract

- [ ] Telemetry is off by default, and nothing is queued or sent before the owner opts in, and a host can force telemetry off with `profotograaf_telemetry_enabled` and cannot force it on. Evidence: `tests/unit/Telemetry_Test.php::test_telemetry_is_off_by_default_and_the_entry_links_the_design_doc`, `tests/unit/Telemetry_Test.php::test_nothing_is_queued_or_sent_before_the_owner_opts_in` and `tests/unit/Telemetry_Sender_Test.php::test_nothing_is_posted_without_consent` and `tests/unit/Telemetry_Test.php::test_a_host_can_force_telemetry_off` and `tests/unit/Telemetry_Test.php::test_a_host_cannot_force_telemetry_on`.
- [ ] The consent prompt shows only on a connected site, with both buttons and the link to this document, and "Not now" hides it for a week. Evidence: `tests/unit/Telemetry_Test.php::test_a_connected_site_sees_the_prompt_with_both_buttons_and_the_doc_link`, `tests/unit/Telemetry_Test.php::test_no_prompt_on_a_site_that_has_not_connected` and `tests/unit/Telemetry_Test.php::test_not_now_hides_the_prompt_for_a_week_and_leaves_telemetry_off`.
- [ ] Opting in through the prompt turns telemetry on and removes the prompt, and opting out on the settings screen clears the queued batches. Evidence: `tests/e2e/telemetry.spec.js` (`opting in through the prompt turns telemetry on and removes the prompt`, `opting out on the settings screen clears the queued batches`).
- [ ] The usage payload holds only the allow-listed fields. Evidence: `tests/unit/Telemetry_Sender_Test.php::test_the_payload_contains_only_allow_listed_fields`.
- [ ] The daily run posts one `daily_usage` event to FunnelBarn, and each error becomes one BugBarn event. Evidence: `tests/unit/Telemetry_Sender_Test.php::test_the_daily_run_posts_a_funnelbarn_usage_event` and `tests/unit/Telemetry_Sender_Test.php::test_each_error_is_one_bugbarn_event_and_needs_consent`.
- [ ] Destinations and keys come from the platform status call, the plugin holds no key, and without a block nothing of that kind is sent. Evidence: `tests/unit/Telemetry_Sender_Test.php::test_the_plugin_holds_no_usage_key_or_default_usage_endpoint`, `tests/unit/Telemetry_Sender_Test.php::test_without_an_error_reporting_block_no_error_is_sent` and `tests/unit/Telemetry_Sender_Test.php::test_without_a_usage_reporting_block_no_usage_event_is_sent`.
- [ ] The two endpoint filters replace the base URLs, and an empty one turns that destination off. Evidence: `tests/unit/Telemetry_Sender_Test.php::test_the_endpoints_come_from_filters` and `tests/unit/Telemetry_Sender_Test.php::test_an_empty_or_invalid_endpoint_sends_nothing`.
- [ ] A fingerprint is reported once per 24 hours, at most 10 new ones per hour, and events per batch are capped to the newest. Evidence: `tests/unit/Error_Reporter_Test.php::test_a_repeated_fingerprint_is_sent_once_per_day`, `tests/unit/Error_Reporter_Test.php::test_new_fingerprints_are_capped_per_hour` and `tests/unit/Error_Reporter_Test.php::test_events_per_batch_are_capped_to_the_newest`.
- [ ] No token, email address or URL reaches the queue. Evidence: `tests/unit/Error_Reporter_Test.php::test_no_token_email_or_url_reaches_the_queue` and `tests/unit/Scrubber_Test.php::test_emails_become_email`.
- [ ] A failed batch retries with backoff and is dropped after 3 attempts, and a 429 or 503 pauses sending without losing the queue, and requests with Do Not Track or Global Privacy Control keep the queue unsent. Evidence: `tests/unit/Telemetry_Sender_Test.php::test_a_failed_batch_stays_queued_and_retries_with_backoff_then_is_dropped` and `tests/unit/Telemetry_Sender_Test.php::test_a_429_pauses_sending_until_retry_after_and_keeps_the_queue` and `tests/unit/Telemetry_Sender_Test.php::test_do_not_track_and_global_privacy_control_keep_the_queue_unsent`.
- [ ] Revoking consent clears the queue, and disconnecting rotates the install id and clears what waits. Evidence: `tests/unit/Telemetry_Test.php::test_revoking_clears_the_queue` and `tests/unit/Telemetry_Sender_Test.php::test_a_disconnect_rotates_the_install_id_and_clears_what_waits`.
- [ ] Uninstalling removes the telemetry options with the other `profotograaf_` options. Evidence: none yet for the telemetry options by name (manual: set `profotograaf_install_id` and `profotograaf_telemetry_queued_errors`, uninstall, and check `wp_options`); `tests/unit/Uninstall_Test.php::test_uninstall_removes_the_data_of_every_subsite_including_beyond_the_first_hundred` covers the shared prefix removal.
