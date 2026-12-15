// Configuración de Ant Design - SOLO espaciado y tipografía
// TODOS LOS COLORES vienen de src/styles/design-tokens.css

import { theme } from 'antd'

// Relleno con texto blanco encima ≥4,5:1; debe coincidir con --accent-primary
const PRIMARY = {
  dark: '#5465DF',
  light: '#4E5FD4',
  executive: '#8E2A24'
}

// Acento usado como texto (pestaña activa, enlaces); debe coincidir con --accent-primary-text
const PRIMARY_TEXT = {
  dark: '#8693F0',
  light: '#4E5FD4',
  executive: '#8E2A24'
}

const PLACEHOLDER = {
  dark: '#868A94',
  light: '#6E727A',
  executive: '#6E6962'
}

const ERROR = {
  dark: '#ff6b6b',
  light: '#c81e1e',
  executive: '#B42318'
}

// mode: 'dark' | 'light' | 'executive' (también acepta el booleano antiguo isDark)
export const createTheme = (mode) => {
  const m = mode === true ? 'dark' : mode === false ? 'light' : (mode || 'dark')
  return {
  algorithm: m === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
  token: {
    // Tipografía
    fontSize: 14,
    fontSizeHeading1: 32,
    fontSizeHeading2: 28,
    fontSizeHeading3: 24,
    fontSizeHeading4: 20,
    fontSizeHeading5: 16,
    fontSizeHeading6: 14,
    fontFamily: `'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,
    fontFamilyCode: `'IBM Plex Mono', ui-monospace, Consolas, monospace`,
    fontWeightStrong: 600,
    colorPrimary: PRIMARY[m] || PRIMARY.dark,
    colorPrimaryText: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
    colorPrimaryTextHover: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
    colorPrimaryTextActive: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
    colorLink: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
    colorTextPlaceholder: PLACEHOLDER[m] || PLACEHOLDER.dark,
    colorError: ERROR[m] || ERROR.dark,
    colorErrorText: ERROR[m] || ERROR.dark,

    // Espacios
    margin: 16,
    marginXS: 8,
    marginSM: 12,
    marginLG: 24,
    marginXL: 32,
    padding: 16,
    paddingXS: 8,
    paddingSM: 12,
    paddingLG: 24,
    paddingXL: 32,

    // Bordes
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 4,
    borderRadiusXS: 2,

    // Alturas de control
    controlHeight: 40,
    controlHeightLG: 48,
    controlHeightSM: 32,
  },

  components: {
    // Solo propiedades de layout, los colores vienen de CSS
    Button: {
      borderRadius: 8,
      controlHeight: 40,
    },
    Input: {
      borderRadius: 8,
      controlHeight: 40,
    },
    Select: {
      borderRadius: 8,
      controlHeight: 40,
    },
    Card: {
      borderRadius: 12,
    },
    Modal: {
      borderRadius: 12,
    },
    Dropdown: {
      borderRadius: 8,
    },
    Table: {
      borderRadius: 8,
    },
    Tabs: {
      borderRadius: 8,
      itemSelectedColor: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
      itemHoverColor: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
      itemActiveColor: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
      inkBarColor: PRIMARY_TEXT[m] || PRIMARY_TEXT.dark,
    },
    Menu: {
      borderRadius: 8,
    },
  },
}
}
