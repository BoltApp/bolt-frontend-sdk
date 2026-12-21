import { Environment, InitializationOptions } from './types/config'

/**
 * Configuration class for Bolt SDK settings
 */
export class BoltConfig {
  public readonly appId: string
  public publishableKey: string
  public environment: Environment

  constructor(initArgs: InitializationOptions) {
    const { appId, gameId, publishableKey } = initArgs
    if (typeof publishableKey !== 'string' || !publishableKey.trim()) {
      throw new Error('publishableKey is required to initialize Bolt SDK')
    }
    if (appId != null && gameId != null && appId !== gameId) {
      throw new Error('appId and gameId must match')
    }
    const id = appId ?? gameId
    if (typeof id !== 'string' || !id.trim()) {
      throw new Error('appId is required to initialize Bolt SDK')
    }
    this.appId = id
    this.publishableKey = initArgs.publishableKey
    this.environment = initArgs.environment ?? 'production'
  }

  public getEnvironmentDisplayName(): string {
    switch (this.environment) {
      case 'development':
        return 'Development'
      case 'staging':
        return 'Staging'
      case 'sandbox':
        return 'Sandbox'
      case 'production':
        return 'Production'
      default:
        return 'Unknown'
    }
  }

  public isProduction(): boolean {
    return this.environment === 'production'
  }

  public isDevelopment(): boolean {
    return this.environment === 'development'
  }

  public isStaging(): boolean {
    return this.environment === 'staging'
  }
}

export function getAdUrl(environment: Environment): string {
  switch (environment) {
    case 'development':
    case 'staging':
      return 'https://play.staging-bolt.com'
    case 'sandbox':
      return 'https://play.sandbox-bolt.com'
    case 'production':
    default:
      return 'https://play.boltapp.com'
  }
}
