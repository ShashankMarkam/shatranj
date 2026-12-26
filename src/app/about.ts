/** Where the app's source code is published (required by GPL-3.0 because Stockfish runs in the browser).
 *  Empty until the repository is public; fill this in before launch. */
export const SOURCE_URL = 'https://github.com/ShashankMarkam/shatranj';
/** Where donations go (a payment page or UPI link). Empty hides the Donate button until there is a real one. */
export const DONATE_URL = '' as string;
export const ENGINE_NAME = 'Stockfish 19 Lite';
export const ENGINE_SOURCE_URL = 'https://github.com/nmrugg/stockfish.js';
/** The public Google OAuth client id for "Sign in with Google" (not a secret). Empty hides the account section. */
export const GOOGLE_CLIENT_ID = '356203717891-t5e3qjv3fq1dnpmgv297g53tepoc726i.apps.googleusercontent.com' as string;
/** Whether iPhones and iPads sign in by leaving the page, the only way Google supports there. True once /api/google on this site
 *  is an authorised redirect address of the client id above; before that Google refuses it with redirect_uri_mismatch. */
export const GOOGLE_REDIRECT = false as boolean;
