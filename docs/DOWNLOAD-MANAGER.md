# LILAX Download Manager

## Using it

1. Open Tools → Download Manager.
2. Paste a direct `https://` file URL. A product/catalogue webpage is not a direct file URL.
3. Optionally enter a filename, then choose **Start download**.
4. In a Chromium browser on the deployed HTTPS site, select a save destination when prompted.
5. Monitor downloaded size, host-reported total size, remaining bytes, average transfer speed, ETA, percentage and current page-session data usage.

Apple firmware build cards and Windows/Office resource rows include a **Use LILAX Download Manager** action that pre-fills the direct URL. Press Start download to confirm the transfer.

## Browser and server requirements

The Download Manager uses the browser Fetch API and `ReadableStream`. Streaming progress is available only if the remote host permits CORS. To read the exact total size, the host should return a valid `Content-Length` header and expose it to browser JavaScript (for example, `Access-Control-Expose-Headers: Content-Length`). When total size is hidden, LILAX still shows bytes received and average throughput, but total size, remaining bytes, percentage and ETA are shown as unknown until the transfer completes.

On secure HTTPS pages, Chromium-based browsers with the File System Access API can write chunks directly to the file selected by the visitor. Other browsers use an in-memory Blob fallback capped at 150 MiB to avoid attempting to hold very large firmware images in RAM. Larger files, CORS-blocked servers, HTTP errors, or network failures provide a normal direct-link fallback.

## Speed and data accounting

LILAX does not have control over the remote server's speed, CDN routing, throttling, browser scheduling or the visitor's ISP. The displayed rate is a rolling transfer average derived from bytes received and elapsed time, not a guaranteed maximum-speed figure. Session data usage counts bytes delivered to the Download Manager since the page was opened; it does not count unrelated website, browser-tab, app or system traffic.

## Security

Only HTTPS URLs are accepted. Requests omit cookies and browser credentials (`credentials: omit`). The browser connects directly to the supplied host; LILAX does not relay or store the downloaded bytes. Only paste download URLs from sources you trust.
