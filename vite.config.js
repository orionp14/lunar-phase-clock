import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// A relative base lets the built site run at any address, subfolders included.
export default defineConfig({ base: './', plugins: [react()] })