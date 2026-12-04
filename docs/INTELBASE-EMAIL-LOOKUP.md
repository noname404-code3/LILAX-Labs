# IntelBase email lookup handoff

The Email Lookup tool in LILAX Labs is a safe static-site handoff. It validates the email field, opens the official IntelBase email-search page, and copies the entered email so the visitor can paste it into IntelBase's own search form. IntelBase receives the address only when the visitor submits it there.

A fully embedded API integration is intentionally not included in this GitHub Pages build. IntelBase's API documentation states that API access requires a paid API-enabled plan, an `x-api-key` secret, and an IP-whitelisted request origin. A key placed in public browser JavaScript would be exposed to every visitor. A proper direct integration therefore needs a private server or serverless function with secrets stored server-side and an approved stable egress IP.

Official endpoints and policy: [Email Search](https://intelbase.is/email-search), [API docs](https://intelbase.is/docs), [Privacy Policy](https://intelbase.is/privacy-policy).
