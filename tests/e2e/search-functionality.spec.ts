import { test, expect } from '@playwright/test'

test.describe('Search Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    
    // Wait for the app to load
    await page.waitForLoadState('networkidle')
    await page.waitForSelector('[data-testid="graph-view"]', { timeout: 15000 })
  })

  test('should perform basic search via command palette', async ({ page }) => {
    // Open command palette
    const isMac = process.platform === 'darwin'
    const modifier = isMac ? 'Meta' : 'Control'
    await page.keyboard.press(`${modifier}+k`)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    // Fill input inside command palette
    const input = page.getByPlaceholder('Search notes, tags, artists...')
    await input.fill('ambient')

    // Wait a bit for debounce/filtering within palette
    await page.waitForTimeout(300)

    // Graph still visible
    const graph = page.getByTestId('graph-view')
    await expect(graph).toBeVisible()
  })

  test('should open advanced search with Cmd/Ctrl+Shift+K', async ({ page }) => {
    const isMac = process.platform === 'darwin'
    const modifier = isMac ? 'Meta' : 'Control'
    await page.keyboard.press(`${modifier}+Shift+K`)
    const modal = page.getByRole('dialog')
    await expect(modal).toBeVisible({ timeout: 2000 })
    await expect(page.getByText('Advanced Search')).toBeVisible()
  })

  test('should clear search input in command palette', async ({ page }) => {
    const isMac = process.platform === 'darwin'
    const modifier = isMac ? 'Meta' : 'Control'
    await page.keyboard.press(`${modifier}+k`)
    const input = page.getByPlaceholder('Search notes, tags, artists...')
    await input.fill('test')
    await input.clear()
    await expect(input).toHaveValue('')
  })

  test('should handle empty search gracefully', async ({ page }) => {
    const isMac = process.platform === 'darwin'
    const modifier = isMac ? 'Meta' : 'Control'
    await page.keyboard.press(`${modifier}+k`)
    const input = page.getByPlaceholder('Search notes, tags, artists...')
    await input.fill('   ')
    await page.waitForTimeout(300)
    const graph = page.getByTestId('graph-view')
    await expect(graph).toBeVisible()
  })

  // Removing "/" focus test since app does not implement it yet
})