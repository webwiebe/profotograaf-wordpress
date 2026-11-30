<?php
/**
 * Picker REST route tests.
 *
 * @package Profotograaf
 */

namespace Profotograaf\Tests;

use Brain\Monkey\Functions;
use Profotograaf\Gallery_Index;
use Profotograaf\Gallery_Rest;

/**
 * Just enough of a REST request.
 */
class Rest_Request_Stub {

	/**
	 * Params.
	 *
	 * @var array<string,mixed>
	 */
	private array $params;

	/**
	 * Constructor.
	 *
	 * @param array<string,mixed> $params Params.
	 */
	public function __construct( array $params ) {
		$this->params = $params;
	}

	/**
	 * Param.
	 *
	 * @param string $name Name.
	 */
	public function get_param( $name ) {
		return $this->params[ $name ] ?? null;
	}
}

if ( ! class_exists( '\\WP_REST_Response' ) ) {
	/**
	 * Just enough of a REST response.
	 */
	class Rest_Response_Stub {

		/**
		 * Constructor.
		 *
		 * @param mixed                $data    Data.
		 * @param int                  $status  Status.
		 * @param array<string,string> $headers Headers.
		 */
		public function __construct( public $data = null, public int $status = 200, public array $headers = array() ) {}
	}
	class_alias( Rest_Response_Stub::class, 'WP_REST_Response' );
}

class Gallery_Rest_Test extends Gallery_Test_Case {

	private Gallery_Rest $rest;

	protected function setUp(): void {
		parent::setUp();
		$this->rest = new Gallery_Rest( $this->api, new Gallery_Index( $this->api ) );
		$this->connect();
	}

	public function test_all_routes_name_the_post_and_check_it(): void {
		$routes = array();
		Functions\when( 'register_rest_route' )->alias(
			function ( $space, $route, $args ) use ( &$routes ) {
				$routes[ $route ] = array_merge( array( 'namespace' => $space ), $args );
			}
		);

		$this->rest->register_routes();

		$this->assertCount( 4, $routes );
		foreach ( $routes as $name => $route ) {
			$this->assertSame( 'profotograaf/v1', $route['namespace'] );
			$this->assertFalse( $route['args']['post_id']['required'], $name );
			$this->assertSame( 1, $route['args']['post_id']['minimum'], $name );
			$this->assertSame( 'integer', $route['args']['post_id']['type'], $name );
			$expected = '/galleries/(?P<id>[A-Za-z0-9_-]{1,64})/embeddable' === $name ? 'can_embed' : 'can_edit';
			$this->assertSame( array( $this->rest, $expected ), $route['permission_callback'], $name );
		}
		$this->assertSame( 'GET', $routes['/galleries']['methods'] );
		$this->assertSame( 'POST', $routes['/galleries/(?P<id>[A-Za-z0-9_-]{1,64})/embeddable']['methods'] );
	}

	/**
	 * A user with the given capabilities: edit_post is true only for the listed posts.
	 *
	 * @param list<int>    $editable Posts the user may edit.
	 * @param list<string> $caps     Other capabilities the user holds.
	 */
	private function user_who_can( array $editable, array $caps = array() ): void {
		Functions\when( 'current_user_can' )->alias(
			static function ( $cap, $post_id = null ) use ( $editable, $caps ): bool {
				if ( 'edit_post' === $cap ) {
					return in_array( (int) $post_id, $editable, true );
				}
				return in_array( $cap, $caps, true );
			}
		);
	}

	public function test_a_contributor_cannot_reach_the_routes_from_a_post_they_do_not_edit(): void {
		$this->user_who_can( array( 5 ), array( 'edit_posts' ) );

		$this->assertFalse( $this->rest->can_edit( new Rest_Request_Stub( array( 'post_id' => 9 ) ) ) );
		$this->assertFalse( $this->rest->can_embed( new Rest_Request_Stub( array( 'post_id' => 9 ) ) ) );
	}

	public function test_a_post_id_that_is_not_a_positive_whole_number_is_refused(): void {
		$this->user_who_can( array( 5 ), array( 'edit_posts', 'edit_others_posts', 'edit_theme_options' ) );

		foreach ( array( array( 'post_id' => 0 ), array( 'post_id' => 'abc' ), array( 'post_id' => -5 ), array( 'post_id' => '5.5' ), array( 'post_id' => '5abc' ) ) as $params ) {
			$this->assertFalse( $this->rest->can_edit( new Rest_Request_Stub( $params ) ), wp_json_encode( $params ) );
			$this->assertFalse( $this->rest->can_embed( new Rest_Request_Stub( $params ) ), wp_json_encode( $params ) );
		}
	}

	public function test_a_request_without_a_post_is_for_the_site_editor_and_needs_edit_theme_options(): void {
		$this->user_who_can( array( 5 ), array( 'edit_posts', 'edit_others_posts' ) );
		$this->assertFalse( $this->rest->can_edit( new Rest_Request_Stub( array() ) ), 'a Contributor or Editor without a post' );

		$this->user_who_can( array(), array( 'edit_theme_options' ) );
		$this->assertTrue( $this->rest->can_edit( new Rest_Request_Stub( array() ) ) );
		$this->assertFalse( $this->rest->can_embed( new Rest_Request_Stub( array() ) ), 'embedding also needs edit_others_posts' );

		$this->user_who_can( array(), array( 'edit_theme_options', 'edit_others_posts' ) );
		$this->assertTrue( $this->rest->can_embed( new Rest_Request_Stub( array() ) ) );
	}

	public function test_a_contributor_reads_from_their_own_post_but_cannot_switch_embedding_on(): void {
		$this->user_who_can( array( 5 ), array( 'edit_posts' ) );
		$request = new Rest_Request_Stub( array( 'post_id' => 5 ) );

		$this->assertTrue( $this->rest->can_edit( $request ) );
		$this->assertFalse( $this->rest->can_embed( $request ) );
	}

	public function test_an_editor_may_switch_embedding_on_from_a_post_they_edit(): void {
		$this->user_who_can( array( 5 ), array( 'edit_posts', 'edit_others_posts' ) );

		$this->assertTrue( $this->rest->can_embed( new Rest_Request_Stub( array( 'post_id' => '5' ) ) ) );
		$this->assertFalse( $this->rest->can_embed( new Rest_Request_Stub( array( 'post_id' => 6 ) ) ) );
	}

	public function test_it_lists_the_galleries_and_remembers_them(): void {
		$this->http->reply( 200, array( $this->row( 'g-1' ) ) );

		$rows = $this->rest->list_galleries();

		$this->assertSame( 'g-1', $rows[0]['id'] );
		$this->assertSame( 12, $rows[0]['photo_count'] );
		$this->assertSame( 'https://cdn.example/cover.jpg', $rows[0]['cover_url'] );
		$this->assertSame( 'Spring wedding', $this->options['profotograaf_gallery_index']['g-1']['title'] );
		$this->assertSame( 12, ( new Gallery_Index( $this->api ) )->count( 'g-1' ) );
		$this->assertNull( ( new Gallery_Index( $this->api ) )->count( 'g-unknown' ) );
	}

	public function test_the_share_link_of_a_row_goes_through_url_escaping(): void {
		Functions\when( 'esc_url_raw' )->alias( static fn( $url ) => str_starts_with( (string) $url, 'https://' ) ? (string) $url : '' );
		$unsafe        = $this->row( 'g-2' );
		$unsafe['url'] = 'javascript:alert(1)';
		$this->http->reply( 200, array( $this->row( 'g-1' ), $unsafe ) );

		$rows = $this->rest->list_galleries();

		$this->assertSame( 'https://profotograaf.nl/share/g/spring-wedding', $rows[0]['url'] );
		$this->assertSame( '', $rows[1]['url'] );
	}

	public function test_a_disconnected_site_gets_a_409_with_the_api_message(): void {
		$this->options = array();

		$error = $this->rest->list_galleries();

		$this->assertInstanceOf( \WP_Error::class, $error );
		$this->assertSame( 'profotograaf_not_connected', $error->get_error_code() );
		$this->assertSame( 409, $error->data['status'] );
	}

	public function test_a_platform_failure_is_a_502(): void {
		$this->http->reply( 500, array( 'error' => 'boom' ) );

		$error = $this->rest->list_galleries();

		$this->assertSame( 502, $error->data['status'] );
	}

	public function test_a_platform_rate_limit_is_a_429_with_a_retry_after_header(): void {
		$this->http->reply( 429, array( 'error' => 'slow down' ), array( 'retry-after' => '42' ) );

		$response = $this->rest->list_galleries();

		$this->assertInstanceOf( \WP_REST_Response::class, $response );
		$this->assertSame( 429, $response->status );
		$this->assertSame( array( 'Retry-After' => '42' ), $response->headers );
		$this->assertSame( 'profotograaf_http', $response->data['code'] );
		$this->assertSame( 42, $response->data['data']['retry_after'] );
		$this->assertTrue( $response->data['data']['retryable'] );
	}

	public function test_a_rate_limit_without_a_retry_after_gets_a_default_wait(): void {
		$this->http->reply( 429, array( 'error' => 'slow down' ) );

		$response = $this->rest->list_galleries();

		$this->assertSame( 429, $response->status );
		$this->assertSame( array( 'Retry-After' => '60' ), $response->headers );
	}

	public function test_marking_passes_a_rate_limit_on_too(): void {
		$this->http->reply( 429, null, array( 'retry-after' => '5' ) );

		$response = $this->rest->mark_embeddable( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) );

		$this->assertSame( 429, $response->status );
		$this->assertSame( '5', $response->headers['Retry-After'] );
	}

	public function test_a_network_failure_is_a_504(): void {
		$this->http->fail( new \WP_Error( 'http_request_failed', 'cURL error 28: timed out' ) );

		$error = $this->rest->list_galleries();

		$this->assertInstanceOf( \WP_Error::class, $error );
		$this->assertSame( 'profotograaf_network', $error->get_error_code() );
		$this->assertSame( 504, $error->data['status'] );
		$this->assertTrue( $error->data['retryable'] );
	}

	public function test_a_platform_gateway_timeout_is_a_504(): void {
		$this->http->reply( 504, null );

		$error = $this->rest->list_galleries();

		$this->assertSame( 504, $error->data['status'] );
	}

	public function test_a_platform_request_timeout_is_a_504(): void {
		$this->http->reply( 408, null );

		$error = $this->rest->list_galleries();

		$this->assertSame( 504, $error->data['status'] );
	}

	public function test_marking_a_gallery_returns_the_platform_answer(): void {
		$this->http->reply(
			200,
			array(
				'id'         => 'g-1',
				'embeddable' => true,
				'available'  => false,
			)
		);

		$result = $this->rest->mark_embeddable( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) );

		$this->assertSame(
			array(
				'id'         => 'g-1',
				'embeddable' => true,
				'available'  => false,
			),
			$result
		);
		$this->assertSame( 'PUT', $this->http->requests[0]['method'] );
		$this->assertSame( array( 'embeddable' => true ), $this->http->body( 0 ) );
	}

	public function test_marking_is_a_403_that_asks_for_a_reconnect_when_the_scope_is_missing(): void {
		$this->http->reply( 403, array( 'error' => 'forbidden' ) );

		$error = $this->rest->mark_embeddable( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) );

		$this->assertSame( 'profotograaf_reconnect', $error->get_error_code() );
		$this->assertSame( 403, $error->data['status'] );
		$this->assertStringContainsString( 'Connect this site again', $error->get_error_message() );
	}

	public function test_a_bad_id_is_a_400_without_a_request(): void {
		$error = $this->rest->mark_embeddable( new Rest_Request_Stub( array( 'id' => '../x' ) ) );

		$this->assertSame( 400, $error->data['status'] );
		$this->assertCount( 0, $this->http->requests );
	}

	public function test_it_lists_the_photos_of_a_gallery(): void {
		$this->http->reply( 200, array( 'photos' => array( $this->photo( 'p-1' ) ) ) );

		$rows = $this->rest->list_photos( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) );

		$this->assertSame( 'p-1', $rows[0]['id'] );
		$this->assertSame( 'https://profotograaf.nl/share/img/a/thumb-1.jpg', $rows[0]['thumb_url'] );
		$this->assertSame( 'GET', $this->http->requests[0]['method'] );
		$this->assertSame( 'https://profotograaf.nl/api/v1/embed/galleries/g-1/photos?limit=200&offset=0', $this->http->requests[0]['url'] );
	}

	public function test_showable_counts_the_photos_of_the_public_embed_payload_without_a_token(): void {
		$this->http->reply( 200, array( 'photos' => array( $this->photo( 'p-1' ), $this->photo( 'p-2' ) ) ) );

		$result = $this->rest->showable( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) );

		$this->assertSame( array( 'showable' => 2 ), $result );
		$this->assertSame( 'https://profotograaf.nl/api/v1/embed/galleries/g-1', $this->http->requests[0]['url'] );
		$this->assertArrayNotHasKey( 'Authorization', $this->http->requests[0]['headers'] );
	}

	public function test_showable_is_zero_for_a_payload_without_photos(): void {
		$this->http->reply( 200, array( 'id' => 'g-1' ) );
		$this->assertSame( array( 'showable' => 0 ), $this->rest->showable( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) ) );

		$this->http->reply( 200, array( 'photos' => array() ) );
		$this->assertSame( array( 'showable' => 0 ), $this->rest->showable( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) ) );
	}

	public function test_showable_passes_a_platform_error_on_and_refuses_a_bad_id(): void {
		$this->http->reply( 404, array( 'error' => 'not found' ) );
		$error = $this->rest->showable( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) );
		$this->assertInstanceOf( \WP_Error::class, $error );

		$bad = $this->rest->showable( new Rest_Request_Stub( array( 'id' => '../x' ) ) );
		$this->assertSame( 400, $bad->data['status'] );
		$this->assertCount( 1, $this->http->requests );
	}

	public function test_a_bad_gallery_id_gives_a_400_for_the_photo_list(): void {
		$error = $this->rest->list_photos( new Rest_Request_Stub( array( 'id' => '../x' ) ) );

		$this->assertSame( 400, $error->data['status'] );
		$this->assertCount( 0, $this->http->requests );
	}

	public function test_a_missing_photo_list_route_on_the_platform_is_a_502(): void {
		$this->http->reply( 404, array( 'error' => 'not found' ) );

		$error = $this->rest->list_photos( new Rest_Request_Stub( array( 'id' => 'g-1' ) ) );

		$this->assertSame( 502, $error->data['status'] );
	}

	public function test_the_photo_route_is_registered_for_editors(): void {
		$routes = array();
		Functions\when( 'register_rest_route' )->alias(
			function ( $space, $route, $args ) use ( &$routes ) {
				$routes[ $route ] = $args;
			}
		);

		$this->rest->register_routes();

		$route = $routes['/galleries/(?P<id>[A-Za-z0-9_-]{1,64})/photos'];
		$this->assertSame( 'GET', $route['methods'] );
		Functions\when( 'current_user_can' )->justReturn( false );
		$this->assertFalse( call_user_func( $route['permission_callback'], new Rest_Request_Stub( array( 'post_id' => 5 ) ) ) );
	}

	/**
	 * A photo as the public gallery payload lists it.
	 *
	 * @param string $id Photo id.
	 * @return array<string,mixed>
	 */
	private function photo( string $id ): array {
		return array(
			'id'      => $id,
			'width'   => 3000,
			'height'  => 2000,
			'alt'     => '',
			'title'   => 'Bride',
			'caption' => 'First dance',
			'images'  => array(
				array(
					'variant' => 'thumb',
					'url'     => 'https://profotograaf.nl/share/img/a/thumb-1.jpg',
					'width'   => 400,
					'height'  => 400,
				),
				array(
					'variant' => 'web',
					'url'     => 'https://profotograaf.nl/share/img/a/web-1.jpg',
					'width'   => 1600,
					'height'  => 1067,
				),
			),
		);
	}
}
