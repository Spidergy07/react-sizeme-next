/**
 * Size change detection on top of the native ResizeObserver.
 *
 * Replaces element-resize-detector, which injected scroll-detection children
 * into the measured element and set `position: relative` on it. The contract
 * the HOC relies on is kept:
 *  - listenTo(element, callback) calls callback(element) once right away
 *    (element-resize-detector's default `callOnAdd`), then on every size change.
 *  - unlisten(element, callback) stops one callback; the element is no longer
 *    observed once it has no callbacks left.
 *
 * Without ResizeObserver (old browsers, jsdom) only the first measurement
 * happens.
 */

let detector

function createDetector() {
  const listeners = new Map()
  let observer = null

  function getObserver() {
    if (!observer && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        for (let i = 0; i < entries.length; i++) {
          const element = entries[i].target
          const callbacks = listeners.get(element)
          if (callbacks)
            Array.from(callbacks).forEach((callback) => callback(element))
        }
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
        if (ro) ro.observe(element)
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
