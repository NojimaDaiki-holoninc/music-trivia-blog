import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { ThemeProvider } from '@/components/ThemeProvider'

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  withTheme?: boolean
}

const AllTheProviders: React.FC<{ children: React.ReactNode; withTheme?: boolean }> = ({ 
  children, 
  withTheme = true 
}) => {
  if (withTheme) {
    return (
      <ThemeProvider
        defaultTheme="system"
      >
        {children}
      </ThemeProvider>
    )
  }
  
  return <>{children}</>
}

const customRender = (
  ui: ReactElement,
  { withTheme = true, ...options }: CustomRenderOptions = {}
) => render(ui, { wrapper: (props) => <AllTheProviders {...props} withTheme={withTheme} />, ...options })

export * from '@testing-library/react'
export { customRender as render }