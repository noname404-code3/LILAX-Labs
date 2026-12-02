# V10 history (superseded by V10.2 Static-only)

This file records the original V10 and V10.1 implementation history. The optional CORS relay described below has been removed in V10.2. It is not present in the current project and no Cloudflare account, Worker, subdomain, or backend deployment is needed. See [DOWNLOAD-MANAGER.md](DOWNLOAD-MANAGER.md) for the current static-only behaviour.

# V10 — Winter Download Manager

- Added a single full-site winter aurora background and re-enabled snowfall through December 31, 2026.
- Added Download Manager as tool 03 and increased the in-page tool workspace to six instruments.
- Added streamed downloads with progress percentage, received/total/remaining size, observed transfer speed, ETA, cancellation, 90-second inactivity protection, and page-session data usage.
- Added direct-link fallback for CORS failures, unsupported browsers, oversized in-memory transfers and source-server errors.
- Added one-click URL handoff to Download Manager from Apple firmware cards and Windows/Office direct download resources.
- Added documentation on CORS, File System Access support, memory fallback limits and session data accounting.

## V10.1 — CORS relay fix

- Added automatic retry through an optional Cloudflare Worker when a direct browser fetch is blocked by CORS/network policy.
- Added a streaming download relay with HTTPS validation, host allow-list, redirect re-validation, CORS response headers, Range forwarding and per-IP rate limiting.
- Default relay hosts: Apple and Microsoft domains. Additional trusted domains must be explicitly configured.
- Updated Download Manager messaging and deployment instructions.
