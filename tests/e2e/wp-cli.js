// WP-CLI for the E2E specs: one helper instead of a copy per spec file.
//
// `docker compose run --rm cli wp ...` starts a container per call, and a run makes about 750
// calls (#449). tests/e2e/up.sh starts one long-running `wpcli` container from the same image;
// every call here is a `docker exec` into it. A stack that has no such container (started by an
// older up.sh, or by hand) falls back to the per-call container, so nothing needs to know which.
//
//   const { wp, wpRaw } = require( './wp-cli' );
//   wp( 'option', 'get', 'blogname' );   // standard output, trimmed
//   wpRaw( 'option', 'get', 'blogname' ); // standard output as it came
//   wpAll( 'plugin', 'list' );             // standard output and standard error together
//
// E2E_COMPOSE_PROJECT names another compose project when a second stack runs.
const { execFileSync, spawnSync } = require( 'node:child_process' );
const path = require( 'node:path' );

const COMPOSE = path.join( __dirname, 'docker-compose.yml' );
const PROJECT = process.env.E2E_COMPOSE_PROJECT ? [ '-p', process.env.E2E_COMPOSE_PROJECT ] : [];
const COMPOSE_ARGS = [ 'compose', ...PROJECT, '-f', COMPOSE ];
const TIMEOUT = 240_000;

let container;

/**
 * The id of the running wpcli container, or '' when the stack has none.
 *
 * @return {string} Container id.
 */
function keptContainer() {
	if ( container === undefined ) {
		container = execFileSync( 'docker', [ ...COMPOSE_ARGS, 'ps', '--status', 'running', '-q', 'wpcli' ], { encoding: 'utf8' } ).trim();
	}
	return container;
}

/**
 * Runs WP-CLI in the E2E stack and returns both streams.
 *
 * @param {string[]} args WP-CLI arguments.
 * @return {{stdout: string, stderr: string}} Output of the command; throws when it fails.
 */
function wpResult( args ) {
	const id = keptContainer();
	const command = id ? [ 'exec', id, 'wp', ...args ] : [ ...COMPOSE_ARGS, 'run', '--rm', '-T', 'cli', 'wp', ...args ];
	const result = spawnSync( 'docker', command, { encoding: 'utf8', timeout: TIMEOUT } );
	if ( result.status !== 0 ) {
		throw new Error( `wp ${ args[ 0 ] } failed: ${ result.stderr || result.error?.message }` );
	}
	return { stdout: result.stdout, stderr: result.stderr };
}

/**
 * Runs WP-CLI in the E2E stack and returns standard output as it came.
 *
 * @param {...string} args WP-CLI arguments.
 * @return {string} Standard output.
 */
function wpRaw( ...args ) {
	return wpResult( args ).stdout;
}

/**
 * Runs WP-CLI in the E2E stack and returns standard output, trimmed.
 *
 * @param {...string} args WP-CLI arguments.
 * @return {string} Standard output.
 */
function wp( ...args ) {
	return wpRaw( ...args ).trim();
}

/**
 * Runs WP-CLI in the E2E stack and returns standard output and standard error together, trimmed.
 * WP_CLI::warning() and PHP notices write to standard error.
 *
 * @param {...string} args WP-CLI arguments.
 * @return {string} Both streams.
 */
function wpAll( ...args ) {
	const { stdout, stderr } = wpResult( args );
	return `${ stdout }\n${ stderr }`.trim();
}

module.exports = { wp, wpRaw, wpAll, wpResult };
