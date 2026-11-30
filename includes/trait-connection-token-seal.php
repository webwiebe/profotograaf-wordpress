<?php
/**
 * Sealing of the tokens in the stored connection.
 *
 * @package Profotograaf
 */

namespace Profotograaf;

defined( 'ABSPATH' ) || exit;

/**
 * Seals and opens the two tokens of the stored connection, kept apart from
 * Connection to keep that file short. Uses Connection::$vault,
 * Connection::OPTION, normalise(), raw_option() and swap_option().
 */
trait Connection_Token_Seal {

	/**
	 * Replaces sealed tokens with their plain text. Tokens that cannot be
	 * opened (the wp-config salts changed) read as absent and the connection
	 * reads as ended, so the settings page asks for a new pairing.
	 *
	 * @param array{access_token:string,refresh_token:string,expires_at:int,device_id:string,connected_at:int,last_error:string,scope_revision:int,embed_denied:bool,write_denied:bool,leads_denied:bool,scopes:list<string>|null} $data Data with the tokens as stored.
	 * @return array{access_token:string,refresh_token:string,expires_at:int,device_id:string,connected_at:int,last_error:string,scope_revision:int,embed_denied:bool,write_denied:bool,leads_denied:bool,scopes:list<string>|null}
	 */
	private function opened( array $data ): array {
		foreach ( array( 'access_token', 'refresh_token' ) as $key ) {
			$plain = $this->vault->open( (string) $data[ $key ] );
			if ( null === $plain ) {
				$data['access_token']  = '';
				$data['refresh_token'] = '';
				$data['last_error']    = '' !== $data['last_error'] ? $data['last_error'] : __( 'The saved connection could not be read because the site keys in wp-config.php changed. Connect again.', 'profotograaf' );
				return $data;
			}
			$data[ $key ] = $plain;
		}
		return $data;
	}

	/**
	 * The data with both tokens sealed, as it is stored.
	 *
	 * @param array<string,mixed> $data Connection data.
	 * @return array<string,mixed>
	 */
	private function sealed( array $data ): array {
		foreach ( array( 'access_token', 'refresh_token' ) as $key ) {
			$data[ $key ] = $this->vault->seal( (string) ( $data[ $key ] ?? '' ) );
		}
		return $data;
	}

	/**
	 * Seals tokens that an earlier plugin version stored as plain text.
	 *
	 * Runs on upgrade. A connection that is already sealed, has no tokens or
	 * sits on a site without usable salts is left alone.
	 */
	public function seal_stored_tokens(): void {
		$raw = $this->vault->enabled() ? $this->raw_option( self::OPTION ) : null;
		if ( null === $raw ) {
			return;
		}
		$stored = maybe_unserialize( $raw );
		if ( ! is_array( $stored ) || ! $this->holds_plain_token( $stored ) ) {
			return;
		}
		// One try: a request that changed the row meanwhile wrote it sealed.
		$this->swap_option( self::OPTION, $raw, $this->sealed( $this->normalise( $stored ) ) );
	}

	/**
	 * Whether a stored connection still holds a token as plain text.
	 *
	 * @param array<string,mixed> $stored The stored option value.
	 */
	private function holds_plain_token( array $stored ): bool {
		foreach ( array( 'access_token', 'refresh_token' ) as $key ) {
			if ( ! empty( $stored[ $key ] ) && ! Token_Vault::is_sealed( (string) $stored[ $key ] ) ) {
				return true;
			}
		}
		return false;
	}
}
