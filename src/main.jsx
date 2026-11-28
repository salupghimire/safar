import React, { Component } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

function showGlobalError(title, details) {
  let panel = document.getElementById('safar-runtime-error');

  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'safar-runtime-error';

    Object.assign(panel.style, {
      position: 'fixed',
      inset: '12px',
      zIndex: '999999',
      overflow: 'auto',
      padding: '24px',
      background: '#160d12',
      color: '#ffd7d7',
      fontFamily: 'monospace',
      fontSize: '14px',
      whiteSpace: 'pre-wrap',
      border: '2px solid #c44',
      borderRadius: '12px'
    });

    document.body.appendChild(panel);
  }

  panel.textContent =
    'SAFAR RUNTIME ERROR\n\n' + title + '\n\n' + details;

  const reload = document.createElement('button');
  reload.textContent = 'Reload SAFAR';
  Object.assign(reload.style, {
    marginTop: '20px',
    padding: '12px 20px',
    cursor: 'pointer',
    borderRadius: '8px'
  });
  reload.onclick = () => window.location.reload();
  panel.appendChild(reload);
}

window.addEventListener('error', (event) => {
  showGlobalError(
    event.message || 'Uncaught browser error',
    event.error?.stack || event.filename || 'No stack available'
  );
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  showGlobalError(
    'Unhandled Promise rejection',
    reason?.stack || String(reason)
  );
});

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('SAFAR React rendering error:', error, info);
  }

  render() {
    if (this.state.error) {
      const error = this.state.error;

      return (
        <main style={{
          minHeight: '100vh',
          padding: '32px',
          background: '#160d12',
          color: '#ffd7d7',
          fontFamily: 'monospace',
          overflow: 'auto'
        }}>
          <h1 style={{fontSize: '26px', marginBottom: '16px'}}>
            SAFAR encountered an error
          </h1>
          <p style={{marginBottom: '16px'}}>
            The application could not render. Error details:
          </p>
          <pre style={{
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            padding: '16px',
            background: '#28151b',
            borderRadius: '8px'
          }}>
            {error.stack || error.message || String(error)}
          </pre>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: '20px',
              padding: '12px 20px',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            Reload SAFAR
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  showGlobalError('Missing root element', 'Could not find #root in index.html');
} else {
  createRoot(rootElement).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}