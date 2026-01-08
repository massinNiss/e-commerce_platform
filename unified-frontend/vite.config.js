import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  },
  define: {
    'import.meta.env.VITE_AUTH_API_URL': JSON.stringify(process.env.VITE_AUTH_API_URL || 'http://localhost/api/auth'),
    'import.meta.env.VITE_ORDER_API_URL': JSON.stringify(process.env.VITE_ORDER_API_URL || 'http://localhost/api/orders'),
    'import.meta.env.VITE_PAYMENT_API_URL': JSON.stringify(process.env.VITE_PAYMENT_API_URL || 'http://localhost/api/payments'),
    'import.meta.env.VITE_PRODUCT_API_URL': JSON.stringify(process.env.VITE_PRODUCT_API_URL || 'http://localhost/api/products')
  }
})
