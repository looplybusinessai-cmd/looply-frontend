import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'

// Parse .env manually
const envPath = path.join(import.meta.dirname, '.env')
let supabaseUrl = ''
let supabaseAnonKey = ''

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8')
  for (const line of envContent.split('\n')) {
    const parts = line.split('=')
    if (parts.length >= 2) {
      const key = parts[0].trim()
      const val = parts.slice(1).join('=').trim()
      if (key === 'VITE_SUPABASE_URL') supabaseUrl = val
      if (key === 'VITE_SUPABASE_ANON_KEY') supabaseAnonKey = val
    }
  }
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testInsert() {
  console.log('Inserting dummy row...')
  const { data, error } = await supabase.from('businesses').insert({}).select()
  if (error) {
    console.log('Error returned:', error)
  } else {
    console.log('Inserted successfully:', data)
  }
}

testInsert()
