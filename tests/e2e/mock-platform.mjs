// A stand-in for the Profotograaf platform, for the E2E tests only.
//
// It speaks the device pairing endpoints and the two scoped calls the plugin
// uses, with the shapes documented in the platform repository (docs/features.md
// and docs/embed-api.md). The test approves a pairing with POST /__approve.
//
// The write routes (create a gallery, upload a photo, switch a gallery on for
// embedding) record each call in `galleryCreates`, `uploads` and `embeddable`
// of GET /__state, so a test can see what the plugin sent.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 8090;
// The origin the browser and WordPress's visitors reach the mock on: the published
// port, which differs per CI job (tests/e2e/ci-env.sh).
const ORIGIN = process.env.MOCK_PUBLIC_ORIGIN || `http://localhost:${ PORT }`;
const state = { approved: false, tokens: 0, refreshes: 0, leads: [], initiate: null, jpegHits: [], scenic: false, mode: 'up', apiHits: [], statusCalls: [], reviewPrompt: { eligible: false, reason: '', at: '' }, changes: /** @type {Record<string, unknown>[]} */ ( [] ), changeCalls: /** @type {Record<string, unknown>[]} */ ( [] ), ...writeLog() };

// The calls to the write routes, empty after /__reset.
function writeLog() {
	return {
		galleryCreates: /** @type {Record<string, unknown>[]} */ ( [] ),
		uploads: /** @type {Record<string, unknown>[]} */ ( [] ),
		embeddable: /** @type {string[]} */ ( [] ),
	};
}

function json( res, status, body, headers = {} ) {
	res.writeHead( status, { 'content-type': 'application/json', ...headers } );
	res.end( body === undefined ? '' : JSON.stringify( body ) );
}

// The request body as bytes (`raw`) and, for a JSON body, decoded (`body`).
function readBody( req ) {
	return new Promise( ( resolve ) => {
		const chunks = [];
		req.on( 'data', ( chunk ) => chunks.push( chunk ) );
		req.on( 'end', () => {
			const raw = Buffer.concat( chunks );
			try {
				resolve( { raw, body: raw.length ? JSON.parse( raw.toString( 'utf8' ) ) : {} } );
			} catch {
				resolve( { raw, body: {} } );
			}
		} );
	} );
}

// The one `file` part of a multipart upload: its file name, media type and size.
function uploadedFile( req, raw ) {
	const type = String( req.headers[ 'content-type' ] || '' );
	const boundary = /boundary=([^;\s]+)/.exec( type );
	if ( ! type.startsWith( 'multipart/' ) || ! boundary ) {
		return { filename: '', type: '', bytes: 0 };
	}
	const text = raw.toString( 'latin1' );
	const start = text.indexOf( '\r\n\r\n' );
	const end = text.indexOf( `\r\n--${ boundary[ 1 ] }`, start );
	const head = start < 0 ? '' : text.slice( 0, start );
	return {
		filename: ( /filename="([^"]*)"/.exec( head ) || [ '', '' ] )[ 1 ],
		type: ( /content-type:\s*([^\r\n]+)/i.exec( head ) || [ '', '' ] )[ 1 ],
		bytes: start < 0 || end < 0 ? 0 : end - start - 4,
	};
}

function tokenPair() {
	state.tokens += 1;
	return {
		access_token: `access-${ state.tokens }`,
		refresh_token: `refresh-${ state.tokens }`,
		token_type: 'Bearer',
		expires_in: 900,
		device_id: 'device-e2e',
		scope: 'galleries:read leads:write galleries:embed',
	};
}

const unauthorized = ( res ) =>
	json( res, 401, { error: 'device token required' } );

const GALLERY = {
	id: 'g-e2e',
	slug: 'spring-wedding',
	title: 'Spring wedding',
	url: `${ ORIGIN }/share/g/spring-wedding`,
	embeddable: true,
	available: true,
	photo_count: 19,
	cover_url: `${ ORIGIN }/cover.jpg`,
	updated_at: '2026-09-01T10:00:00Z',
};

// A gallery whose platform layout the embed does not draw. embed.js draws
// `parallax` as a grid unless the host says otherwise (wiebe-xyz/professionals#2359).
const GALLERY_PARALLAX = {
	...GALLERY,
	id: 'g-e2e-parallax',
	slug: 'sample-parallax',
	title: 'Sample parallax',
	url: `${ ORIGIN }/share/g/sample-parallax`,
	layout: 'parallax',
};

function oembed( { req, res, url } ) {
	const match = /\/share\/g\/([^/?#]+)/.exec( url.searchParams.get( 'url' ) || '' );
	if ( ! match || match[ 1 ] !== 'spring-wedding' ) {
		return json( res, 404, { error: 'not found' } );
	}
	const origin = `http://${ req.headers.host }`;
	return json( res, 200, {
		version: '1.0',
		type: 'rich',
		provider_name: 'Profotograaf',
		provider_url: origin,
		title: 'Spring wedding',
		html:
			'<div data-profotograaf-gallery="g-e2e"><a href="' +
			origin +
			'/share/g/spring-wedding">Spring wedding</a></div><script async src="' +
			origin +
			'/share/embed/embed.' +
			EMBED_VERSION +
			'.js"></script>',
		width: 720,
		height: 540,
		cache_age: 300,
	} );
}

// The real embed.js, vendored from the platform (see fixtures/README.md). The
// ETag is the first 12 hex characters of its content hash, the same version the
// platform puts in the versioned URL.
const EMBED_JS = readFileSync( join( dirname( fileURLToPath( import.meta.url ) ), 'fixtures', 'embed.js' ) );
const EMBED_VERSION = createHash( 'sha256' ).update( EMBED_JS ).digest( 'hex' ).slice( 0, 12 );

function embedScript( { req, res } ) {
	res.writeHead( 200, {
		'content-type': 'text/javascript',
		'access-control-allow-origin': '*',
		etag: `"${ EMBED_VERSION }"`,
	} );
	return res.end( req.method === 'HEAD' ? undefined : EMBED_JS );
}

// The public gallery payload (docs/embed-api.md in the platform repository):
// 19 photos in a fixed mix of portrait and landscape ratios, drawn as SVG by
// the mock so the images are deterministic and instant.
const SHAPES = [
	[ 3000, 2000 ], [ 2000, 3000 ], [ 4000, 3000 ], [ 3000, 4000 ], [ 3200, 1800 ], [ 2000, 2500 ], [ 3000, 2000 ],
];
const shapedPhotos = ( length ) =>
	Array.from( { length }, ( _, index ) => {
		const [ width, height ] = SHAPES[ index % SHAPES.length ];
		return { id: `p-${ index + 1 }`, width, height };
	} );
const PUBLIC_PHOTOS = shapedPhotos( 19 );
// g-e2e-fifty: 50 photos in the same mix, for the full-page gallery (#194).
// The first 19 are the photos of g-e2e, so the image route serves all of them.
const FIFTY_PHOTOS = shapedPhotos( 50 );

function variantSize( photo, variant ) {
	if ( variant === 'thumb' ) {
		return [ 400, 400 ];
	}
	const scale = 1600 / Math.max( photo.width, photo.height );
	return [ Math.round( photo.width * scale ), Math.round( photo.height * scale ) ];
}

function publicGallery( origin, overrides = {}, list = PUBLIC_PHOTOS ) {
	const slug = overrides.slug || 'spring-wedding';
	return {
		id: 'g-e2e',
		slug: 'spring-wedding',
		title: 'Spring wedding',
		description: '',
		layout: 'grid',
		url: `${ origin }/share/g/${ slug }`,
		site_url: `${ origin }/studio-e2e`,
		photo_count: list.length,
		badge: { show: false, prominent: false, url: `${ origin }/made-with?ref=embed-badge` },
		photos: list.map( ( photo, index ) => ( {
			...photo,
			alt: '',
			title: `Photo ${ index + 1 }`,
			caption: '',
			url: `${ origin }/share/g/${ slug }/photo/${ photo.id }`,
			images: [ 'thumb', 'web' ].map( ( variant ) => {
				const [ w, h ] = variantSize( photo, variant );
				return { variant, url: `${ origin }/img/${ photo.id }/${ variant }.svg`, width: w, height: h };
			} ),
		} ) ),
		version: 'e2e0000000000001',
		...overrides,
	};
}

const IMAGE = /^\/img\/(p-\d+)\/(thumb|web)\.(?:svg|jpg|png)$/;

const PNG = readFileSync( join( dirname( fileURLToPath( import.meta.url ) ), 'fixtures', 'photo.png' ) );

// A real 48x32 JPEG: the import screen downloads the .jpg variants, and WordPress
// only accepts a sideload it can read as an image.
const JPEG = Buffer.from( '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAgADADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC/RRRXecQUUUUAFFFFABRRRQAUUUUAFFFFAH//2Q==', 'base64' );

// Scenic mode (POST /__scenic, cleared by /__reset): the library lists nine
// photos and the .jpg variants are real pictures from fixtures/photos, so the
// wordpress.org screenshots (tests/e2e/wporg-screenshots.spec.js) look like a
// photographer's library. The default stays the 48x32 JPEG above.
const SCENIC_LIBRARY = [
	[ 'p-1', 'Golden hour', 'g-e2e', 'Spring wedding' ],
	[ 'p-2', 'Misty lake', 'g-e2e', 'Spring wedding' ],
	[ 'p-3', 'Falling leaves', 'g-e2e-autumn', 'Autumn walk' ],
	[ 'p-4', 'Blue hour', 'g-e2e', 'Spring wedding' ],
	[ 'p-5', 'Spring meadow', 'g-e2e', 'Spring wedding' ],
	[ 'p-6', 'Forest path', 'g-e2e-autumn', 'Autumn walk' ],
	[ 'p-7', 'Dunes at noon', 'g-e2e', 'Spring wedding' ],
	[ 'p-8', 'Harbour at dusk', 'g-e2e-autumn', 'Autumn walk' ],
	[ 'p-9', 'Orchard', 'g-e2e', 'Spring wedding' ],
];
const SCENIC_WEB = [ 1280, 853 ];

function scenicJpeg( id, variant ) {
	const here = dirname( fileURLToPath( import.meta.url ) );
	return readFileSync( join( here, 'fixtures', 'photos', `${ id }-${ variant }.jpg` ) );
}

function image( { res, url } ) {
	const [ , id, variant ] = IMAGE.exec( url.pathname );
	const photo = FIFTY_PHOTOS.find( ( candidate ) => candidate.id === id );
	if ( ! photo ) {
		return json( res, 404, { error: 'not found' } );
	}
	if ( url.pathname.endsWith( '.png' ) ) {
		res.writeHead( 200, { 'content-type': 'image/png', 'cache-control': 'no-store' } );
		return res.end( PNG );
	}
	if ( url.pathname.endsWith( '.jpg' ) ) {
		// Recorded so a test can count the downloads.
		state.jpegHits.push( url.pathname );
		res.writeHead( 200, { 'content-type': 'image/jpeg', 'cache-control': 'no-store' } );
		return res.end( state.scenic ? scenicJpeg( id, variant ) : JPEG );
	}
	const [ width, height ] = variantSize( photo, variant );
	const hue = ( Number( id.slice( 2 ) ) * 47 ) % 360;
	res.writeHead( 200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' } );
	return res.end(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${ width }" height="${ height }" viewBox="0 0 ${ width } ${ height }">` +
			`<rect width="100%" height="100%" fill="hsl(${ hue } 45% 60%)"/>` +
			`<text x="50%" y="50%" font-size="${ Math.round( Math.min( width, height ) / 5 ) }" text-anchor="middle" dominant-baseline="middle" fill="#fff">${ id }</text></svg>`
	);
}

function deviceToken( { res, body } ) {
	if ( body.device_code !== 'e2e-device-code' ) {
		return json( res, 404, { error: 'unknown device code', code: 'device.unknown_code' } );
	}
	if ( ! state.approved ) {
		return json( res, 200, { status: 'pending' } );
	}
	state.approved = false;
	return json( res, 200, { status: 'approved', ...tokenPair() } );
}

function deviceInitiate( { req, res, body } ) {
	if ( body.client_id !== 'wordpress' ) {
		return json( res, 400, { error: 'unknown client_id', code: 'device.unknown_client' } );
	}
	state.initiate = body;
	// The plugin follows an approval link only on the host it is configured with,
	// so the link names the host this request used, as the real platform's does.
	const approvalOrigin = req.headers.host ? `http://${ req.headers.host }` : ORIGIN;
	return json( res, 201, {
		device_code: 'e2e-device-code',
		user_code: 'WXYZ-2346',
		verification_uri: `${ approvalOrigin }/app/devices/approve`,
		verification_uri_complete: `${ approvalOrigin }/app/devices/approve?code=WXYZ-2346`,
		expires_in: 600,
		interval: 1,
	} );
}

// Routes are matched on "METHOD /path". Handlers that need a device token
// are wrapped in `authed`.
const authed = ( handler ) => ( ctx ) =>
	ctx.bearer ? handler( ctx ) : unauthorized( ctx.res );

const routes = {
	'POST /__approve': ( { res } ) => {
		state.approved = true;
		return json( res, 200, { ok: true } );
	},
	'POST /__scenic': ( { res } ) => {
		state.scenic = true;
		return json( res, 200, { ok: true } );
	},
	// Queues the next answers of the change feed (a list of pages). Without a queued page the feed
	// answers resync for a request with no cursor, and an empty page for one with a cursor.
	'POST /__changes': ( { res, body } ) => {
		state.changes = Array.isArray( body.pages ) ? body.pages : [];
		return json( res, 200, { queued: state.changes.length } );
	},
	'GET /__changes': ( { res } ) => json( res, 200, state.changeCalls ),
	'POST /__reset': ( { res } ) => {
		Object.assign( state, { approved: false, tokens: 0, refreshes: 0, leads: [], initiate: null, jpegHits: [], scenic: false, mode: 'up', apiHits: [], statusCalls: [], reviewPrompt: { eligible: false, reason: '', at: '' }, changes: [], changeCalls: [], ...writeLog() } );
		return json( res, 200, { ok: true } );
	},
	// Makes the status call answer that the site may be asked for a review.
	'POST /__review': ( { res, url } ) => {
		state.reviewPrompt = { eligible: true, reason: url.searchParams.get( 'reason' ) || 'first_client_download', at: '2026-10-09T10:00:00Z' };
		return json( res, 200, state.reviewPrompt );
	},
	'GET /__state': ( { res } ) => json( res, 200, state ),
	// Switches the platform between 'up', 'down' (every call answers 503),
	// 'unpublished' (the images answer 404 and the library lists nothing),
	// 'unlisted' (the library lists nothing while the images still answer),
	// 'storage_full' (an upload answers 413: the account is at its storage cap)
	// and 'no_write' (the write routes answer 403, as for a token paired
	// without galleries:write).
	'POST /__mode': ( { res, url } ) => {
		state.mode = url.searchParams.get( 'mode' ) || 'up';
		return json( res, 200, { mode: state.mode } );
	},
	'POST /api/v1/auth/devices/initiate': deviceInitiate,
	'POST /api/v1/auth/devices/token': deviceToken,
	'POST /api/v1/auth/devices/refresh': ( { res } ) => {
		state.refreshes += 1;
		return json( res, 200, { status: 'approved', ...tokenPair() } );
	},
	// The plugin stats call (wiebe-xyz/professionals#1705, #1710). Any scope works.
	'POST /api/v1/auth/devices/status': authed( ( { res, body } ) => {
		state.statusCalls.push( body );
		return json( res, 200, {
			device_id: 'e2e-device',
			client_id: 'wordpress',
			site_url: typeof body.site_url === 'string' ? body.site_url : '',
			review_prompt: state.reviewPrompt,
			error_reporting: { endpoint: ORIGIN, project: 'wordpress-plugin', key: 'e2e-key', environment: 'e2e' },
			usage_reporting: { endpoint: ORIGIN, project: 'wordpress-plugin-usage', key: 'e2e-usage-key', environment: 'e2e' },
		} );
	} ),
	'POST /api/v1/auth/devices/signout': authed( ( { res } ) => {
		res.writeHead( 204 );
		return res.end();
	} ),
	// Adds one origin and answers with the whole list.
	'POST /api/v1/embed/origins': authed( ( { res, body } ) =>
		json( res, 200, { origins: typeof body.origin === 'string' ? [ body.origin ] : [] } )
	),
	// Public: the platform refuses a scoped token here, so a bearer gets 403.
	'GET /api/v1/embed/script': ( { res, bearer } ) =>
		bearer
			? json( res, 403, { error: 'this app is not allowed to use this endpoint', code: 'forbidden' } )
			: json( res, 200, { script_url: `/share/embed/embed.${ EMBED_VERSION }.js`, version: EMBED_VERSION } ),
	'GET /api/v1/embed/changes': authed( ( { res, url } ) => {
		const since = url.searchParams.get( 'since' ) || '';
		state.changeCalls.push( { since, limit: Number( url.searchParams.get( 'limit' ) ) || 0 } );
		// The answer shape of docs/embed-api.md in the platform repository: gallery ids, the serving
		// state of each gallery written since the cursor (`unavailable` with a reason, `available`),
		// and photo entries { id, gallery_id }.
		const galleries = { created: [], updated: [], deleted: [], unavailable: [], available: [] };
		const photos = { created: [], updated: [], deleted: [] };
		const queued = state.changes.shift();
		if ( queued ) {
			return json( res, 200, { cursor: 'cursor-next', has_more: false, resync: false, galleries, photos, ...queued } );
		}
		return json( res, 200, { cursor: since || 'cursor-1', has_more: false, resync: '' === since, galleries, photos } );
	} ),
	'GET /api/v1/embed/photos': authed( libraryPage ),
	'POST /api/v1/embed/galleries': authed( ( { res, body } ) => {
		const status = writeRefused() || ( body && body.title ? 201 : 400 );
		state.galleryCreates.push( { status, body } );
		if ( status !== 201 ) {
			return writeError( res, status, 'title required' );
		}
		return json( res, 201, { id: 'g-e2e-new', slug: 'new', title: body.title, url: `${ ORIGIN }/share/g/new` } );
	} ),
	'GET /api/v1/embed/galleries': authed( ( { res } ) => json( res, 200, [ GALLERY, GALLERY_PARALLAX ] ) ),
	'GET /api/v1/embed/galleries/g-e2e-error': ( { res } ) => json( res, 503, { error: 'unavailable' }, { 'access-control-allow-origin': '*' } ),
	'GET /share/embed/embed.js': embedScript,
	'HEAD /share/embed/embed.js': embedScript,
	'GET /api/v1/embed/galleries/g-e2e': ( { req, res } ) =>
		json( res, 200, publicGallery( `http://${ req.headers.host }` ), { 'access-control-allow-origin': '*' } ),
	'GET /api/v1/embed/galleries/g-e2e-parallax': ( { req, res } ) =>
		json(
			res,
			200,
			publicGallery( `http://${ req.headers.host }`, { id: 'g-e2e-parallax', slug: 'sample-parallax', title: 'Sample parallax', layout: 'parallax' } ),
			{ 'access-control-allow-origin': '*' }
		),
	'GET /api/v1/embed/galleries/g-e2e-fifty': ( { req, res } ) =>
		json(
			res,
			200,
			publicGallery( `http://${ req.headers.host }`, { id: 'g-e2e-fifty', slug: 'sample-fifty', title: 'Sample fifty', version: 'e2e0000000000050' }, FIFTY_PHOTOS ),
			{ 'access-control-allow-origin': '*' }
		),
	'POST /share/embed/view': ( { res } ) => {
		res.writeHead( 204, { 'access-control-allow-origin': '*' } );
		return res.end();
	},
	'GET /oembed': oembed,
	'POST /api/v1/leads': authed( ( { res, body } ) => {
		state.leads.push( body );
		return json( res, 201, { id: `lead-${ state.leads.length }`, duplicate: false } );
	} ),
};

// Galleries the embed has nothing to show for. g-e2e-empty has no photos at
// all. g-e2e-png holds one PNG photo: the gallery list would count it, and the
// public payload leaves it out (wiebe-xyz/professionals#2330).
const NOTHING_TO_SHOW = /^\/api\/v1\/embed\/galleries\/(g-e2e-empty|g-e2e-png)$/;

function emptyGallery( { req, res, url } ) {
	const id = url.pathname.split( '/' ).pop();
	const origin = `http://${ req.headers.host }`;
	return json(
		res,
		200,
		{
			id,
			slug: id,
			title: id === 'g-e2e-png' ? 'PNG only' : 'Empty',
			description: '',
			layout: 'grid',
			url: `${ origin }/share/g/${ id }`,
			site_url: `${ origin }/studio-e2e`,
			photo_count: id === 'g-e2e-png' ? 1 : 0,
			badge: { show: false, prominent: false, url: `${ origin }/made-with?ref=embed-badge` },
			photos: [],
			version: 'e2e0000000000002',
		},
		{ 'access-control-allow-origin': '*' }
	);
}


const EMBEDDABLE = /^\/api\/v1\/embed\/galleries\/[^/]+\/embeddable$/;
const UPLOAD = /^\/api\/v1\/embed\/galleries\/[^/]+\/photos$/;
const PHOTO = /^\/api\/v1\/embed\/photos\/[^/]+$/;
const PHOTOS = /^\/api\/v1\/embed\/galleries\/g-e2e\/photos$/;

// The photo shape of the public gallery payload (docs/embed-api.md), as the
// token list route of wiebe-xyz/professionals#1868 answers it.
const PHOTO_LIST = [ 'p-1', 'p-2', 'p-3' ].map( ( id, index ) => ( {
	id,
	width: 3000,
	height: 2000,
	alt: '',
	title: [ 'Bride', 'Groom', 'Rings' ][ index ],
	caption: '',
	url: `${ ORIGIN }/share/g/spring-wedding/photo/${ id }`,
	gallery_id: 'g-e2e',
	gallery_title: 'Spring wedding',
	thumbnail_url: `${ ORIGIN }/img/${ id }/thumb.jpg`,
	full_url: `${ ORIGIN }/img/${ id }/web.jpg`,
	images: [
		{ variant: 'thumb', url: `${ ORIGIN }/img/${ id }/thumb.jpg`, width: 400, height: 400 },
		{ variant: 'web', url: `${ ORIGIN }/img/${ id }/web.jpg`, width: 1600, height: 1067 },
	],
} ) );

// The library-wide list the media source reads (GET /api/v1/embed/photos): the
// photos of every embeddable and available gallery, in the same photo shape.
// URLs follow the host of the request, because WordPress reaches the mock under
// another name than the test browser does and the importer only downloads from
// the platform's own host.
const LIBRARY = [
	[ 'p-1', 'Bride', 'g-e2e', 'Spring wedding' ],
	[ 'p-2', 'Groom', 'g-e2e', 'Spring wedding' ],
	[ 'p-3', 'Rings', 'g-e2e', 'Spring wedding' ],
	[ 'p-4', 'Falling leaves', 'g-e2e-autumn', 'Autumn walk' ],
];

function libraryPage( { req, res, url } ) {
	const origin = `http://${ req.headers.host }`;
	const entries = state.scenic ? SCENIC_LIBRARY : LIBRARY;
	const [ webWidth, webHeight ] = state.scenic ? SCENIC_WEB : [ 1600, 1067 ];
	const photos = entries.map( ( [ id, title, galleryId, galleryTitle ] ) => ( {
		id,
		width: 3000,
		height: 2000,
		alt: '',
		title,
		caption: '',
		url: `${ origin }/share/g/spring-wedding/photo/${ id }`,
		gallery_id: galleryId,
		gallery_title: galleryTitle,
		thumbnail_url: `${ origin }/img/${ id }/thumb.jpg`,
		full_url: `${ origin }/img/${ id }/web.jpg`,
		images: [
			{ variant: 'thumb', url: `${ origin }/img/${ id }/thumb.jpg`, width: 400, height: 400 },
			{ variant: 'web', url: `${ origin }/img/${ id }/web.jpg`, width: webWidth, height: webHeight },
		],
	} ) );
	const limit = Math.min( Number( url.searchParams.get( 'limit' ) ) || 50, 200 );
	const offset = Number( url.searchParams.get( 'offset' ) ) || 0;
	if ( state.mode === 'unpublished' || state.mode === 'unlisted' ) {
		return json( res, 200, { photos: [], total: 0, limit, offset } );
	}
	return json( res, 200, { photos: photos.slice( offset, offset + limit ), total: photos.length, limit, offset } );
}

// One page of the list: limit (default 50, max 200) and offset, the way the
// platform pages it.
function photoPage( { res, url } ) {
	const limit = Math.min( Number( url.searchParams.get( 'limit' ) ) || 50, 200 );
	const offset = Number( url.searchParams.get( 'offset' ) ) || 0;
	return json( res, 200, { photos: PHOTO_LIST.slice( offset, offset + limit ), total: PHOTO_LIST.length, limit, offset } );
}

const EMBED_VERSIONED = /^\/share\/embed\/embed\.[a-f0-9]{12}\.js$/;

// The status a write route answers in the current mode instead of its usual
// one, 0 when it answers as usual.
function writeRefused( upload = false ) {
	if ( state.mode === 'no_write' ) {
		return 403;
	}
	return upload && state.mode === 'storage_full' ? 413 : 0;
}

function writeError( res, status, fallback ) {
	if ( status === 403 ) {
		return json( res, 403, { error: 'the token lacks the scope galleries:write', code: 'forbidden' } );
	}
	if ( status === 413 ) {
		return json( res, 413, { error: 'this upload would pass the storage quota of the plan', code: 'storage.quota_exceeded' } );
	}
	return json( res, status, { error: fallback } );
}

// Write routes of the platform (galleries:write): upload and photo metadata.
function writeRoute( method, pathname ) {
	if ( method === 'POST' && UPLOAD.test( pathname ) ) {
		return authed( ( { res, req, raw } ) => {
			const galleryId = pathname.split( '/' )[ 5 ];
			const status = writeRefused( true ) || 202;
			state.uploads.push( { status, gallery_id: galleryId, ...uploadedFile( req, raw ) } );
			if ( status !== 202 ) {
				return writeError( res, status, '' );
			}
			const accepted = state.uploads.filter( ( upload ) => upload.status === 202 ).length;
			return json( res, 202, { id: `p-up-${ accepted }`, status: 'uploaded', gallery_id: galleryId, filename: String( req.headers[ 'content-type' ] ).startsWith( 'multipart/' ) ? 'upload.jpg' : '' } );
		} );
	}
	if ( method === 'PATCH' && PHOTO.test( pathname ) ) {
		return authed( ( { res, body } ) => {
			const fields = body && typeof body === 'object' ? body : {};
			if ( ! [ 'title', 'caption', 'alt' ].some( ( key ) => key in fields ) ) {
				return json( res, 400, { error: 'nothing to update' } );
			}
			return json( res, 200, { id: pathname.split( '/' )[ 4 ], ...fields } );
		} );
	}
	if ( method === 'PUT' && EMBEDDABLE.test( pathname ) ) {
		return authed( ( { res } ) => {
			state.embeddable.push( pathname.split( '/' )[ 5 ] );
			return json( res, 200, { id: pathname.split( '/' )[ 5 ], embeddable: true, available: true } );
		} );
	}
	return null;
}

function findRoute( method, pathname ) {
	if ( ( method === 'GET' || method === 'HEAD' ) && EMBED_VERSIONED.test( pathname ) ) {
		return embedScript;
	}
	if ( method === 'GET' && NOTHING_TO_SHOW.test( pathname ) ) {
		return emptyGallery;
	}
	if ( method === 'GET' && IMAGE.test( pathname ) ) {
		return image;
	}
	if ( method === 'GET' && PHOTOS.test( pathname ) ) {
		return authed( photoPage );
	}
	const write = writeRoute( method, pathname );
	if ( write ) {
		return write;
	}
	return routes[ `${ method } ${ pathname }` ];
}

const server = createServer( async ( req, res ) => {
	const url = new URL( req.url, 'http://mock' );
	const { body, raw } = await readBody( req );
	const bearer = ( req.headers.authorization || '' ).replace( /^Bearer /, '' );
	const handler = findRoute( req.method, url.pathname );
	if ( ! handler ) {
		return json( res, 404, { error: 'not found' } );
	}
	if ( url.pathname.startsWith( '/api/' ) ) {
		// Recorded so a test can prove that a front end request made no call.
		state.apiHits.push( `${ req.method } ${ url.pathname }` );
	}
	if ( ! url.pathname.startsWith( '/__' ) ) {
		if ( state.mode === 'down' ) {
			return json( res, 503, { error: 'platform down' } );
		}
		if ( state.mode === 'unpublished' && IMAGE.test( url.pathname ) ) {
			return json( res, 404, { error: 'not found' }, { 'cache-control': 'no-store' } );
		}
	}
	return handler( { req, res, url, body, raw, bearer } );
} );

server.listen( PORT, '0.0.0.0', () => console.log( `mock platform on ${ PORT }` ) );
