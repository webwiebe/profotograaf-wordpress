import apiFetch from '@wordpress/api-fetch';
import { select } from '@wordpress/data';

/** The editor routes that list and change the account's galleries (Gallery_Rest, Sections_Rest). */
const GALLERY_ROUTES = '/profotograaf/v1/galleries';

interface FetchOptions {
	path?: string;
}

interface EditorSelectors {
	getCurrentPostId?: () => unknown;
}

/**
 * The id of the post being edited, or null when there is none to name: the
 * site editor's templates have ids like "theme//home".
 */
export function currentPostId(): number | null {
	const raw = ( select( 'core/editor' ) as unknown as EditorSelectors | undefined )?.getCurrentPostId?.();
	const id = typeof raw === 'string' && /^[0-9]+$/.test( raw ) ? Number( raw ) : raw;
	return typeof id === 'number' && Number.isInteger( id ) && id > 0 ? id : null;
}

/** Whether a path is one of the gallery routes, with or without a query. */
function isGalleryRoute( path: string ): boolean {
	return path === GALLERY_ROUTES || path.startsWith( `${ GALLERY_ROUTES }/` ) || path.startsWith( `${ GALLERY_ROUTES }?` );
}

/**
 * Adds `post_id` to a gallery route path, so the server checks that the caller
 * can edit that post. A path that already names a post, any other route, and a
 * request with no post to name are returned as they are.
 */
export function withPostId( path: string, postId: number | null ): string {
	if ( postId === null || ! isGalleryRoute( path ) || /[?&]post_id=/.test( path ) ) {
		return path;
	}
	return `${ path }${ path.includes( '?' ) ? '&' : '?' }post_id=${ postId }`;
}

let installed = false;

/** Makes every gallery route request in this editor carry the id of the post being edited. */
export function installPostId( getPostId: () => number | null = currentPostId ): void {
	if ( installed ) {
		return;
	}
	installed = true;
	apiFetch.use( ( options, next ) => {
		const request = options as FetchOptions;
		return next( typeof request.path === 'string' ? { ...options, path: withPostId( request.path, getPostId() ) } : options );
	} );
}
