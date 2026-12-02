# LILAX Download Manager — CORS Relay Setup

## Why “Failed to fetch” happened

A browser cannot read a cross-origin file response unless the file host sends CORS headers that allow the LILAX website. When it does not, JavaScript receives a generic `Failed to fetch` error and cannot read the file size or progress. This is imposed by the source server's browser security policy; frontend JavaScript alone cannot bypass it.

## What V10.1 changes

The Download Manager now tries the direct file host first. If the browser blocks that request, and `downloadProxyEndpoint` is configured, it retries through the LILAX Cloudflare Worker. The Worker streams the upstream response body and exposes `Content-Length`, `Content-Range`, `Accept-Ranges` and related headers to the website. The file is streamed through the Worker; it is not stored by LILAX.

The relay is intentionally **not an unrestricted proxy**. By default it allows only `apple.com`, `cdn-apple.com` and `microsoft.com` (including their subdomains). Other trusted hosts must be added to `ALLOWED_DOWNLOAD_HOSTS`. Redirects are checked against the same allow-list, HTTPS is mandatory, non-standard ports and IP/local hosts are rejected, and the endpoint has a per-IP rate limit. Some sources can still block server-side requests, require login/cookies, expire signed URLs or deny downloads; those cannot be bypassed by this relay.

## Deploy the relay

1. Install Node.js and Wrangler, then open a terminal in the extracted project folder.
2. Run:

   ```bash
   cd backend
   npx wrangler login
   npx wrangler deploy
   ```

3. Wrangler prints your Worker URL, usually `https://lilax-services.<your-subdomain>.workers.dev`. The download endpoint is that URL plus `/download`.
4. Open the root `config.js` and set `downloadProxyEndpoint` to the full endpoint, for example:

   ```js
   window.LILAX_CONFIG = Object.freeze({
     phoneLookupEndpoint: "",
     downloadProxyEndpoint: "https://lilax-services.YOUR-SUBDOMAIN.workers.dev/download"
   });
   ```

5. Commit and push the updated website files to GitHub Pages.

The existing optional Twilio number lookup endpoint can continue to use the same Worker URL plus `/lookup` in `phoneLookupEndpoint`. Do not put API secrets in `config.js`.

## Add another trusted download host

Only do this for a source you trust. Edit `ALLOWED_DOWNLOAD_HOSTS` in `backend/wrangler.toml`, adding the registrable host (comma-separated), then redeploy. Example:

```toml
ALLOWED_DOWNLOAD_HOSTS = "apple.com,cdn-apple.com,microsoft.com,example.org"
```

The Worker also checks every redirect destination against this list. Do not add broad hosting platforms unless you specifically trust the destination; for example, allowing all of `googleusercontent.com` or `cloudfront.net` would permit relaying many unrelated customer files.

## Progress and speed behaviour

When the upstream server provides a readable `Content-Length`, LILAX shows percentage, total size, remaining size, average throughput and ETA. When it omits the size, LILAX still shows received bytes and speed but percentage/remaining/ETA cannot be calculated accurately. The displayed transfer speed is measured throughput, not a promise that the relay will accelerate the source server.

On supported Chromium browsers over HTTPS, the File System Access API writes chunks directly to the selected file. Other browsers use an in-memory fallback capped at 150 MiB. If the source refuses the relay, requires authentication, or uses an unsupported redirect, LILAX offers the original direct URL as a browser-managed fallback.

## Security notes

- The Worker allows requests only from `https://noname404-code3.github.io` by default.
- It requires HTTPS upstream URLs, rejects credentials in URLs, IP/local hosts and non-standard ports.
- It re-validates every redirect host.
- It forwards only the Range/If-Range request headers and selected response headers.
- Rate limiting is enabled for relay requests.
- The Worker streams bytes without persisting the file.
- Never use the relay for copyrighted files you are not authorized to download or distribute.
