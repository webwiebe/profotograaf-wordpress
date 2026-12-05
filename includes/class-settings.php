<?php
/**
 * Plugin settings.
 *
 * @package Profotograaf
 */

namespace Profotograaf;

defined( 'ABSPATH' ) || exit;

/**
 * Reads, resolves and sanitises the plugin settings (option
 * `profotograaf_settings`, one array keyed by the Settings_Schema entries).
 */
final class Settings {

	public const OPTION = 'profotograaf_settings';

	/**
	 * Schema version the stored values were last normalised for.
	 */
	public const VERSION_OPTION = 'profotograaf_settings_version';

	public const GROUP = 'profotograaf';

	public const LAYOUTS = array( 'editorial', 'grid', 'masonry', 'slideshow' );

	/** Empty stands for the platform default: each gallery uses the layout it has on Profotograaf. */
	public const DEFAULT_LAYOUT = '';

	/**
	 * Backup scopes: files used on the site, every file, or the files the
	 * photographer marks.
	 */
	public const BACKUP_SCOPES = array( 'used', 'all', 'marked' );

	/** The backup scope when none is saved. */
	public const BACKUP_SCOPE_DEFAULT = 'used';

	/**
	 * Registers the option with WordPress: sanitiser, default and REST schema.
	 * Call on `init`, so the REST endpoint sees it too.
	 */
	public function register(): void {
		register_setting(
			self::GROUP,
			self::OPTION,
			array(
				'type'              => 'object',
				'sanitize_callback' => array( $this, 'sanitize' ),
				'default'           => Settings_Schema::defaults(),
				'show_in_rest'      => Settings_Schema::rest_schema(),
			)
		);
	}

	/**
	 * The saved value of an option, or its built-in default.
	 *
	 * @param string $key Schema key.
	 * @return mixed
	 */
	public function get( string $key ) {
		$entry = Settings_Schema::entry( $key );
		if ( null === $entry ) {
			return null;
		}
		$stored = get_option( self::OPTION, array() );
		if ( is_array( $stored ) && array_key_exists( $key, $stored ) ) {
			$value = Settings_Schema::parse( $key, $stored[ $key ] );
			if ( null !== $value ) {
				return $value;
			}
		}
		if ( 'leads_fallback_email' === $key ) {
			// Until the photographer saves a choice, a failed enquiry is mailed to the admin. A saved empty value turns that off.
			$admin = get_option( 'admin_email', '' );
			return is_string( $admin ) ? $admin : '';
		}
		return $entry['default'];
	}

	/**
	 * Resolves an option: the first layer with a usable value wins, then the
	 * site default, then the built-in default.
	 *
	 * Pass the layers from most to least specific, for example the block
	 * attributes and then the shortcode attributes. A layer without the key,
	 * with an empty string or with an invalid value is skipped.
	 *
	 * @param string              $key       Schema key.
	 * @param array<string,mixed> ...$layers Attribute arrays.
	 * @return mixed
	 */
	public function resolve( string $key, array ...$layers ) {
		foreach ( $layers as $layer ) {
			if ( ! array_key_exists( $key, $layer ) || null === $layer[ $key ] || '' === $layer[ $key ] ) {
				continue;
			}
			$value = Settings_Schema::parse( $key, $layer[ $key ] );
			if ( null !== $value && '' !== $value ) {
				return $value;
			}
		}
		$saved = $this->get( $key );
		if ( '' !== $saved ) {
			return $saved;
		}
		$entry = Settings_Schema::entry( $key );
		return null === $entry ? null : $entry['default'];
	}

	/**
	 * The layout used when a block or shortcode does not name one.
	 */
	public function default_layout(): string {
		return (string) $this->get( 'default_layout' );
	}

	/**
	 * Whether the media source is switched on. Every media source feature
	 * checks this first, so nothing registers or contacts the platform for
	 * photos while it is off.
	 */
	public function media_source_enabled(): bool {
		return true === $this->get( 'media_source' );
	}

	/**
	 * Whether the site sends Media Library files to Profotograaf. Off until the
	 * owner switches on "Send Media Library files to Profotograaf". No UI and no
	 * request exists while it is off.
	 */
	public function media_upload_enabled(): bool {
		return true === $this->get( 'media_upload' );
	}

	/**
	 * Whether editors may keep a photo on Profotograaf as a virtual attachment
	 * (setting "Keep photos on Profotograaf"). Off by default. While it is off
	 * no virtual attachment hook, route or button exists.
	 *
	 * Modules ask this while the plugin loads, before `init`. It reads the
	 * stored value without the schema, whose labels would load the translations
	 * too early. The default is false, so a missing or unusable value is off.
	 */
	public function virtual_attachments_enabled(): bool {
		$stored = get_option( self::OPTION, array() );
		if ( ! is_array( $stored ) || ! array_key_exists( 'virtual_attachments', $stored ) ) {
			return false;
		}
		return true === filter_var( $stored['virtual_attachments'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE );
	}

	/**
	 * Whether the backup to Profotograaf is switched on (setting "Back up the
	 * Media Library to Profotograaf"). Off by default, and nothing is sent
	 * while it is off. Telemetry, the media source and sending Media Library
	 * files are separate choices and never switch it on.
	 *
	 * Like virtual_attachments_enabled() it reads the stored value without the
	 * schema, so it is safe before `init`.
	 */
	public function backup_enabled(): bool {
		$stored = get_option( self::OPTION, array() );
		if ( ! is_array( $stored ) || ! array_key_exists( 'backup', $stored ) ) {
			return false;
		}
		return true === filter_var( $stored['backup'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE );
	}

	/**
	 * Whether a feature that writes to Profotograaf is on: sending Media
	 * Library files or the backup. Both need the galleries:write permission,
	 * so a connection without it is asked to connect again.
	 */
	public function writes_to_platform(): bool {
		return $this->media_upload_enabled() || $this->backup_enabled();
	}

	/**
	 * The backup scope: `used`, `all` or `marked`. A missing or unknown value
	 * gives `used`. Safe before `init`, like backup_enabled().
	 */
	public function backup_scope(): string {
		$stored = get_option( self::OPTION, array() );
		$scope  = is_array( $stored ) && isset( $stored['backup_scope'] ) && is_string( $stored['backup_scope'] ) ? $stored['backup_scope'] : '';
		return in_array( $scope, self::BACKUP_SCOPES, true ) ? $scope : self::BACKUP_SCOPE_DEFAULT;
	}

	/**
	 * Sanitize callback for register_setting().
	 *
	 * Keys missing from the input keep their saved value, so a REST request
	 * can send one key. A settings tab form sends `_tab`: its unchecked
	 * checkboxes are absent from the post, so every bool on that tab is read
	 * as off. Unknown keys are dropped.
	 *
	 * @param mixed $input Raw submitted value.
	 * @return array<string,mixed>
	 */
	public function sanitize( $input ): array {
		$input = is_array( $input ) ? $input : array();
		$tab   = isset( $input['_tab'] ) && is_scalar( $input['_tab'] ) ? sanitize_key( (string) $input['_tab'] ) : '';

		$clean = array();
		foreach ( Settings_Schema::entries() as $key => $entry ) {
			if ( array_key_exists( $key, $input ) ) {
				$raw = $input[ $key ];
			} elseif ( '' !== $tab && $tab === $entry['tab'] && 'bool' === $entry['type'] ) {
				$raw = false;
			} else {
				if ( 'leads_fallback_email' === $key && ! $this->is_stored( $key ) ) {
					// Keep following the admin email until the photographer saves a choice.
					continue;
				}
				$clean[ $key ] = $this->get( $key );
				continue;
			}
			$value         = Settings_Schema::parse( $key, $raw );
			$clean[ $key ] = null === $value ? $this->get( $key ) : $value;
		}
		return $clean;
	}

	/**
	 * Whether a value for the key is saved, as opposed to derived or defaulted.
	 *
	 * @param string $key Schema key.
	 */
	private function is_stored( string $key ): bool {
		$stored = get_option( self::OPTION, array() );
		return is_array( $stored ) && array_key_exists( $key, $stored );
	}

	/**
	 * Normalises values saved by an older version of the plugin, once per
	 * schema version. Old values keep their meaning: unknown keys are dropped,
	 * invalid ones fall back to the default and new keys get their default.
	 *
	 * @return bool Whether the check ran.
	 */
	public function migrate(): bool {
		if ( (int) get_option( self::VERSION_OPTION, 0 ) >= Settings_Schema::VERSION ) {
			return false;
		}
		if ( false !== get_option( self::OPTION, false ) ) {
			update_option( self::OPTION, $this->sanitize( array() ) );
		}
		update_option( self::VERSION_OPTION, Settings_Schema::VERSION, false );
		return true;
	}
}
