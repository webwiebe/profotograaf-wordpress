<?php
/**
 * The gallery's own look: only well formed values reach a style attribute.
 *
 * @package Profotograaf
 */

namespace Profotograaf\Tests;

use PHPUnit\Framework\TestCase;
use Profotograaf\Declarative_Theme;

class Declarative_Theme_Test extends TestCase {

	public function test_a_gallery_without_a_look_adds_nothing(): void {
		$this->assertSame( array( 'classes' => array(), 'style' => '' ), Declarative_Theme::wrapper( array() ) );
		$this->assertSame( '--cols:3', Declarative_Theme::gallery_style( '--cols:3', array(), 'editorial' ) );
	}

	public function test_an_accent_alone_tints_without_painting_a_background(): void {
		$this->assertSame(
			array(
				'classes' => array( 'tint' ),
				'style'   => '--pg-acc:#aabbcc;--pg-dacc:#c6532f',
			),
			Declarative_Theme::wrapper( array( 'accent_color' => 'ABC' ) )
		);
	}

	public function test_a_value_that_is_not_a_hex_colour_is_ignored(): void {
		foreach ( array( 'red', '#12345', "#fff\n", '#fff;position:fixed', 123456, array( '#fff' ), null ) as $value ) {
			$this->assertSame( array(), Declarative_Theme::wrapper( array( 'background_color' => $value ) )['classes'] );
		}
	}

	public function test_grid_numbers_outside_the_stored_range_are_ignored(): void {
		$look = array(
			'grid_size_desktop' => 481,
			'grid_size_mobile'  => '200',
			'grid_gap_desktop'  => 12.5,
			'grid_gap_mobile'   => 480,
		);

		$this->assertSame( '--ed-gap-m:480px', Declarative_Theme::gallery_style( '', $look, 'editorial' ) );
		$this->assertSame( '', Declarative_Theme::gallery_style( '', $look, 'masonry' ) );
	}

	public function test_a_radius_from_the_host_page_stays(): void {
		$look = array( 'gallery_corners' => 'rounded' );

		$this->assertSame( '--radius:4px', Declarative_Theme::gallery_style( '--radius:4px', $look, 'grid' ) );
		$this->assertSame( '--radius:10px', Declarative_Theme::gallery_style( '', $look, 'grid' ) );
		$this->assertSame( '', Declarative_Theme::gallery_style( '', array( 'gallery_corners' => 'oval' ), 'grid' ) );
	}
}
