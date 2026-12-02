# LILAX Unknown Finder — static-only mode

Unknown Finder uses local international phone-number metadata in the browser to parse and format a number, identify its numbering region and calling code, and check whether its length and prefix match numbering-plan rules.

No backend, Cloudflare Worker, Twilio credentials, or online lookup service is configured in this static-only build. The tool does not identify a subscriber, prove that a SIM is active, or return caller-name and spam-reputation data. For caller identity information, use a provider's official lookup flow where available and permitted.
