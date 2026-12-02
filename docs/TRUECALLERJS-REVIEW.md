# TruecallerJS archive review and Unknown Finder integration

## What was reviewed

The supplied archive is `truecallerjs` version `2.2.0`, a Node.js / TypeScript package. It is not a browser widget and it is not an official Truecaller SDK. Its README explicitly calls it a custom, unofficial script.

## Why the package is not bundled into the public website

- The library's login flow sends an onboarding OTP to a Truecaller account endpoint, and its search flow calls undocumented `/v2/search` and `/v2/bulk` endpoints.
- Search requests use an `installationId` as a bearer credential. A credential shipped in JavaScript to every visitor would be exposed to the public.
- The package is designed for Node.js and uses Axios and other server-side dependencies; the current LILAX site is a static GitHub Pages website with no private server environment.
- Truecaller's Terms of Service (effective 10 November 2025) state that automated scraping is prohibited and that using Truecaller services or an API as part of another application requires prior written approval and a separate agreement. See https://www.truecaller.com/terms-of-service

## Code reliability issues observed in the supplied archive

- `src/search.ts` assumes a parsed phone-number object exists in the search path; invalid inputs can fail before a meaningful validation response is produced.
- The single-search error handler wraps an Axios error in the same `Format` class used for successful data, even though the error object does not have the expected `data` structure.
- `bulkSearch()` serializes request errors and returns them as if they were `BulkSearchData`, so callers can receive a value that does not match the declared return type.
- `getCountryDetails()` can return an undefined country-table entry despite declaring a non-optional `CountryDetails` result; its fallback also uses misspelled placeholder strings and a fixed Andorra flag for an unknown country.
- The package test command contains shell-specific setup that is not portable, and the tests depend on live Truecaller onboarding/search services rather than deterministic mocks.

These issues are documented rather than patched into a browser bundle. Fixing their exception handling would not solve the authorization, privacy, token exposure, or Terms-of-Service issues.

## Replacement shipped in LILAX Labs

The Tools section now includes **Unknown Finder**. It performs a local E.164-style format check for one user-entered number, optionally copies the normalized number, and opens Truecaller's official reverse phone lookup page. It does not send numbers to LILAX, scrape Truecaller, run bulk searches, or display private subscriber records. Truecaller performs any actual lookup under its own sign-in, rate limits, and terms.

Official lookup page: https://www.truecaller.com/reverse-phone-number-lookup
