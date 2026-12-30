import React from 'react'
import ReactDOM from 'react-dom/client'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { Provider } from 'react-redux'
import { AuthProvider } from 'react-oauth2-code-pkce'

import { store } from './store/store'
import { authConfig } from './authConfig'
import theme from './theme'
import './index.css'
import App from './App'

const root = ReactDOM.createRoot(document.getElementById('root'))
root.render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <AuthProvider
      authConfig={authConfig}
      loadingComponent={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'Inter, system-ui, sans-serif',
            color: '#64748b',
            backgroundColor: '#f4f6fa',
          }}
        >
          Loading PulseTrack...
        </div>
      }
    >
      <Provider store={store}>
        <App />
      </Provider>
    </AuthProvider>
  </ThemeProvider>,
)
