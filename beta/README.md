# Lumnos Games beta

This directory is a build overlay for the release repository. The packaging job extracts the original archives, then applies the desktop changes. No backend credentials belong in either Mac app. No production deployment or release is triggered by opening the PR.

## Test locally

Use Node 24. From beta run the following commands.

    npm ci
    node --test tests/*.test.mjs
    npx wrangler deploy --dry-run --env="" --outdir ../bundle
    node tests/d1.integration.mjs

Use a clean app directory. Extract both archives in the order used in the workflow. Run scripts/apply.mjs with that directory as its argument and ORIGIN and LICENSE_PUBLIC set to the staging Worker URL and its PEM public key. Inside the app run npm ci and npm start. Use WS_EDITION=lite for Lite. Use a temporary WORLDSMITH_DATA and --user-data-dir for tests. Production packages ignore WS_EDITION. The original model and project directories, app names and bundle identifiers remain unchanged.

## Provision each environment

1. The D1 schemas were created via the dashboard. Migrations are idempotent. Set the GitHub environment names to staging, production and mac-release. Restrict production and mac-release to protected main with approval. Set CLOUDFLARE_ACCOUNT_ID and secret CLOUDFLARE_API_TOKEN for each backend environment. Scope the token to the account, Workers Scripts edit and D1 edit. Use the base Wrangler configuration for staging and --env production for production. A main push affecting beta deploys staging. Production requires a manual workflow dispatch.
2. Set up a dedicated Clerk app with separate development and production instances. Enable verified primary email, Google and Apple, sign-up, and hash routing. Allow the exact Worker HTTPS origin as a redirect. Restrict untrusted origins. Validate the origin in the actual Clerk session token. Use an owned custom domain for production if required by Clerk, updating the origin check in scripts/apply.mjs before signing.
3. Deploy the Worker without secrets first. It returns 503 for account routes until configured. Use wrangler secret put for CLERK_PK (publishable key), CLERK_ISSUER (HTTPS frontend API origin without a trailing slash), CLERK_SECRET (backend secret), and LICENSE_PRIVATE (PKCS8 PEM). Run node scripts/keys.mjs staging or production once per environment in a secure local checkout. Back up the private key in an encrypted vault before using it. Never commit .keys. Upload only the corresponding public SPKI PEM as LICENSE_PUBLIC to the desktop build environment. Rotating without overlapping keys requires replacing existing apps.
4. Check /health and test with a real account before inviting anyone. An approved user opens sign-in from the Mac app and confirms the matching browser challenge. The fallback code is single-use and valid for three minutes. Do not paste tokens in chat. The user can manage linked devices, sign out and request deletion. Disable duplicate account deletion in the Clerk profile if possible. The explicit deletion endpoint removes D1 data and Clerk identity. External deletion is reconciled on refresh. Monitor orphaned records and add a deletion webhook before wider rollout.

## Trial operations

The trial starts when an approved tester first activates a Mac. Lite remains free. Initial activation and private downloads require a US connection. Allow only one active Mac per account. No card is required. A signed offline ticket lasts at most seven days and never past trial end. Connected apps renew on launch and every six hours. Revocation cannot instantly invalidate an offline ticket. An in-progress generation may finish. Existing projects remain available. No prompts, games or model data are sent to the Worker. The device identifier is a random installation UUID. Logging out removes its local session.

For an authorized extension use node scripts/extend.mjs staging user_ID 7 (or production). Check the returned account and new expiration. The extension applies on refresh. To suspend, set blocked to 1 for that account via D1 and revoke its devices. There is no Stripe access or automatic paid renewal in this phase. Account deletion and re-registration, edited client code and historical public binaries are outside this trial guard.

## Signed release and recovery

Use a Developer ID Application certificate, plus a notarization API key. In mac-release set variables APPLE_IDENTITY (full certificate name), APPLE_KEY_ID, APPLE_ISSUER, LICENSE_PUBLIC and ORIGIN. Put the base64 P12 and P8 in secrets APPLE_CERT_BASE64 and APPLE_API_KEY_BASE64, plus APPLE_CERT_PASSWORD. Use a dedicated ephemeral macOS ARM runner. Verify hardened runtime compatibility for every nested engine, helper and native module on a clean Mac.

Run signed-draft with a higher three-part version than both installed editions and all previous releases. The draft contains DMGs, per-edition ZIPs and JSON feeds. Keep it a draft until both installations, model and project preservation, signed upgrade N to N+1, restart, Gatekeeper, offline expiry, deletion and recovery are proven. Install into Applications. Publish as the latest regular release for the update URLs to work. Retire the legacy release workflow before public rollout so it cannot replace the latest signed feeds. Existing updater-less builds require one manual install.

For rollback stop distribution, restore the prior known-good app code with the beta overlay intact, rebuild with a higher version, test and publish a corrective signed release. Do not replace a published tag or silently downgrade. Keep prior installer files and backups of user data. No automatic rollback is claimed. Roll back the Worker independently with Wrangler and use backward-compatible D1 migrations.


## Private beta deployment

Apply both migrations before deploying. Keep development and production separate. Configure ADMIN_EMAIL as a secret and enable authenticator and backup codes. A recent verified second factor is required for administrator actions. Enrollment opens only with a live Clerk key, HTTPS AGREEMENT_URL and PRIVACY_URL and a TERMS_VERSION value. Check the homepage and switch its links to the production origin before announcing enrollment.

Bind a private R2 bucket as INSTALLERS. Keep public R2 hosting off. Only enable a release row after verifying its Apple signature, notarization, byte count and SHA-256 against the immutable private object. Never publish beta installers or updates as GitHub release assets. The existing public release and updater workflow is unsuitable for a restricted beta. Keep it disabled for private builds until an authenticated update channel has been tested.

The outbox records notification intent only. There is no delivery service attached. Set retention rules, configure a verified sending domain, check current consent at delivery time and test unsubscribe before enabling a sender. Review logs, monitoring and recovery procedures before accepting production data.
