# V10.2 — Static-only downloads

- Removed the Cloudflare Worker download relay and all relay configuration requirements.
- Download Manager now attempts direct browser streaming only.
- On CORS/network/HTTP failures, it exposes a native browser download link with a clear explanation.
- Updated the documentation for static-only deployment and local-only Unknown Finder behaviour.
- No server, custom subdomain, Cloudflare account, or backend deployment is needed.
