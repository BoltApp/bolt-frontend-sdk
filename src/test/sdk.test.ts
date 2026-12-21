import { DeviceUtils } from '../utils/device'
import { GamingUI } from '../namespaces/gaming/ui'
import { createCore } from '../core'
import {
  afterEach,
  beforeEach,
  afterAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { BoltSDK } from '../index'
import { BoltSDK as Familiar } from '../familiar'
import { BoltConfig } from '../config'
import { UrlUtils } from '../utils/url'
import type { InitializationOptions } from '../types/config'

// The full package's gaming coordinator binds to window at import time.
vi.hoisted(() => vi.stubGlobal('window', new EventTarget()))
afterAll(() => vi.unstubAllGlobals())

const args = { appId: 'shop', publishableKey: 'pk_test' }
const now = 1700000000000
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})
const original = { image: 'ridge', title: 'Winter', subtitle: 'Shop all' }
const jacket = { image: 'jacket', title: 'Trail', subtitle: 'Explore' }
const decision = {
  appId: 'shop',
  variant: 'return',
  expiresAtMs: now + 60000,
}
const selection = {
  original,
  variants: { return: jacket },
  permitted: true,
  decision,
}

describe('Bolt SDK', () => {
  it('keeps gaming and contact APIs out of Familiar', () => {
    expect(Object.keys(Familiar).sort()).toEqual([
      'debug',
      'familiar',
      'initialize',
    ])
    expect(BoltSDK.gaming.openCheckout).toBeTypeOf('function')
  })

  it('returns the original when no decision is available', () => {
    expect(
      Familiar.familiar.select({ ...selection, decision: undefined })
    ).toBe(original)
  })

  it.each([Familiar, BoltSDK])(
    'uses the same app and card in either build',
    async sdk => {
      await sdk.initialize(args)
      expect(sdk.familiar.select(selection)).toBe(jacket)
      expect(sdk.familiar.select({ ...selection, permitted: false })).toBe(
        original
      )
      for (const change of [
        { appId: 'other' },
        { expiresAtMs: Date.now() },
        { variant: 'constructor' },
        { variant: 'missing' },
        { variant: ['return'] as unknown as string },
        { expiresAtMs: Infinity },
      ]) {
        expect(
          sdk.familiar.select({
            ...selection,
            decision: { ...decision, ...change },
          })
        ).toBe(original)
      }
    }
  )

  it('requires initialization for scoped decisions', () => {
    expect(() => createCore().sdk.familiar.select(selection)).toThrow(
      'Initialize Bolt SDK first'
    )
  })

  it('preserves the ad target and legacy identifier', async () => {
    vi.spyOn(DeviceUtils, 'getDeviceId').mockReturnValue('test')
    const preload = vi
      .spyOn(GamingUI, 'preloadAdInIframe')
      .mockReturnValue('frame')
    await BoltSDK.initialize({ ...args, environment: 'sandbox' })
    BoltSDK.gaming.preloadAd()
    const url = new URL(preload.mock.calls[0][0])
    expect(url.origin).toBe('https://play.sandbox-bolt.com')
    expect(url.searchParams.get('game_id')).toBe(args.appId)
  })

  it('preserves the gaming protocol for both spellings', async () => {
    for (const id of [
      { appId: 'shop' },
      { gameId: 'shop' },
      { appId: 'shop', gameId: 'shop' },
    ]) {
      const input = {
        ...id,
        publishableKey: 'pk_test',
      } as InitializationOptions
      await BoltSDK.initialize(input)
      const url = UrlUtils.buildCheckoutLink(
        'https://example.test/',
        new BoltConfig(input),
        {
          locale: 'en',
          country: 'CA',
          deviceId: 'demo',
          email: '',
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      )
      expect(new URL(url.toString()).searchParams.get('game_id')).toBe('shop')
    }
  })

  it.each([
    { ...args, gameId: 'other' },
    { ...args, appId: ' ' },
    { ...args, publishableKey: '' },
    { publishableKey: 'pk_test' },
  ])('rejects invalid configuration', async input => {
    await expect(
      Familiar.initialize(input as InitializationOptions)
    ).rejects.toThrow()
  })
})
