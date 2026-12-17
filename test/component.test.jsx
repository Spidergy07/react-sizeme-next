// Port of upstream src/__tests__/component.test.js. Upstream mocked withSize
// and used enzyme's shallow renderer; these tests render for real instead.
import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, act, screen } from '@testing-library/react'
import SizeMe from '../src/component.js'
import sizeMe, { SizeMe as NamedSizeMe, withSize } from '../src/index.js'

const settle = () => act(() => new Promise((r) => setTimeout(r, 40)))

describe(`<SizeMe /> on React ${React.version}`, () => {
  it('is exported the same ways as upstream', () => {
    expect(sizeMe.SizeMe).toBe(SizeMe)
    expect(NamedSizeMe).toBe(SizeMe)
    expect(sizeMe.withSize).toBe(sizeMe)
    expect(withSize).toBe(sizeMe)
  })

  it('provides the size to the render function, via children or render', async () => {
    setDefaultSize({ width: 100, height: 50 })
    const viaChildren = vi.fn(({ size }) => (
      <div data-testid="a">{size.width}</div>
    ))
    const viaRender = vi.fn(({ size }) => (
      <div data-testid="b">{size.height}</div>
    ))
    render(
      <>
        <SizeMe monitorHeight>{viaChildren}</SizeMe>
        <SizeMe monitorHeight render={viaRender} />
      </>,
    )
    expect(viaChildren).toHaveBeenLastCalledWith({
      size: { width: 100, height: 50 },
    })
    expect(screen.getByTestId('b').textContent).toBe('50')

    await settle()
    act(() => resize(screen.getByTestId('a'), { width: 300, height: 50 }))
    expect(screen.getByTestId('a').textContent).toBe('300')
  })

  it('starts with an undefined size, then renders the children once measured', () => {
    vi.useFakeTimers()
    try {
      setDefaultSize({ width: 9, height: 9 })
      const calls = []
      const { container } = render(
        <SizeMe refreshMode="debounce" refreshRate={100}>
          {({ size }) => {
            calls.push(size)
            return <div data-testid="c" />
          }}
        </SizeMe>,
      )
      expect(calls[0]).toEqual({ width: undefined, height: undefined })
      // Upstream behaviour: a placeholder until the first measurement.
      expect(container.innerHTML).toBe(
        '<div style="width: 100%; height: 100%;"></div>',
      )
      act(() => vi.advanceTimersByTime(100))
      expect(screen.getByTestId('c')).toBeTruthy()
      expect(calls[calls.length - 1]).toEqual({ width: 9, height: null })
    } finally {
      vi.useRealTimers()
    }
  })

  it('applies a new configuration when the props change', async () => {
    setDefaultSize({ width: 10, height: 20 })
    const seen = vi.fn(({ size }) => <div data-testid="d" />)
    const { rerender } = render(<SizeMe monitorHeight>{seen}</SizeMe>)
    expect(seen).toHaveBeenLastCalledWith({ size: { width: 10, height: 20 } })

    rerender(<SizeMe monitorHeight={false}>{seen}</SizeMe>)
    expect(seen).toHaveBeenLastCalledWith({ size: { width: 10, height: null } })
    await settle()
    act(() => resize(screen.getByTestId('d'), { width: 11, height: 21 }))
    expect(seen).toHaveBeenLastCalledWith({ size: { width: 11, height: null } })
  })

  it('keeps the same component when only the render function changes', () => {
    const { rerender } = render(
      <SizeMe>{() => <div data-testid="e">one</div>}</SizeMe>,
    )
    const before = screen.getByTestId('e')
    rerender(<SizeMe>{() => <div data-testid="e">two</div>}</SizeMe>)
    expect(screen.getByTestId('e')).toBe(before)
    expect(before.textContent).toBe('two')
  })
})
