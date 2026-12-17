import * as React from 'react'
import sizeMe, { SizeMe, withSize, SizeMeProps } from 'react-sizeme-next'

function Box({ size }: SizeMeProps & { label: string }) {
  return <div>{size.width}</div>
}

const A = sizeMe({
  monitorHeight: true,
  refreshMode: 'debounce',
  refreshRate: 32,
  noPlaceholder: true,
})(Box)
const a = <A label="a" onSize={(s) => s.height} />
// @ts-expect-error label is required
const b = <A />
// @ts-expect-error bad refresh mode
withSize({ refreshMode: 'sometimes' })
sizeMe.noPlaceholders = true
const same: typeof withSize = sizeMe.withSize
const C = sizeMe.SizeMe
const c = <C monitorWidth>{({ size }) => <span>{size.width}</span>}</C>
const d = <SizeMe resizeDetectorStrategy="object">{() => <i />}</SizeMe>

export { a, b, same, c, d }
