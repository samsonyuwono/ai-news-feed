import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Stage 0 [write]
// TODO: add a dev server proxy so requests to /api go to the Express server
//   (http://localhost:3001). Look up `server.proxy` in the Vite docs.
//   Why a proxy instead of calling localhost:3001 from the browser? (Hint: CORS, and production URLs.)
export default defineConfig({
  plugins: [react()],
})
