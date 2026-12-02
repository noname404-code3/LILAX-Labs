/* LILAX Labs public configuration. Never put API secrets in this file. */
window.LILAX_CONFIG = Object.freeze({
  /* Optional Cloudflare Worker endpoints. Set these after deploying backend/. */
  phoneLookupEndpoint: "",
  /* Full Worker URL ending in /download. Example: https://lilax-services.YOUR-SUBDOMAIN.workers.dev/download */
  downloadProxyEndpoint: ""
});
