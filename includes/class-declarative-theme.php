<?php
/**
 * The gallery's own look in the server-drawn gallery: palette, corners and the
 * editorial grid numbers.
 *
 * @package Profotograaf
 */

namespace Profotograaf;

defined( 'ABSPATH' ) || exit;

/**
 * Turns the payload's optional `look` object into the classes and custom
 * properties embed.js writes: the palette on the root wrapper, the corners and
 * the editorial grid numbers on the gallery box. A port of professionals
 * web/src/public/embed/_lib/theme.ts, held to the same golden files
 * (tests/fixtures/embed/gallery-look-* and editorial-*).
 */
final class Declarative_Theme {

	/**
	 * The hosted share page's own light colours, for one the gallery left unset.
	 */
	private const LIGHT = array(
		'bg'  => '#f6f6f3',
		'fg'  => '#15140e',
		'acc' => '#c6532f',
	);

	/**
	 * The same for the dark scheme.
	 */
	private const DARK = array(
		'bg'  => '#131210',
		'fg'  => '#f6f6f3',
		'acc' => '#c6532f',
	);

	/**
	 * Tile radius in px per `gallery_corners` value.
	 */
	private const CORNERS = array(
		'rounded' => 10,
		'sharp'   => 0,
	);

	/**
	 * The editorial grid numbers: payload key => custom property.
	 */
	private const GRID = array(
		'grid_size_desktop' => '--ed-size-d',
		'grid_size_mobile'  => '--ed-size-m',
		'grid_gap_desktop'  => '--ed-gap-d',
		'grid_gap_mobile'   => '--ed-gap-m',
	);

	/**
	 * The largest value the platform stores for a column width or a gap.
	 */
	private const GRID_MAX = 480;

	/**
	 * The root wrapper's extra classes and inline style. A background is painted
	 * only when the gallery sets a background or text colour or pins a scheme; an
	 * accent on its own tints focus rings and the active dot.
	 *
	 * @param array<string,mixed> $look The payload's `look`, empty when it has none.
	 * @return array{classes:string[],style:string}
	 */
	public static function wrapper( array $look ): array {
		$appearance = $look['appearance'] ?? '';
		$painted    = 'light' === $appearance || 'dark' === $appearance
			|| self::any_colour( $look, array( 'background_color', 'text_color', 'dark_background', 'dark_text' ) );
		if ( ! $painted && ! self::any_colour( $look, array( 'accent_color', 'dark_primary' ) ) ) {
			return array(
				'classes' => array(),
				'style'   => '',
			);
		}
		$light = self::scheme( $look, array( 'background_color', 'text_color', 'accent_color' ), self::LIGHT );
		$dark  = self::scheme( $look, array( 'dark_background', 'dark_text', 'dark_primary' ), self::DARK );
		// A pinned scheme is used for both system preferences.
		if ( 'light' === $appearance ) {
			$dark = $light;
		} elseif ( 'dark' === $appearance ) {
			$light = $dark;
		}
		$vars = array( '--pg-acc:' . $light['acc'], '--pg-dacc:' . $dark['acc'] );
		if ( $painted ) {
			array_push( $vars, '--pg-bg:' . $light['bg'], '--pg-fg:' . $light['fg'], '--pg-dbg:' . $dark['bg'], '--pg-dfg:' . $dark['fg'] );
		}
		return array(
			'classes' => $painted ? array( 'tint', 'skin' ) : array( 'tint' ),
			'style'   => implode( ';', $vars ),
		);
	}

	/**
	 * The gallery box style with the gallery's corners and, for the editorial
	 * layout, its grid numbers added. A radius the host page asked for stays.
	 *
	 * @param string              $host   Style from the host div's attributes.
	 * @param array<string,mixed> $look   The payload's `look`, empty when it has none.
	 * @param string              $layout Drawn layout.
	 */
	public static function gallery_style( string $host, array $look, string $layout ): string {
		$vars    = '' === $host ? array() : array( $host );
		$corners = $look['gallery_corners'] ?? '';
		if ( is_string( $corners ) && isset( self::CORNERS[ $corners ] ) && false === strpos( $host, '--radius:' ) ) {
			$vars[] = '--radius:' . self::CORNERS[ $corners ] . 'px';
		}
		if ( 'editorial' === $layout ) {
			foreach ( self::GRID as $key => $property ) {
				$number = $look[ $key ] ?? null;
				if ( ( is_int( $number ) || ( is_float( $number ) && floor( $number ) === $number ) ) && $number > 0 && $number <= self::GRID_MAX ) {
					$vars[] = $property . ':' . (int) $number . 'px';
				}
			}
		}
		return implode( ';', $vars );
	}

	/**
	 * One scheme, with the share page's default for each colour left unset.
	 *
	 * @param array<string,mixed>  $look     The payload's `look`.
	 * @param string[]             $keys     Payload keys of background, text and accent.
	 * @param array<string,string> $fallback Default colours.
	 * @return array{bg:string,fg:string,acc:string}
	 */
	private static function scheme( array $look, array $keys, array $fallback ): array {
		return array(
			'bg'  => self::hex( $look[ $keys[0] ] ?? '' ) ?? $fallback['bg'],
			'fg'  => self::hex( $look[ $keys[1] ] ?? '' ) ?? $fallback['fg'],
			'acc' => self::hex( $look[ $keys[2] ] ?? '' ) ?? $fallback['acc'],
		);
	}

	/**
	 * Whether any of the keys holds a colour.
	 *
	 * @param array<string,mixed> $look The payload's `look`.
	 * @param string[]            $keys Payload keys.
	 */
	private static function any_colour( array $look, array $keys ): bool {
		foreach ( $keys as $key ) {
			if ( null !== self::hex( $look[ $key ] ?? '' ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * `#rgb`, `rgb`, `#rrggbb` or `rrggbb` as `#rrggbb`, else null. Only a value
	 * of this shape reaches a style attribute.
	 *
	 * @param mixed $value Raw value.
	 */
	private static function hex( $value ): ?string {
		if ( ! is_string( $value ) || 1 !== preg_match( '/^#?([0-9a-f]{3}|[0-9a-f]{6})$/iD', $value, $m ) ) {
			return null;
		}
		$hex = 3 === strlen( $m[1] ) ? (string) preg_replace( '/(.)/', '$1$1', $m[1] ) : $m[1];
		return '#' . strtolower( $hex );
	}
}
