<?php
/**
 * Encrypts the stored connection tokens.
 *
 * @package Profotograaf
 */

namespace Profotograaf;

defined( 'ABSPATH' ) || exit;

/**
 * Seals a token with a secretbox keyed from the site's wp-config.php salts, so
 * a database dump or a backup of wp_options does not hold a live token.
 *
 * A sealed value reads "enc1:" followed by the base64 of nonce and box. Any
 * other value is a token stored before the sealing existed and is returned as
 * it is, which is how an upgrade keeps working until the next write seals it.
 *
 * Changing AUTH_KEY or SECURE_AUTH_KEY makes every sealed value unreadable.
 * open() then returns null and the connection reads as ended, so the site
 * asks for a new pairing instead of sending a garbled token.
 *
 * A site without usable salts (undefined, empty or the wp-config sample text)
 * gets no key. Such a site stores tokens as before, because a key anyone can
 * guess protects nothing.
 */
final class Token_Vault {

	private const PREFIX  = 'enc1:';
	private const CONTEXT = 'profotograaf-connection-token-v1';
	private const SAMPLE  = 'put your unique phrase here';

	/**
	 * Secretbox key, or an empty string when the site has no usable salts.
	 *
	 * @var string
	 */
	private string $key;

	/**
	 * Constructor.
	 *
	 * @param string $material Text the key is derived from: the salts joined.
	 */
	public function __construct( string $material ) {
		$this->key = self::usable( $material ) && function_exists( 'sodium_crypto_secretbox' )
			? sodium_crypto_generichash( self::CONTEXT . "\0" . $material, '', SODIUM_CRYPTO_SECRETBOX_KEYBYTES )
			: '';
	}

	/**
	 * A vault keyed from the AUTH_KEY and SECURE_AUTH_KEY constants.
	 */
	public static function from_salts(): self {
		$parts = array();
		foreach ( array( 'AUTH_KEY', 'SECURE_AUTH_KEY' ) as $name ) {
			$parts[] = defined( $name ) ? (string) constant( $name ) : '';
		}
		return new self( implode( "\0", $parts ) );
	}

	/**
	 * Whether this site can seal a token.
	 */
	public function enabled(): bool {
		return '' !== $this->key;
	}

	/**
	 * Whether a stored value is a sealed token.
	 *
	 * @param string $stored Stored text.
	 */
	public static function is_sealed( string $stored ): bool {
		return 0 === strpos( $stored, self::PREFIX );
	}

	/**
	 * Seals a token. Returns it unchanged when the site has no key, and an
	 * empty token stays empty.
	 *
	 * @param string $token Plain token.
	 */
	public function seal( string $token ): string {
		if ( '' === $token || ! $this->enabled() || self::is_sealed( $token ) ) {
			return $token;
		}
		$nonce = random_bytes( SODIUM_CRYPTO_SECRETBOX_NONCEBYTES );
		return self::PREFIX . base64_encode( $nonce . sodium_crypto_secretbox( $token, $nonce, $this->key ) ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- binary box into option text, not obfuscation.
	}

	/**
	 * The plain token, or null when a sealed value cannot be opened.
	 *
	 * @param string $stored Stored text.
	 */
	public function open( string $stored ): ?string {
		if ( ! self::is_sealed( $stored ) ) {
			return $stored;
		}
		if ( ! $this->enabled() ) {
			return null;
		}
		$raw = base64_decode( substr( $stored, strlen( self::PREFIX ) ), true ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- reads the box back from option text.
		if ( false === $raw || strlen( $raw ) <= SODIUM_CRYPTO_SECRETBOX_NONCEBYTES ) {
			return null;
		}
		$plain = sodium_crypto_secretbox_open(
			substr( $raw, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES ),
			substr( $raw, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES ),
			$this->key
		);
		return false === $plain ? null : $plain;
	}

	/**
	 * Whether the salts hold real text.
	 *
	 * @param string $material Salts joined.
	 */
	private static function usable( string $material ): bool {
		$trimmed = trim( str_replace( "\0", '', $material ) );
		return '' !== $trimmed && false === stripos( $trimmed, self::SAMPLE );
	}
}
