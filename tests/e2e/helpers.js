// @ts-check
const MOCK = `http://localhost:${ process.env.MOCK_PORT || 8090 }`;

/**
 * Logs in to wp-admin as the E2E administrator.
 *
 * @param {import('@playwright/test').Page} page
 */
async function login( page ) {
	await page.goto( '/wp-login.php' );
	// wp-login.php focuses and selects the username about 200 ms after loading. A fill
	// that starts before that gets its text moved into the username field.
	await page.waitForFunction( () => document.activeElement?.id === 'user_login' );
	await page.fill( '#user_login', 'admin' );
	await page.fill( '#user_pass', 'password' );
	await page.click( '#wp-submit' );
	await page.waitForURL( /wp-admin/ );
}

/**
 * Talks to the mock platform's control endpoints. Each call opens its own
 * connection: a kept-alive one that the mock closed while idle fails the next
 * call with "other side closed".
 *
 * @param {string} path
 * @param {'GET'|'POST'} method
 */
async function mock( path, method = 'POST' ) {
	const response = await fetch( `${ MOCK }${ path }`, { method, headers: { connection: 'close' } } );
	return response.json();
}

module.exports = { login, mock, MOCK };
