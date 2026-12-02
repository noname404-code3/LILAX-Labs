# LILAX Download Manager — Static-only mode

## No backend or Cloudflare account required

The Download Manager runs directly in the visitor's browser. There is no Worker, proxy, relay, server, custom domain, or backend to deploy.

## How downloads work

1. Paste a direct HTTPS file URL into the Download Manager.
2. LILAX calls the source directly using browser `fetch()` and streams the response in chunks when the source allows cross-origin browser access (CORS).
3. On supported Chromium browsers over HTTPS, chunks are written directly to a file selected by the visitor. Other browsers use an in-memory fallback capped at 150 MiB.
4. While the browser can read the stream, LILAX shows bytes downloaded, total size (when exposed), remaining size, average speed, ETA and session data usage.

## Why some files cannot show in-page progress

A source server can deny cross-origin JavaScript access through its CORS policy. When that happens, frontend-only JavaScript cannot read the response body or headers. This is a browser security restriction; no setting in GitHub Pages can bypass it.

For those sources, LILAX displays **Download directly**. Clicking it sends the original URL to the browser's native download handling. The browser may show its own transfer progress, but LILAX cannot read the speed, percentage, total size or remaining time for that transfer. Some servers may open a preview page, require sign-in, expire signed URLs, or block downloads; LILAX cannot override those source-side rules.

Exact in-page percentage, remaining bytes and ETA require the source to expose a readable `Content-Length` header. The transfer speed is measured throughput; LILAX cannot make a remote server deliver faster.

## Data usage and privacy

Session data usage counts only the bytes streamed by the LILAX Download Manager during the current page session. It does not measure traffic from other tabs or applications and does not count native browser fallback transfers, because the page cannot observe those bytes. Downloaded files are not stored by LILAX.

## Browser support

The File System Access API is supported in Chromium-based browsers on secure HTTPS origins. When unavailable, the page uses a memory fallback with a 150 MiB limit. Large files should be downloaded through a browser-supported file streaming flow or the source's native download link.
