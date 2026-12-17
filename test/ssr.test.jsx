// @vitest-environment node
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, it, expect, afterEach } from 'vitest'
import withSize from '../src/with-size.js'

const SizeRender = ({ size }) => (
  <div>{`w: ${size.width || 'null'}, h: ${size.height || 'null'}`}</div>
)

describe('server rendering', () => {
  afterEach(() => {
    withSize.enableSSRBehaviour = false
  })

  it('renders the placeholder by default', () => {
    const Sized = withSize()(SizeRender)
    expect(renderToStaticMarkup(<Sized />)).toBe(
      '<div style="width:100%;height:100%"></div>',
    )
  })

  it('renders the wrapped component in SSR mode (enableSSRBehaviour)', () => {
    withSize.enableSSRBehaviour = true
    const Sized = withSize({ monitorHeight: true, monitorWidth: true })(
      SizeRender,
    )
    expect(renderToStaticMarkup(<Sized otherProp="foo" />)).toContain(
      'w: null, h: null',
    )
  })
})
