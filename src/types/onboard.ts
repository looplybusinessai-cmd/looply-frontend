export interface OnboardPayload {
  business_name: string
  owner_name: string
  owner_phone: string
  industry?: string
  business_description?: string
  services?: string
  pricing?: string
  tone?: string
  working_hours?: string
  whatsapp_phone_number_id: string
  whatsapp_display_number?: string
  meta_access_token: string
}

export interface OnboardResponse {
  success: boolean
  business_id?: string
  message?: string
  error?: string
}
