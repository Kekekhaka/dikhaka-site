# Privacy policy update for review: contact form via Cloudflare and Azure

Status: **approved on 1 December 2026** by the reviewer who approved the 27 November 2026 policy. Applied to `site-config.json`.
Live from the deploy that also switches on the Turnstile site key. This file is not published (`scripts/build.sh` copies only site files).

## Why
The contact form will send messages from the page instead of opening the visitor's email app. On the way, a message passes through
Cloudflare (website host, Turnstile spam check, the Worker at `/api/contact`) and Microsoft Azure Communication Services (delivers the
email to hello@dikhaka.co.za). Nothing is stored by the Worker and nothing about the visitor is logged.

## Proposed changes (`site-config.json` → `privacy`)
| Value | Live now (approved) | Proposed |
|---|---|---|
| `serviceProvider` | Absolute Hosting (our email provider, based in South Africa) | Cloudflare (hosts the website and runs the Turnstile spam check on the form), Microsoft Azure Communication Services (delivers the form message to our mailbox) and Absolute Hosting (our email provider, based in South Africa) |
| `hostingLocation` | South Africa, in our mailbox with Absolute Hosting | South Africa, in our mailbox with Absolute Hosting. On the way, the form message passes through Cloudflare and Microsoft Azure, which do not keep a copy for us |
| `cookies` | We do not use cookies or analytics. If you press "Pause motion", your browser remembers that choice on your own device; it is not sent to us. | We do not use cookies or analytics. When you use the contact form, Cloudflare Turnstile checks that you are not a bot; Cloudflare processes technical details about your browser for that check only. If you press "Pause motion", your browser remembers that choice on your own device; it is not sent to us. |
| `lastUpdated` | 27 November 2026 | 27 November 2026 (contact form update, awaiting review) |

For `lastUpdated`, use the approval date, for example "1 December 2026".

## After approval
1. Copy the proposed values into `site-config.json` (and set `lastUpdated`).
2. Put the Turnstile site key in `contact.turnstileSiteKey`; set the Worker secrets (see README "Setting up the contact API").
3. Commit and push to `main`: Cloudflare builds and deploys automatically.
