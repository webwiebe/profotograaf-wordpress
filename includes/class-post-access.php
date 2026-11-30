<?php
/**
 * Who may use the editor's gallery routes.
 *
 * @package Profotograaf
 */

namespace Profotograaf;

defined( 'ABSPATH' ) || exit;

/**
 * The galleries behind the editor routes belong to the connected Profotograaf
 * account, not to a WordPress post, so there is no gallery post to check. The
 * editor names the post it is editing in `post_id` instead, the way core's
 * block renderer route does, and the caller needs to be able to edit that post.
 * A Contributor therefore reaches the galleries only from a post they may edit.
 * The site editor edits templates, which have no numeric post id; there the
 * editor sends none and the caller needs edit_theme_options.
 *
 * Switching a gallery on for embedding changes the connected account, so it
 * also needs edit_others_posts (Editor and up).
 */
final class Post_Access {

	/**
	 * Route argument for the post being edited.
	 *
	 * @return array{type:string,required:bool,minimum:int}
	 */
	public static function arg(): array {
		return array(
			'type'     => 'integer',
			'required' => false,
			'minimum'  => 1,
		);
	}

	/**
	 * Whether the caller may edit the post named in the request, or, when the
	 * request names none, edit the theme (the site editor's templates). A post
	 * id that is not a positive whole number is refused.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	public static function can_edit_post( $request ): bool {
		$raw = $request->get_param( 'post_id' );
		if ( null === $raw || '' === $raw ) {
			return current_user_can( 'edit_theme_options' );
		}
		$post_id = is_numeric( $raw ) && (int) $raw == $raw ? (int) $raw : 0; // phpcs:ignore Universal.Operators.StrictComparisons.LooseEqual -- a whole number given as text or as a number.
		return $post_id > 0 && current_user_can( 'edit_post', $post_id );
	}

	/**
	 * Whether the caller may also change the connected account.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	public static function can_change_account( $request ): bool {
		return self::can_edit_post( $request ) && current_user_can( 'edit_others_posts' );
	}
}
