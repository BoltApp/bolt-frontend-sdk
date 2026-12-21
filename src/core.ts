import { BoltConfig } from './config'
import type { InitializationOptions } from './types/config'
import {
  createFamiliarNamespace,
  type FamiliarNamespace,
} from './namespaces/familiar/namespace'

export type CoreSDK = {
  initialize: (args: InitializationOptions) => Promise<void>
  readonly debug: { version: string }
  familiar: FamiliarNamespace
}

export function createCore() {
  let config: BoltConfig | undefined
  function getConfig() {
    if (!config) throw new Error('Initialize Bolt SDK first')
    return config
  }

  const sdk: CoreSDK = {
    async initialize(args) {
      config = new BoltConfig(args)
    },
    debug: { version: __SDK_VERSION__ },
    familiar: createFamiliarNamespace(getConfig),
  }
  return { sdk, getConfig }
}
