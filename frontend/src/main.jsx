import React from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger, SplitText } from 'gsap/all'
import '@fontsource-variable/inter-tight'
import '@fontsource-variable/space-grotesk'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/noto-kufi-arabic/700.css'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/500.css'
import App from './App.jsx'
import './index.css'

gsap.registerPlugin(ScrollTrigger, SplitText)

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
