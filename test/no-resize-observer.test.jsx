import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'

describe('without ResizeObserver', () => {
  it('still reports the initial size', async () => {
    const saved = globalThis.ResizeObserver
    delete globalThis.ResizeObserver
    vi.resetModules()
    try {
      const { default: withSize } = await import('../src/with-size.js')
      setDefaultSize({ width: 42, height: 7 })
      const Sized = withSize({ monitorHeight: true })(({ size }) => (
        <p>{`${size.width}x${size.height}`}</p>
      ))
      const { container, unmount } = render(<Sized />)
      expect(container.textContent).toBe('42x7')
      unmount()
    } finally {
      globalThis.ResizeObserver = saved
    }
  })
})
