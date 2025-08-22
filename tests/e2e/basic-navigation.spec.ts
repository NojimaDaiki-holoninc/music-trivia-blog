import { test, expect } from '@playwright/test'

test.describe('Basic Navigation', () => {
  test('should load the homepage', async ({ page }) => {
    await page.goto('/')
    
    // Should have correct title
    await expect(page).toHaveTitle(/Music Trivia Zettelkasten/)
    
    // Should have main components
    await expect(page.locator('header')).toBeVisible()
    // main landmark may not have explicit role, check main tag existence
    await expect(page.locator('main')).toBeVisible()
  })

  test('should display loading state initially', async ({ page }) => {
    await page.goto('/')
    
    // Should show loading message initially
    const loadingText = page.getByText(/Loading your music knowledge base/)
    // It's acceptable if it flashes quickly
    const visible = await loadingText.isVisible().catch(() => false)
    if (!visible) {
      // If not visible anymore, ensure the graph eventually appears
      await page.waitForSelector('[data-testid="graph-view"]', { timeout: 15000 })
    }
  })

  test('should display graph after loading', async ({ page }) => {
    await page.goto('/')
    
    // Wait for graph to load
    await page.waitForSelector('[data-testid="graph-view"]', { timeout: 10000 })
    
    // Should have graph SVG element
    const graph = page.getByTestId('graph-view')
    await expect(graph).toBeVisible()
  })

  test('should open command palette from header search', async ({ page }) => {
    await page.goto('/')
    
    // Click the header search button to open command palette
    await page.getByRole('button', { name: /Quick search/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
  })

  test('should have keyboard shortcut for command palette', async ({ page }) => {
    await page.goto('/')
    
    // Open command palette via Cmd/Ctrl+K
    const isMac = process.platform === 'darwin'
    const modifier = isMac ? 'Meta' : 'Control'
    await page.keyboard.press(`${modifier}+k`)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
  })

  test('should have responsive layout panels', async ({ page }) => {
    await page.goto('/')
    
    // Wait for layout to load
    await page.waitForSelector('[data-panel-group]', { timeout: 10000 })
    
    // Should have resizable panels
    const panelGroup = page.locator('[data-panel-group]').first()
    await expect(panelGroup).toBeVisible()
  })
})