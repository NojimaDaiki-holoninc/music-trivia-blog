import { vi } from 'vitest'

export const createMockRouter = (overrides = {}) => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  ...overrides,
})

export const createMockSearchParams = (entries: [string, string][] = []) => {
  const params = new Map(entries)
  return {
    get: vi.fn((key: string) => params.get(key) || null),
    getAll: vi.fn((key: string) => params.has(key) ? [params.get(key)!] : []),
    has: vi.fn((key: string) => params.has(key)),
    keys: vi.fn(() => Array.from(params.keys())),
    values: vi.fn(() => Array.from(params.values())),
    entries: vi.fn(() => Array.from(params.entries())),
    forEach: vi.fn((callback: (value: string, key: string) => void) => {
      params.forEach(callback)
    }),
    toString: vi.fn(() => new URLSearchParams(entries).toString()),
  }
}

export const mockLocalStorage = () => {
  const store: Record<string, string> = {}
  
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      Object.keys(store).forEach(key => delete store[key])
    }),
    get store() {
      return { ...store }
    }
  }
}

export const mockResizeObserver = () => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
})

export const mockIntersectionObserver = () => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
})