import { createServerFn } from '@tanstack/react-start'
import type { OnboardPayload, OnboardResponse } from '../types/onboard'

async function fetchWithTimeoutAndRetry(
  url: string,
  options: RequestInit,
  retries = 1
): Promise<Response> {
  const timeoutMs = 8000 // 8 seconds timeout
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    return response
  } catch (err: any) {
    clearTimeout(timeoutId)
    const isTimeout = err.name === 'AbortError'
    const isNetwork = err instanceof TypeError || err.message?.includes('fetch')

    if (retries > 0 && (isTimeout || isNetwork)) {
      console.warn(`[Onboard API] Temporary failure (timeout/network). Retrying... ${retries} attempt(s) remaining. Error:`, err)
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return fetchWithTimeoutAndRetry(url, options, retries - 1)
    }
    throw err
  }
}

export const onboardBusiness = createServerFn({
  method: 'POST',
})
  .validator((data: OnboardPayload) => data)
  .handler(async ({ data }) => {
    // Read secret from environment variable
    const secret = process.env.LOOPLY_SECRET || 'mock_secret_for_development'
    const url = 'https://arcadechamps.app.n8n.cloud/webhook/looply-onboard'

    console.log('[Server Function] Processing onboarding request for business:', data.business_name)

    try {
      const response = await fetchWithTimeoutAndRetry(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-looply-secret': secret,
        },
        body: JSON.stringify(data),
      })

      const responseText = await response.text()
      let responseData: any
      try {
        responseData = JSON.parse(responseText)
      } catch (e) {
        responseData = { error: responseText || 'Unknown response format' }
      }

      if (!response.ok) {
        console.error('[Server Function] API returned error status:', response.status, responseData)
        return {
          success: false,
          error: responseData.error || `Server responded with status ${response.status}`,
        } as OnboardResponse
      }

      return {
        success: true,
        business_id: responseData.business_id || 'simulated-id-' + Math.random().toString(36).substring(2, 11),
        message: responseData.message || 'Business onboarded successfully.',
      } as OnboardResponse

    } catch (error: any) {
      console.error('[Server Function] Request failed:', error)
      const isTimeout = error.name === 'AbortError'
      return {
        success: false,
        error: isTimeout ? 'Timeout' : 'NetworkError',
      } as OnboardResponse
    }
  })
