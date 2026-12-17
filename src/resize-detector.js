/**
 * Size change detection on top of the native ResizeObserver.
 *
 * Replaces element-resize-detector, which injected scroll-detection children
 * into the measured element and set `position: relative` on it. The contract
 * the HOC relies on is kept:
 *  - listenTo(element, callback) calls callback(element) once right away
 *    (element-resize-detector's default `callOnAdd`), then on the animation
 *    frame after each size change.
 *  - unlisten(element, callback) stops one callback; the element is no longer
 *    observed once it has no callbacks left.
 *
 * Without ResizeObserver (old browsers, jsdom) only the first measurement
 * happens.
 */

let detector

function nextFrame(fn) {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fn)
  else setTimeout(fn, 0)
}

function createDetector() {
  const listeners = new Map()
  const changed = new Set()
  let observer = null

  function notify() {
    const elements = Array.from(changed)
    changed.clear()
    elements.forEach((element) => {
      const callbacks = listeners.get(element)
      if (callbacks)
        Array.from(callbacks).forEach((callback) => callback(element))
    })
  }

  function getObserver() {
    if (!observer && typeof ResizeObserver !== 'undefined') {
      // Updating React state inside the observer callback can resize the
      // observed element again in the same frame ("ResizeObserver loop
      // completed with undelivered notifications"), notably on legacy
      // ReactDOM.render roots that render synchronously. Hand the change to
      // the next frame instead, like element-resize-detector did.
      observer = new ResizeObserver((entries) => {
        const scheduled = changed.size > 0
        for (let i = 0; i < entries.length; i++) changed.add(entries[i].target)
        if (!scheduled) nextFrame(notify)
      })
    }
    return observer
  }

  return {
    listenTo(element, callback) {
      let callbacks = listeners.get(element)
      if (!callbacks) {
        callbacks = new Set()
        listeners.set(element, callbacks)
        const ro = getObserver()
        // Border box, so padding and border changes are reported too, matching
        // the getBoundingClientRect() size the HOC passes down.
        if (ro) ro.observe(element, { box: 'border-box' })
      }
      callbacks.add(callback)
      callback(element)
    },

    unlisten(element, callback) {
      const callbacks = listeners.get(element)
      if (!callbacks) return
      callbacks.delete(callback)
      if (callbacks.size === 0) {
        listeners.delete(element)
        changed.delete(element)
        if (observer) observer.unobserve(element)
      }
    },
  }
}

// The `strategy` argument ('scroll' | 'object') was an element-resize-detector
// option. ResizeObserver needs neither, so it is accepted and ignored.
export default function resizeDetector() {
  if (!detector) detector = createDetector()
  return detector
}
