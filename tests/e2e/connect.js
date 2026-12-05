// @ts-check
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const { expect } = require( '@playwright/test' );
const { mock } = require( './helpers' );

const SETTINGS = '/wp-admin/options-general.php?page=profotograaf';

/**
 * Brings the site to "not connected", whatever an earlier test left behind.
 *
 * While a pairing is pending the settings page has neither a Connect nor a
 * Disconnect button, so one missed approval used to fail every later spec.
 *
 * @param {import('@playwright/test').Page} page Signed-in page.
 */
async function leaveDisconnected( page ) {
	await page.goto( SETTINGS );
	const cancel = page.locator( '#profotograaf-pairing' ).getByRole( 'button', { name: 'Cancel' } );
	const disconnect = page.getByRole( 'button', { name: 'Disconnect' } );
	const connectButton = page.getByRole( 'button', { name: 'Connect to Profotograaf' } );
	await expect( cancel.or( disconnect ).or( connectButton ).first() ).toBeVisible();
	if ( await cancel.isVisible() ) {
		await cancel.click();
	} else if ( await disconnect.isVisible() ) {
		await disconnect.click();
	}
	await expect( connectButton ).toBeVisible();
}

/**
 * Whether a request is the settings page asking if the pairing was approved.
 *
 * @param {import('@playwright/test').Request} request
 */
function isPoll( request ) {
	return request.url().includes( 'admin-ajax.php' ) && ( request.postData() || '' ).includes( 'action=profotograaf_poll' );
}

/**
 * Logs every poll as it happens, so a hook that runs out of time still shows
 * them. Only HTTP status and pairing state are printed.
 *
 * @param {import('@playwright/test').Page} page
 * @param {(line: string) => void}          log
 */
function watchPolls( page, log ) {
	page.on( 'request', ( request ) => {
		if ( isPoll( request ) ) {
			log( 'poll sent' );
		}
	} );
	page.on( 'requestfailed', ( request ) => {
		if ( isPoll( request ) ) {
			log( `poll failed: ${ request.failure()?.errorText }` );
		}
	} );
	page.on( 'response', async ( response ) => {
		if ( ! isPoll( response.request() ) ) {
			return;
		}
		log( `poll answered HTTP ${ response.status() }` );
		try {
			const { success, data } = await response.json();
			log( `poll result success=${ success } status=${ data?.status } interval=${ data?.interval } message=${ data?.message }` );
		} catch {
			log( 'poll body gone: the page reloaded' );
		}
	} );
}

/**
 * Logs what the page shows, then what the server renders on a fresh load.
 *
 * @param {import('@playwright/test').Page} page
 * @param {(line: string) => void}          log
 */
async function logPairingState( page, log ) {
	const read = () =>
		page.evaluate( () => ( {
			path: window.location.pathname,
			pairingPanel: !! document.getElementById( 'profotograaf-pairing' ),
			panelStatus: document.querySelector( '.profotograaf-pairing__status' )?.textContent.trim(),
			notices: Array.from( document.querySelectorAll( '.profotograaf-settings .notice p' ), ( p ) => p.textContent.trim() ),
			connected: !! document.querySelector( '.profotograaf-status--connected' ),
		} ) );
	try {
		log( `page as it stands: ${ JSON.stringify( await read() ) }` );
		await page.goto( SETTINGS, { timeout: 3000 } );
		log( `after a fresh load: ${ JSON.stringify( await read() ) }` );
	} catch ( error ) {
		log( `pairing state not readable: ${ String( error ).split( '\n' )[ 0 ] }` );
	}
}

/**
 * Connects the site to the mock platform, for a beforeAll hook.
 *
 * A missed approval stays a failure: the retry of the same spec fails too, so
 * a pass on the second try cannot turn the run green. Other specs start from a
 * clean "not connected" state and run as usual.
 *
 * @param {import('@playwright/test').Page}     page     Signed-in page.
 * @param {import('@playwright/test').TestInfo} testInfo The hook's test info.
 */
async function connect( page, testInfo ) {
	const spec = path.basename( testInfo.file );
	// Playwright empties the output directory when a run starts.
	const missed = path.join( testInfo.project.outputDir, `connect-missed-${ spec }` );
	const started = Date.now();
	const log = ( /** @type {string} */ line ) => process.stdout.write( `[connect ${ spec } +${ ( ( Date.now() - started ) / 1000 ).toFixed( 1 ) }s] ${ line }\n` );

	await leaveDisconnected( page );
	if ( fs.existsSync( missed ) ) {
		throw new Error( `The first attempt of ${ spec } did not connect. See its [connect] log lines.` );
	}
	watchPolls( page, log );
	// Written before connecting and removed on success, so a hook timeout leaves it.
	fs.mkdirSync( testInfo.project.outputDir, { recursive: true } );
	fs.writeFileSync( missed, '' );

	await page.getByRole( 'button', { name: 'Connect to Profotograaf' } ).click();
	await expect( page.locator( '.profotograaf-code' ) ).toBeVisible();
	log( 'code shown' );
	await mock( '/__approve' );
	log( 'mock approved' );
	try {
		await expect( page.getByText( 'Connected to Profotograaf.' ) ).toBeVisible( { timeout: 20_000 } );
	} catch ( error ) {
		await logPairingState( page, log );
		throw error;
	}
	fs.rmSync( missed );
}

module.exports = { connect, leaveDisconnected };
