// @ts-check
// Teardown for a context that openEmbed returned.

/**
 * Closes the context. Its requests go through route handlers that proxy them to
 * the mock platform, and one can still be running when a test is done. The test
 * is done with these pages, so what such a handler throws is dropped; without
 * this it fails a test, often while the next page opens.
 *
 * @param {import('@playwright/test').BrowserContext} context
 */
async function closeEmbed( context ) {
	for ( const page of context.pages() ) {
		await page.unrouteAll( { behavior: 'ignoreErrors' } );
	}
	await context.unrouteAll( { behavior: 'ignoreErrors' } );
	await context.close();
}

module.exports = { closeEmbed };
