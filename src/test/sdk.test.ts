import { DeviceUtils } from '../utils/device'
import { GamingUI } from '../namespaces/gaming/ui'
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
describe('Bolt SDK', () => {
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
      BoltSDK.initialize(input as InitializationOptions)
    ).rejects.toThrow()
  })
})
