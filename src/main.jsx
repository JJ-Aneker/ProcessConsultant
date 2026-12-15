import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider, App as AntdApp } from 'antd'
import App from './App.jsx'
import { ThemeProvider, ThemeContext } from './context/ThemeContext'
import './App.css'
import './styles/common.css'

function RootApp() {
  const themeContext = React.useContext(ThemeContext)

  return (
    <ConfigProvider theme={themeContext.theme}>
      <AntdApp>
        <App />
      </AntdApp>
    </ConfigProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <RootApp />
    </ThemeProvider>
  </React.StrictMode>,
)
