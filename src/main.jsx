import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('SAFAR React rendering error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100vh',
          background: '#0a1124',
          color: '#f6ecd8',
          padding: '32px',
          fontFamily: 'monospace',
          overflowWrap: 'anywhere'
        }}>
          <h1>SAFAR rendering error</h1>
          <pre style={{ whiteSpace: 'pre-wrap' }}>
            {this.state.error.stack || this.state.error.message}
          </pre>
        </div>
      )
    }

    return this.props.children
  }
}

const root = document.getElementById('root')

if (root) {
  createRoot(root).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  )
} else {
  document.body.innerHTML = 'SAFAR error: root element not found.'
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(console.error)
  })
}
