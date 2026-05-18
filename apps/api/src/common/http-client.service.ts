import { Injectable, Logger } from '@nestjs/common'
import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios'

interface HttpClientOptions {
  baseURL: string
  timeoutMs?: number
  headers?: Record<string, string>
}

@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name)

  createClient(options: HttpClientOptions): AxiosInstance {
    const client = axios.create({
      baseURL: options.baseURL,
      timeout: options.timeoutMs ?? 10_000,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'ifal-datahub/1.0',
        ...options.headers,
      },
    })

    // Response interceptor — log slow requests
    client.interceptors.response.use(
      (response) => {
        const duration = Date.now() - ((response.config as AxiosRequestConfig & { _startTime?: number })._startTime ?? Date.now())
        if (duration > 3_000) {
          this.logger.warn(`Slow response from ${response.config.baseURL}: ${duration}ms`)
        }
        return response
      },
      (error: unknown) => {
        const err = error as { config?: { baseURL?: string; url?: string }; message?: string }
        this.logger.error(
          `HTTP error [${err.config?.baseURL ?? ''}${err.config?.url ?? ''}]: ${err.message ?? 'unknown'}`,
        )
        return Promise.reject(error)
      },
    )

    // Request interceptor — stamp start time
    client.interceptors.request.use((config) => {
      ;(config as AxiosRequestConfig & { _startTime: number })._startTime = Date.now()
      return config
    })

    return client
  }

  /**
   * GET with automatic retry (up to maxRetries times on network error / 5xx).
   */
  async getWithRetry<T>(
    client: AxiosInstance,
    url: string,
    params?: Record<string, unknown>,
    maxRetries = 2,
  ): Promise<T> {
    let lastError: unknown
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const { data } = await client.get<T>(url, { params })
        return data
      } catch (err) {
        lastError = err
        const isRetryable =
          axios.isAxiosError(err) &&
          (err.code === 'ECONNABORTED' || (err.response?.status ?? 0) >= 500)
        if (!isRetryable || attempt === maxRetries) break
        const delay = 500 * 2 ** attempt
        this.logger.warn(`Retrying ${url} (attempt ${attempt + 1}/${maxRetries}) in ${delay}ms`)
        await new Promise((r) => setTimeout(r, delay))
      }
    }
    throw lastError
  }
}
