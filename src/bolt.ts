import { createCore, type CoreSDK } from './core'
import { EventEmitter } from './utils/event-emitter'
import { BoltAction } from './types/actions'
import {
  createGamingNamespace,
  type GamingNamespace,
} from './namespaces/gaming/namespace'
import {
  createUserNamespace,
  type UserNamespace,
} from './namespaces/user/namespace'

/**
 * Main implementation of the Bolt Frontend SDK
 */
export type BoltSDKType = CoreSDK & {
  on: <T extends BoltAction['type']>(
    eventName: T,
    listener: (data: Extract<BoltAction, { type: T }>['payload']) => void
  ) => () => void
  user: UserNamespace
  gaming: GamingNamespace
}

export function createBoltSDK(): BoltSDKType {
  const eventEmitter = new EventEmitter<BoltAction>()
  const { sdk, getConfig } = createCore()

  return {
    ...sdk,
    on(eventName: BoltAction['type'], listener: (data: any) => void) {
      return eventEmitter.on(eventName, listener)
    },

    user: createUserNamespace(),
    gaming: createGamingNamespace(eventEmitter, getConfig),
  }
}
