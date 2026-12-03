import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const server = { port: 5181, strictPort: true, proxy: { '/api': 'http://localhost:4100' } }

// In development the API runs on port 4100; in production VITE_API_URL points at it.
export default defineConfig({ plugins: [react()], server, preview: server })
