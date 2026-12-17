import { afterEach, beforeEach, expect } from 'vitest'
import { cleanup } from '@testing-library/react'
import React from 'react'

// Any console.error or console.warn fails the test, unless the test said
// up front which message it expects with allowConsole(/pattern/).
const logged = []
const allowed = []
const original = { error: console.error, warn: console.warn }

for (const level of ['error', 'warn']) {
  console[level] = (...args) => {
    const text = args
      .map((a) => (a instanceof Error ? a.message : String(a)))
      .join(' ')
    if (allowed.some((re) => re.test(text))) return
    logged.push(`console.${level}: ${text}`)
  }
}

globalThis.allowConsole = (re) => {
  allowed.push(re)
}

globalThis.REACT_MAJOR = Number(React.version.split('.')[0])

beforeEach(() => {
  logged.length = 0
  allowed.length = 0
})

afterEach(() => {
  cleanup()
  if (logged.length) {
    const messages = logged.splice(0).join('\n')
    expect.fail(`Test logged to the console:\n${messages}`)
  }
})

export { original }

// jsdom has no layout and no ResizeObserver. Elements report the size set
// with setSize(el, ...) or else the default from setDefaultSize(...), and
// resize(el, ...) changes the size and notifies the observers of el.
const sizes = new WeakMap()
let defaultSize = { width: 0, height: 0 }
const observers = new Set()

class MockResizeObserver {
  constructor(callback) {
    this.callback = callback
    this.targets = new Set()
    observers.add(this)
  }
  observe(el, options) {
    this.targets.add(el)
    this.options = options
  }
  unobserve(el) {
    this.targets.delete(el)
  }
  disconnect() {
    this.targets.clear()
  }
}

globalThis.ResizeObserver = MockResizeObserver

if (typeof Element !== 'undefined') {
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    const { width, height } = sizes.get(this) || defaultSize
    return {
      width,
      height,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON() {},
    }
  }
}

globalThis.setDefaultSize = (size) => {
  defaultSize = size
}
globalThis.setSize = (el, size) => {
  sizes.set(el, size)
}
// The detector hands observer notifications to the next animation frame.
// Frames are queued here and flushed by resize(), so tests stay synchronous.
const frames = []
globalThis.requestAnimationFrame = (cb) => frames.push(cb)
globalThis.flushFrames = () => {
  while (frames.length) frames.shift()(performance.now())
}

globalThis.resize = (el, size, { flush = true } = {}) => {
  sizes.set(el, size)
  for (const observer of observers) {
    if (observer.targets.has(el)) observer.callback([{ target: el }], observer)
  }
  if (flush) globalThis.flushFrames()
}
globalThis.observedElements = () => {
  const all = []
  for (const observer of observers) all.push(...observer.targets)
  return all
}

beforeEach(() => {
  defaultSize = { width: 0, height: 0 }
  frames.length = 0
})

globalThis.observerOptions = () => [...observers].map((o) => o.options)
