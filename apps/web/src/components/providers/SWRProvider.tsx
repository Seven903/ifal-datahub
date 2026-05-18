'use client'

import { SWRConfig } from 'swr'

export function SWRProvider({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig
      value={{
        revalidateOnFocus: false,
        shouldRetryOnError: true,
        errorRetryCount: 3,
        errorRetryInterval: 5_000,
        // Global error handler
        onError: (error: Error) => {
          if (process.env.NODE_ENV === 'development') {
            console.warn('[SWR Error]', error.message)
          }
        },
      }}
    >
      {children}
    </SWRConfig>
  )
}
