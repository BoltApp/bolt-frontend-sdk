# Familiar for storefronts

Choose the content of one existing card. Keep the layout, destination, price and checkout under your store's control.

**Developer preview.** The selector runs locally in this branch. The proposed server API below has no deployed endpoint. You can run every example in the [quickstart](../README.md#try-familiar-locally) without credentials, storage or a shopper account.

## How a card changes

| | Image | Title | Subtitle |
|---|---|---|---|
| Original | Mountain range | Outerwear | Shop all |
| Return visit | Jacket | Trail jacket | See sizes |
| Permission withdrawn | Mountain range | Outerwear | Shop all |

```mermaid
flowchart LR
  A[Original card] --> B{Permission?}
  B -->|No| D[Keep original]
  B -->|Yes| C{Current decision for this app?}
  C -->|Missing or invalid| D
  C -->|Known variant| E[Show approved card]
```

## Initialize once

After building the branch, use the following import in a JavaScript module. Replace the demo identifiers with your own application configuration when provisioned. The application ID identifies the integration. Never use an email, shopper ID or server secret here.

```js
import { BoltSDK } from '@boltpay/bolt-js/familiar'

await BoltSDK.initialize({
  appId: 'fieldwork-demo',
  publishableKey: 'pk_example',
  environment: 'development',
})
```

For the full browser SDK change only the import to `@boltpay/bolt-js`. Use one entry point per page. Both expose the same initializer and selector, but each bundle creates its own instance. Adding a product still requires its permissions and setup.

## Select a card

```js
const original = { image: 'ridge', title: 'Outerwear', subtitle: 'Shop all' }
const variants = {
  trail: { image: 'jacket', title: 'Trail jacket', subtitle: 'See sizes' },
}

// Local fixture only. Never extend an expired decision in the browser.
const decision = {
  appId: 'fieldwork-demo',
  variant: 'trail',
  expiresAtMs: Date.now() + 60_000,
}

const choose = (permitted, result) =>
  BoltSDK.familiar.select({ original, variants, permitted, decision: result })

console.log(choose(true, decision).title)  // Trail jacket
console.log(choose(false, decision).title) // Outerwear
```

### Selector contract

`BoltSDK.familiar.select(input)` is synchronous. It returns one of the supplied card objects. Treat the result as read-only. The call does not fetch, track, mutate the page or schedule a reset.

| Field | Type | Meaning |
|---|---|---|
| `original` | Card | The page's normal content. Render this first. |
| `variants` | Record of cards | Merchant-approved content keyed by variant name. Only own properties qualify. |
| `permitted` | boolean | Pass true only while the current purpose is allowed. Unknown or denied means false. |
| `decision` | optional object | A short-lived selection. Omit it when no match exists. |
| `decision.appId` | string | Must equal the initialized application ID. |
| `decision.variant` | string | Must name a key in variants. |
| `decision.expiresAtMs` | number | Finite Unix time in milliseconds, strictly later than the current time. |

A card has three strings, `image`, `title` and `subtitle`. Resolve the image key against approved assets and supply matching alt text. Write copy using textContent. Never treat a decision as HTML, a discount entitlement or proof of an order.

## Keep the original available

1. Render the original before looking up a decision. Check permission before making a request. Keep the original on a timeout or error.
2. On response, check the page, placement, shop and current permission again. Ignore responses from an earlier view. Validate availability and promotions independently.
3. Re-render the original when permission changes or the decision expires. Cancel timers and pending requests when leaving the page. Recheck expiry when a background tab becomes visible.
4. Keep withdrawal separate from deleting saved data. An app must propagate deletion and revoke its server evidence even if the card is already gone.

## Proposed server API

**Design for discussion only.** The path, authorization scheme and response format are proposals. There is no service to call in this release. This example illustrates how a server could issue the selector input without sending a profile to the browser.

```http
POST /v1/recognize HTTP/1.1
Host: api.example.invalid
X-Api-Key: <merchant-server-key>
X-Nonce: <unique-request-nonce>
Content-Type: application/json

{
  "appId": "fieldwork-demo",
  "placement": "home",
  "session": "<opaque-shop-bound-proof>"
}
```

Authenticate the merchant on the server. Bind the proof to a shop, purpose, session and expiry. Reject mismatched credentials and replay. Keep secrets, raw activity, permission receipts and contact details out of the browser response and logs.

**Illustrative response** for a request at Unix time 1893456000000 ms. The decision expires one minute later.

```http
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: private, no-store

{"decision":{"appId":"fieldwork-demo","variant":"trail","expiresAtMs":1893456060000}}
```

| Outcome | Proposed response | Storefront behavior |
|---|---|---|
| Unknown visitor or control group | 200 with an empty object | Leave the original visible |
| Invalid request | 400 | Fix the integration before retrying |
| Authentication failed or wrong shop | 401 or 403 | Reject the decision and check server configuration |
| Busy or unavailable | 429 or 5xx | Keep the page usable and skip retries during rendering |

Never send this request when permission is denied. The server must check permission independently. A browser-side match cannot establish identity, an order link or a fee. Keep any order reconciliation server-side and independent of the card's short display lifetime.

## Troubleshoot the preview

| Symptom | Check |
|---|---|
| Cannot resolve the Familiar import | Run the build from the SDK branch root and use its generated package. |
| Initialization fails | Provide a nonblank key and app ID. A legacy game ID must agree if also supplied. |
| Original always appears | Check permission, exact app ID, variant spelling and expiry units. |
| A personalized card stays visible | Wire withdrawal and expiry to your renderer. The selector does not observe the DOM. |
