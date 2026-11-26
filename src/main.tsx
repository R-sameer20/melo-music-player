import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LibraryProvider } from './context/LibraryContext'
import { registerServiceWorker } from './services/pwa'

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    console.error('MELO encountered an unrecoverable UI error:', error)
  }

  render() {
    if (this.state.hasError) {
      return <main role="alert" style={{ maxWidth: 520, margin: '15vh auto', padding: 24, color: '#f3f5f2', fontFamily: 'system-ui' }}>
        <h1>MELO needs a refresh</h1>
        <p>Your saved library is still stored on this device. Reload the app to continue.</p>
        <button onClick={() => window.location.reload()}>Reload MELO</button>
      </main>
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary><LibraryProvider><App /></LibraryProvider></AppErrorBoundary>
  </StrictMode>,
)

registerServiceWorker()
