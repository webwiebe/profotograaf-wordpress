<?php
/**
 * Seals tokens an earlier plugin version stored as plain text.
 *
 * @package Profotograaf
 */

namespace Profotograaf\Modules;

use Profotograaf\Module;
use Profotograaf\Plugin;

defined( 'ABSPATH' ) || exit;

/**
 * After an upgrade the stored token pair is still plain text until something
 * writes it. This seals it the first time an administrator opens any admin
 * screen, and every token refresh seals it too.
 */
class Token_Seal implements Module {

	/**
	 * Plugin container.
	 *
	 * @var Plugin|null
	 */
	private ?Plugin $plugin = null;

	/**
	 * Adds the hook.
	 *
	 * @param Plugin $plugin Service container.
	 */
	public function register( Plugin $plugin ): void {
		$this->plugin = $plugin;
		add_action( 'admin_init', array( $this, 'seal' ) );
	}

	/**
	 * Seals the stored tokens when they are plain text.
	 */
	public function seal(): void {
		if ( null !== $this->plugin && current_user_can( 'manage_options' ) ) {
			$this->plugin->connection()->seal_stored_tokens();
		}
	}
}
