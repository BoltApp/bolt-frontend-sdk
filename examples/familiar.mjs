// Run after npm run build. These fixtures never contact a service.
import assert from 'node:assert/strict'
import { BoltSDK } from '@boltpay/bolt-js/familiar'

const appId = 'fieldwork-demo'
await BoltSDK.initialize({
  appId,
  publishableKey: 'pk_example',
  environment: 'development',
})

const original = { image: 'ridge', title: 'Outerwear', subtitle: 'Shop all' }
const trail = { image: 'jacket', title: 'Trail jacket', subtitle: 'See sizes' }
const decision = { appId, variant: 'trail', expiresAtMs: Date.now() + 60000 }

function select(permitted, result) {
  return BoltSDK.familiar.select({
    original,
    variants: { trail },
    permitted,
    decision: result,
  })
}

for (const [scenario, permitted, result, expected] of [
  ['No decision', true, undefined, original],
  ['Return visit', true, decision, trail],
  ['Expired', true, { ...decision, expiresAtMs: 0 }, original],
  ['Permission withdrawn', false, decision, original],
]) {
  const card = select(permitted, result)
  assert.deepEqual(card, expected)
  console.log(scenario, '→', card.title)
}
