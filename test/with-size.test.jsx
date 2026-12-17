// Port of upstream src/__tests__/with-size.test.js (enzyme + a mocked
// element-resize-detector) to @testing-library/react with a mocked
// ResizeObserver, plus tests for the React 19 port.
import React from 'react'
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, act, screen } from '@testing-library/react'
import withSize from '../src/with-size.js'

const placeholderHtml = '<div style="width: 100%; height: 100%;"></div>'

function SizeRender({ size }) {
  if (size == null) {
    return <div>No given size</div>
  }
  const { width, height } = size
  return (
    <div data-testid="sized">
      w: {width || 'null'}, h: {height || 'null'}
    </div>
  )
}

const expected = ({ width, height }) =>
  `w: ${width || 'null'}, h: ${height || 'null'}`

// Mounting measures right away, and swapping the placeholder for the real
// element measures again, so the first throttle window is already used.
// Wait it out before simulating a resize.
const settle = () => act(() => new Promise((r) => setTimeout(r, 40)))

describe(`withSize on React ${React.version}`, () => {
  describe('When providing a configuration object', () => {
    it('throws when the refresh rate is below 16', () => {
      expect(() => withSize({ refreshRate: 15 })).toThrow(
        /don't put your refreshRate lower than 16/,
      )
    })

    it('throws for an invalid refreshMode', () => {
      expect(() => withSize({ refreshMode: 'foo' })).toThrow(
        /refreshMode should have a value of/,
      )
    })

    it('throws when both monitor values are false', () => {
      expect(() =>
        withSize({ monitorHeight: false, monitorWidth: false }),
      ).toThrow(/You have to monitor at least one of the width or height/)
    })

    it('accepts the old resizeDetectorStrategy option and ignores it', () => {
      expect(() => withSize({ resizeDetectorStrategy: 'object' })).not.toThrow()
    })
  })

  describe('initial size', () => {
    it('measures the element as soon as it mounts', () => {
      setDefaultSize({ width: 120, height: 40 })
      const Sized = withSize({ monitorHeight: true })(SizeRender)
      const { container } = render(<Sized />)
      expect(container.textContent).toBe(expected({ width: 120, height: 40 }))
    })

    it('reports a zero size instead of keeping the placeholder, like element-resize-detector did', () => {
      setDefaultSize({ width: 0, height: 0 })
      const Sized = withSize()(SizeRender)
      const { container } = render(<Sized />)
      expect(container.textContent).toBe(expected({ width: 0 }))
    })

    it('measures the first element of a fragment', async () => {
      setDefaultSize({ width: 1, height: 1 })
      const Frag = withSize()(({ size }) => (
        <>
          <p data-testid="first">{String(size.width)}</p>
          <p>second</p>
        </>
      ))
      render(<Frag />)
      await settle()
      const first = screen.getByTestId('first')
      expect(observedElements()).toContain(first)
      act(() => resize(first, { width: 300, height: 1 }))
      expect(first.textContent).toBe('300')
    })

    it.skipIf(REACT_MAJOR < 19)(
      'skips elements React 19 hoists into <head>',
      async () => {
        setDefaultSize({ width: 5, height: 5 })
        const Page = withSize({ noPlaceholder: true })(({ size }) => (
          <>
            <title>Page</title>
            <meta name="description" content="x" />
            <div data-testid="body">{String(size.width)}</div>
          </>
        ))
        render(<Page />)
        await settle()
        const body = screen.getByTestId('body')
        expect(observedElements()).toEqual([body])
        act(() => resize(body, { width: 90, height: 5 }))
        expect(body.textContent).toBe('90')
      },
    )

    it('does not crash when the component renders only text or null', () => {
      const Text = withSize({ noPlaceholder: true })(() => 'plain text')
      const Nothing = withSize({ noPlaceholder: true })(() => null)
      const { container } = render(
        <>
          <Text />
          <Nothing />
        </>,
      )
      expect(container.textContent).toBe('plain text')
    })
  })

  describe('resize updates', () => {
    it('passes new sizes down when the element is resized', async () => {
      const Sized = withSize({ monitorWidth: true, monitorHeight: true })(
        SizeRender,
      )
      render(<Sized />)
      await settle()
      const el = screen.getByTestId('sized')
      act(() => resize(el, { width: 200, height: 80 }))
      expect(el.textContent).toBe(expected({ width: 200, height: 80 }))
      await settle()
      act(() => resize(el, { width: 250, height: 90 }))
      expect(el.textContent).toBe(expected({ width: 250, height: 90 }))
    })

    it('only re-renders when a monitored dimension changes', () => {
      let renders = 0
      const Counted = withSize({ monitorWidth: true })(({ size }) => {
        renders++
        return <div data-testid="c">{size.width}</div>
      })
      setDefaultSize({ width: 50, height: 10 })
      render(<Counted />)
      const el = screen.getByTestId('c')
      const before = renders
      act(() => resize(el, { width: 50, height: 999 }))
      expect(renders).toBe(before)
    })

    it('does not inject nodes or styles into the measured element', async () => {
      const Sized = withSize()(SizeRender)
      const { container } = render(<Sized />)
      await settle()
      const el = screen.getByTestId('sized')
      act(() => resize(el, { width: 10, height: 10 }))
      expect(el.getAttribute('style')).toBeNull()
      expect(el.children.length).toBe(0)
      expect(container.innerHTML).toBe(
        '<div data-testid="sized">w: 10, h: null</div>',
      )
    })
  })

  describe('refresh modes', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('debounce: the size only appears after the refresh rate has expired', () => {
      setDefaultSize({ width: 100, height: 50 })
      const Sized = withSize({
        refreshMode: 'debounce',
        refreshRate: 50,
        monitorHeight: true,
      })(SizeRender)
      const { container } = render(<Sized />)
      act(() => vi.advanceTimersByTime(25))
      expect(container.innerHTML).toBe(placeholderHtml)
      act(() => vi.advanceTimersByTime(35))
      expect(container.textContent).toBe(expected({ width: 100, height: 50 }))
    })

    it('debounce: a burst of resizes produces one update with the last size', () => {
      setDefaultSize({ width: 10, height: 10 })
      let renders = 0
      const Sized = withSize({ refreshMode: 'debounce', refreshRate: 40 })(({
        size,
      }) => {
        renders++
        return <div data-testid="d">{size.width}</div>
      })
      render(<Sized />)
      act(() => vi.advanceTimersByTime(50))
      const el = screen.getByTestId('d')
      const before = renders
      for (let w = 11; w <= 20; w++) {
        act(() => resize(el, { width: w, height: 10 }))
        act(() => vi.advanceTimersByTime(10))
      }
      expect(renders).toBe(before)
      act(() => vi.advanceTimersByTime(40))
      expect(el.textContent).toBe('20')
      expect(renders).toBe(before + 1)
    })

    it('throttle: updates at once, then at most once per refresh window with the last size', () => {
      setDefaultSize({ width: 10, height: 10 })
      const seen = []
      const Sized = withSize({ refreshMode: 'throttle', refreshRate: 100 })(({
        size,
      }) => {
        seen.push(size.width)
        return <div data-testid="t">{size.width}</div>
      })
      render(<Sized />)
      act(() => vi.advanceTimersByTime(300))
      const el = screen.getByTestId('t')
      seen.length = 0

      act(() => resize(el, { width: 20, height: 10 }))
      expect(el.textContent).toBe('20')
      act(() => resize(el, { width: 30, height: 10 }))
      act(() => resize(el, { width: 40, height: 10 }))
      expect(el.textContent).toBe('20')
      act(() => vi.advanceTimersByTime(100))
      expect(el.textContent).toBe('40')
      expect(seen).toEqual([20, 40])
    })
  })

  describe('placeholder', () => {
    beforeEach(() => {
      // Keep the first measurement pending so the placeholder stays visible.
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })
    const pending = { refreshMode: 'debounce', refreshRate: 100 }

    it('renders the default placeholder when no className or style is given', () => {
      const Sized = withSize(pending)(SizeRender)
      const { container } = render(<Sized />)
      expect(container.innerHTML).toBe(placeholderHtml)
    })

    it('passes className to the placeholder', () => {
      const Sized = withSize(pending)(SizeRender)
      const { container } = render(<Sized className="foo" />)
      expect(container.innerHTML).toBe('<div class="foo"></div>')
    })

    it('passes style to the placeholder', () => {
      const Sized = withSize(pending)(SizeRender)
      const { container } = render(<Sized style={{ height: '20px' }} />)
      expect(container.innerHTML).toBe('<div style="height: 20px;"></div>')
    })

    it('passes className and style to the placeholder', () => {
      const Sized = withSize(pending)(SizeRender)
      const { container } = render(
        <Sized style={{ height: '20px' }} className="foo" />,
      )
      expect(container.innerHTML).toBe(
        '<div class="foo" style="height: 20px;"></div>',
      )
    })

    it('observes the placeholder, then moves to the real element once sized', () => {
      setDefaultSize({ width: 64, height: 32 })
      const Sized = withSize({ ...pending, monitorHeight: true })(SizeRender)
      const { container, unmount } = render(<Sized />)
      const placeholder = container.firstChild
      expect(observedElements()).toEqual([placeholder])

      act(() => vi.advanceTimersByTime(100))
      const real = screen.getByTestId('sized')
      expect(real.textContent).toBe(expected({ width: 64, height: 32 }))
      expect(observedElements()).toEqual([real])

      unmount()
      expect(observedElements()).toEqual([])
    })

    it('skips the placeholder with noPlaceholder in the config', () => {
      const Sized = withSize({ ...pending, noPlaceholder: true })(SizeRender)
      const { container } = render(<Sized />)
      expect(container.textContent).toBe(expected({}))
    })

    it('skips the placeholder with the global noPlaceholders flag', () => {
      withSize.noPlaceholders = true
      try {
        const Sized = withSize(pending)(SizeRender)
        const { container } = render(<Sized />)
        expect(container.textContent).toBe(expected({}))
      } finally {
        withSize.noPlaceholders = false
      }
    })
  })

  describe('monitored dimensions', () => {
    const cases = [
      [{ monitorWidth: true, monitorHeight: false }, { width: 100 }],
      [{ monitorWidth: false, monitorHeight: true }, { height: 150 }],
      [
        { monitorWidth: true, monitorHeight: true },
        { width: 100, height: 150 },
      ],
    ]
    for (const [config, result] of cases) {
      it(`reports ${Object.keys(result).join(' and ')} for ${JSON.stringify(config)}`, () => {
        setDefaultSize({ width: 100, height: 150 })
        const Sized = withSize(config)(SizeRender)
        const { container } = render(<Sized />)
        expect(container.textContent).toBe(expected(result))
      })
    }
  })

  it('passes the size to onSize and no size prop to the component', () => {
    setDefaultSize({ width: 100, height: 50 })
    const Sized = withSize({ monitorHeight: true })(SizeRender)
    const onSize = vi.fn()
    render(<Sized onSize={onSize} />)
    expect(onSize).toHaveBeenLastCalledWith({ width: 100, height: 50 })
    expect(screen.getByText('No given size')).toBeTruthy()
  })

  it('passes new non-size props into the component', () => {
    setDefaultSize({ width: 100, height: 100 })
    const Sized = withSize({ monitorHeight: true, monitorWidth: true })(
      ({ otherProp }) => <div>{otherProp}</div>,
    )
    const { container, rerender } = render(<Sized otherProp="foo" />)
    expect(container.textContent).toBe('foo')
    rerender(<Sized otherProp="bar" />)
    expect(container.textContent).toBe('bar')
  })

  it('keeps nested sizeMe components on the same element independent', async () => {
    setDefaultSize({ width: 5, height: 5 })
    const inner = vi.fn()
    const outer = vi.fn()
    const Inner = withSize({ noPlaceholder: true })(({ size, label }) => {
      inner(size.width)
      return <div data-testid="shared">{label}</div>
    })
    const Outer = withSize({ noPlaceholder: true })(({ size, show }) => {
      outer(size.width)
      return show ? <Inner label="x" /> : <div data-testid="shared">gone</div>
    })
    const { rerender } = render(<Outer show />)
    await settle()
    const el = screen.getByTestId('shared')
    act(() => resize(el, { width: 77, height: 5 }))
    expect(inner).toHaveBeenLastCalledWith(77)
    expect(outer).toHaveBeenLastCalledWith(77)

    // Unmounting the inner one must not stop the outer one's updates.
    rerender(<Outer show={false} />)
    await settle()
    act(() => resize(screen.getByTestId('shared'), { width: 88, height: 5 }))
    expect(outer).toHaveBeenLastCalledWith(88)
  })

  it('keeps measuring under StrictMode, which unmounts and remounts in development', async () => {
    setDefaultSize({ width: 30, height: 30 })
    const Sized = withSize({ monitorHeight: true })(SizeRender)
    render(
      <React.StrictMode>
        <Sized />
      </React.StrictMode>,
    )
    const el = screen.getByTestId('sized')
    expect(observedElements()).toEqual([el])
    expect(el.textContent).toBe(expected({ width: 30, height: 30 }))
    await settle()
    act(() => resize(el, { width: 60, height: 45 }))
    expect(el.textContent).toBe(expected({ width: 60, height: 45 }))
  })

  it('ignores a pending measurement after unmount', () => {
    vi.useFakeTimers()
    try {
      setDefaultSize({ width: 10, height: 10 })
      const Sized = withSize({ refreshMode: 'debounce', refreshRate: 50 })(
        SizeRender,
      )
      const { unmount } = render(<Sized />)
      unmount()
      // Would log "Can't perform a React state update on an unmounted component"
      // on React 17 if the timer still fired; here it must be a no-op.
      act(() => vi.advanceTimersByTime(100))
    } finally {
      vi.useRealTimers()
    }
  })

  it('reports observer changes on the next animation frame, and observes the border box', async () => {
    const Sized = withSize()(SizeRender)
    render(<Sized />)
    await settle()
    const el = screen.getByTestId('sized')
    expect(observerOptions()).toContainEqual({ box: 'border-box' })
    act(() => resize(el, { width: 70, height: 1 }, { flush: false }))
    expect(el.textContent).toBe(expected({ width: 0 }))
    act(() => flushFrames())
    expect(el.textContent).toBe(expected({ width: 70 }))
  })

  it('exposes WrappedComponent and a displayName', () => {
    const Sized = withSize()(SizeRender)
    expect(Sized.WrappedComponent).toBe(SizeRender)
    expect(Sized.displayName).toBe('SizeMe(SizeRender)')
  })
})
