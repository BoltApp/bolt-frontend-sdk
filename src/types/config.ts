export interface InitArgs {
  gameId: string
  publishableKey: string
  environment?: Environment
}

export type InitializationOptions =
  | (InitArgs & { appId?: string })
  | {
      appId: string
      publishableKey: string
      environment?: Environment
      gameId?: string
    }

export type Environment = 'development' | 'staging' | 'sandbox' | 'production'
