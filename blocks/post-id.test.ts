import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiFetch from '@wordpress/api-fetch';
import { select } from '@wordpress/data';
import { currentPostId, installPostId, withPostId } from './post-id';

vi.mock( '@wordpress/data', () => ( { select: vi.fn() } ) );
vi.mock( '@wordpress/api-fetch', () => ( { default: { use: vi.fn() } } ) );

function editorPost( id: unknown ): void {
	vi.mocked( select ).mockReturnValue( { getCurrentPostId: () => id } as never );
}

describe( 'withPostId', () => {
	it.each( [
		[ '/profotograaf/v1/galleries', '/profotograaf/v1/galleries?post_id=12' ],
		[ '/profotograaf/v1/galleries/g-1/photos', '/profotograaf/v1/galleries/g-1/photos?post_id=12' ],
		[ '/profotograaf/v1/galleries/g-1/embeddable', '/profotograaf/v1/galleries/g-1/embeddable?post_id=12' ],
		[ '/profotograaf/v1/galleries/g-1/showable', '/profotograaf/v1/galleries/g-1/showable?post_id=12' ],
		[ '/profotograaf/v1/galleries/g-1/sections?preset=editorial', '/profotograaf/v1/galleries/g-1/sections?preset=editorial&post_id=12' ],
	] )( 'names the post on %s', ( path, expected ) => {
		expect( withPostId( path, 12 ) ).toBe( expected );
	} );

	it( 'leaves other routes, named posts and a missing post alone', () => {
		expect( withPostId( '/profotograaf/v1/photos', 12 ) ).toBe( '/profotograaf/v1/photos' );
		expect( withPostId( '/profotograaf/v1/galleriesx', 12 ) ).toBe( '/profotograaf/v1/galleriesx' );
		expect( withPostId( '/profotograaf/v1/galleries?post_id=7', 12 ) ).toBe( '/profotograaf/v1/galleries?post_id=7' );
		expect( withPostId( '/profotograaf/v1/galleries', null ) ).toBe( '/profotograaf/v1/galleries' );
	} );
} );

describe( 'currentPostId', () => {
	beforeEach( () => vi.mocked( select ).mockReset() );

	it( 'reads the id of the post being edited', () => {
		editorPost( 31 );
		expect( currentPostId() ).toBe( 31 );
		editorPost( '31' );
		expect( currentPostId() ).toBe( 31 );
	} );

	it.each( [ [ 'a template id', 'twentytwentyfive//home' ], [ 'no id', undefined ], [ 'zero', 0 ], [ 'a negative id', -3 ] ] )( 'is null for %s', ( _name, id ) => {
		editorPost( id );
		expect( currentPostId() ).toBeNull();
	} );

	it( 'is null when the editor store is missing', () => {
		vi.mocked( select ).mockReturnValue( undefined as never );
		expect( currentPostId() ).toBeNull();
	} );
} );

describe( 'installPostId', () => {
	it( 'adds one middleware that rewrites gallery paths and passes other requests through', () => {
		installPostId( () => 44 );
		installPostId( () => 99 );
		expect( apiFetch.use ).toHaveBeenCalledTimes( 1 );
		const middleware = vi.mocked( apiFetch.use ).mock.calls[ 0 ]?.[ 0 ] as ( options: object, next: ( options: object ) => unknown ) => unknown;
		const next = vi.fn( ( options: object ) => options );
		const sent = ( call: number ): unknown => next.mock.calls[ call ]?.[ 0 ];

		middleware( { path: '/profotograaf/v1/galleries/g-1/photos', method: 'GET' }, next );
		middleware( { path: '/wp/v2/posts' }, next );
		middleware( { url: 'https://example.test/x' }, next );

		expect( sent( 0 ) ).toEqual( { path: '/profotograaf/v1/galleries/g-1/photos?post_id=44', method: 'GET' } );
		expect( sent( 1 ) ).toEqual( { path: '/wp/v2/posts' } );
		expect( sent( 2 ) ).toEqual( { url: 'https://example.test/x' } );
	} );
} );
