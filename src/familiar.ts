/// <reference types="./vite-env.d.ts" />
import { createCore, type CoreSDK } from './core'

export const BoltSDK: CoreSDK = createCore().sdk
