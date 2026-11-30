<?php
/**
 * Encryption of the stored connection tokens.
 *
 * @package Profotograaf
 */

namespace Profotograaf\Tests;

use Profotograaf\Connection;
use Profotograaf\Token_Vault;

class Token_Vault_Test extends Wp_Test_Case {

	private const KEY_A = 'salt-one-0123456789abcdef';

	private const KEY_B = 'salt-two-0123456789abcdef';

	private const OPTION = 'profotograaf_connection';

	public function test_a_token_round_trips_and_is_not_stored_in_clear_text(): void {
		$vault  = new Token_Vault( self::KEY_A );
		$sealed = $vault->seal( 'access-secret' );

		$this->assertTrue( Token_Vault::is_sealed( $sealed ) );
		$this->assertStringNotContainsString( 'access-secret', $sealed );
		$this->assertSame( 'access-secret', $vault->open( $sealed ) );
	}

	public function test_every_seal_uses_a_new_nonce(): void {
		$vault = new Token_Vault( self::KEY_A );

		$this->assertNotSame( $vault->seal( 'same' ), $vault->seal( 'same' ) );
	}

	public function test_a_token_stored_before_sealing_reads_as_it_is(): void {
		$this->assertSame( 'legacy-token', ( new Token_Vault( self::KEY_A ) )->open( 'legacy-token' ) );
	}

	public function test_changed_salts_cannot_open_a_sealed_token(): void {
		$sealed = ( new Token_Vault( self::KEY_A ) )->seal( 'access-secret' );

		$this->assertNull( ( new Token_Vault( self::KEY_B ) )->open( $sealed ) );
		$this->assertNull( ( new Token_Vault( self::KEY_A ) )->open( 'enc1:not-base64!' ) );
		$this->assertNull( ( new Token_Vault( self::KEY_A ) )->open( 'enc1:' . base64_encode( 'short' ) ) ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode, WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- builds a stored value by hand.
	}

	public function test_a_tampered_token_does_not_open(): void {
		$vault                     = new Token_Vault( self::KEY_A );
		$sealed                    = $vault->seal( 'access-secret' );
		$raw                       = base64_decode( substr( $sealed, 5 ), true ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode, WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- builds a stored value by hand.
		$raw[ strlen( $raw ) - 1 ] = $raw[ strlen( $raw ) - 1 ] ^ "\x01";

		$this->assertNull( $vault->open( 'enc1:' . base64_encode( $raw ) ) ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode, WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- builds a stored value by hand.
	}

	public function test_a_site_without_usable_salts_stores_tokens_as_before(): void {
		foreach ( array( '', "\0", 'put your unique phrase here' ) as $material ) {
			$vault = new Token_Vault( $material );
			$this->assertFalse( $vault->enabled() );
			$this->assertSame( 'access-secret', $vault->seal( 'access-secret' ) );
		}
		$this->assertNull( ( new Token_Vault( '' ) )->open( ( new Token_Vault( self::KEY_A ) )->seal( 'x' ) ) );
	}

	public function test_an_empty_token_stays_empty(): void {
		$this->assertSame( '', ( new Token_Vault( self::KEY_A ) )->seal( '' ) );
	}

	public function test_saved_tokens_are_sealed_in_the_option_and_read_back_plain(): void {
		$connection = new Connection( new Token_Vault( self::KEY_A ) );
		$connection->save_tokens(
			array(
				'access_token'  => 'access-secret',
				'refresh_token' => 'refresh-secret',
				'scope'         => 'galleries:read',
			),
			$this->now
		);

		$stored = $this->options[ self::OPTION ];
		$this->assertTrue( Token_Vault::is_sealed( $stored['access_token'] ) );
		$this->assertTrue( Token_Vault::is_sealed( $stored['refresh_token'] ) );
		$this->assertStringNotContainsString( 'secret', serialize( $stored ) ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.serialize_serialize -- looks for the text in the stored row.
		$this->assertSame( 'access-secret', $connection->access_token() );
		$this->assertSame( 'refresh-secret', $connection->refresh_token() );
		$this->assertTrue( $connection->is_connected() );
	}

	public function test_a_change_to_another_key_keeps_the_tokens_sealed(): void {
		$connection = new Connection( new Token_Vault( self::KEY_A ) );
		$connection->save_tokens( array( 'access_token' => 'access-secret', 'refresh_token' => 'refresh-secret' ), $this->now );

		$connection->flag_leads_denied();

		$stored = $this->options[ self::OPTION ];
		$this->assertTrue( $stored['leads_denied'] );
		$this->assertTrue( Token_Vault::is_sealed( $stored['access_token'] ) );
		$this->assertSame( 'refresh-secret', $connection->refresh_token() );
	}

	public function test_the_upgrade_seals_plain_tokens_and_keeps_them_usable(): void {
		$this->connect( 900, 'access-plain', 'refresh-plain' );
		$connection = new Connection( new Token_Vault( self::KEY_A ) );
		$this->assertSame( 'access-plain', $connection->access_token() );

		$connection->seal_stored_tokens();

		$stored = $this->options[ self::OPTION ];
		$this->assertTrue( Token_Vault::is_sealed( $stored['access_token'] ) );
		$this->assertTrue( Token_Vault::is_sealed( $stored['refresh_token'] ) );
		$this->assertSame( 'access-plain', $connection->access_token() );
		$this->assertSame( 'refresh-plain', $connection->refresh_token() );
		$this->assertSame( 'device-1', $stored['device_id'] );
	}

	public function test_the_upgrade_leaves_a_sealed_connection_untouched(): void {
		$connection = new Connection( new Token_Vault( self::KEY_A ) );
		$connection->save_tokens( array( 'access_token' => 'a', 'refresh_token' => 'r' ), $this->now );
		$before = $this->options[ self::OPTION ];

		$connection->seal_stored_tokens();

		$this->assertSame( $before, $this->options[ self::OPTION ] );
	}

	public function test_the_upgrade_does_nothing_without_salts_or_without_a_connection(): void {
		$this->connect( 900, 'access-plain', 'refresh-plain' );
		( new Connection( new Token_Vault( '' ) ) )->seal_stored_tokens();
		$this->assertSame( 'access-plain', $this->options[ self::OPTION ]['access_token'] );

		unset( $this->options[ self::OPTION ] );
		( new Connection( new Token_Vault( self::KEY_A ) ) )->seal_stored_tokens();
		$this->assertArrayNotHasKey( self::OPTION, $this->options );
	}

	public function test_rotated_salts_end_the_connection_and_ask_for_a_new_pairing(): void {
		$old = new Connection( new Token_Vault( self::KEY_A ) );
		$old->save_tokens( array( 'access_token' => 'access-secret', 'refresh_token' => 'refresh-secret' ), $this->now );

		$rotated = new Connection( new Token_Vault( self::KEY_B ) );

		$this->assertFalse( $rotated->is_connected() );
		$this->assertSame( '', $rotated->access_token() );
		$this->assertSame( 'revoked', $rotated->status()['state'] );
		$this->assertStringContainsString( 'Connect again', $rotated->status()['last_error'] );
	}
}
