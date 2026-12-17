# react-sizeme-next

A maintained React 19 fork of [react-sizeme](https://github.com/ctrlplusb/react-sizeme) by Sean Matheson and contributors. Same `withSize` HOC and `SizeMe` component, same options, without `ReactDOM.findDOMNode`, measured with the browser's native `ResizeObserver`.

react-sizeme 3.0.2 calls `findDOMNode`, which React 19 removed, so every sized component throws once it mounts. That report is open upstream as [ctrlplusb/react-sizeme#233](https://github.com/ctrlplusb/react-sizeme/issues/233) (see also [#231](https://github.com/ctrlplusb/react-sizeme/issues/231) and [#199](https://github.com/ctrlplusb/react-sizeme/issues/199)), and the package has had no release since 2021. This fork keeps code that uses it working on React 19.

All credit for the original library goes to Sean Matheson and the upstream contributors.

- Works with React 16.8 through 19 (tested on 18.3 and 19.3, smoke-tested on 16.8, 16.14 and 17).
- No wrapper element and no injected DOM: the element your component renders is measured as it is.
- TypeScript types included, same names as upstream.
- ESM and CommonJS builds. One small runtime dependency (`throttle-debounce`) instead of four.

## Migrating from react-sizeme

### You import it directly

Install the fork under the old name. Your imports stay as they are:

```sh
npm i react-sizeme@npm:react-sizeme-next
```

This writes `"react-sizeme": "npm:react-sizeme-next@^3.1.0"` into `package.json`. With yarn: `yarn add react-sizeme@npm:react-sizeme-next`. With pnpm: `pnpm add react-sizeme@npm:react-sizeme-next`.

### A dependency of yours imports it

npm (`package.json`):

```json
{
  "overrides": {
    "react-sizeme": "npm:react-sizeme-next@^3.1.0"
  }
}
```

If `react-sizeme` is also one of your own direct dependencies, install the alias as shown above and use `"react-sizeme": "$react-sizeme"` as the override value, because npm wants the two to match.

yarn:

```json
{
  "resolutions": {
    "react-sizeme": "npm:react-sizeme-next@^3.1.0"
  }
}
```

pnpm:

```json
{
  "pnpm": {
    "overrides": {
      "react-sizeme": "npm:react-sizeme-next@^3.1.0"
    }
  }
}
```

Then reinstall and check with `npm ls react-sizeme` (or `yarn why`, `pnpm why`).

## What changed compared to upstream

- **No findDOMNode.** The HOC still measures the first DOM element your component renders. It gets there from a ref on its own internal wrapper and then walks React's fiber tree, which is what `findDOMNode` did internally. Nothing is added to the DOM. This relies on React internals that have been stable from React 16 to 19, and the test suite checks the result against the real `findDOMNode` on React 18. On React 19, elements React hoists into `<head>` (`<title>`, `<meta>`, `<link>`, async `<script>`) are skipped, since they are not inside your component.
- **ResizeObserver instead of element-resize-detector.** See [why](#why-resizeobserver) below.
- **No placeholder flash.** The first measurement now happens while the component mounts, before the browser paints, instead of a frame later. The placeholder is still rendered first, so the size your component receives first is still the placeholder's size, as before. With `refreshMode: 'debounce'` the first measurement waits `refreshRate` ms, as before.
- **`resizeDetectorStrategy` is accepted and ignored.** It only chose between element-resize-detector's strategies.
- **Fix:** changing the props of `<SizeMe>` (for example `monitorHeight`) now takes effect right away. Upstream only applied a new config after some unrelated re-render.
- **Fix:** two size-aware components measuring the same element no longer unsubscribe each other on unmount.
- **Fix:** sizes keep updating under `<StrictMode>` in development. React 18 and 19 unmount and remount components there once; upstream replaced its size checker with a no-op on unmount, so after the remount it never updated again.
- Components that render only text are skipped instead of passed to the detector, since text has no box to measure.

### Why ResizeObserver

element-resize-detector 1.2.4 (last release 2021) makes an element observable by injecting hidden scroll-detection elements into it and by setting `position: relative` on it when it is statically positioned. That changes the DOM React manages and can change layout. `ResizeObserver` does the same job natively, without touching the element, and is available in every browser React 19 supports (Chrome 64, Firefox 69, Safari 13.1 and later). Dropping it also removes `element-resize-detector` and its `batch-processor` dependency, plus `invariant` and `shallowequal`, which are replaced by a few lines of code.

Behaviour stays the same where it matters:

- Like element-resize-detector's default `callOnAdd`, the element is measured once when observation starts, even at 0x0 (a plain ResizeObserver would not report a 0x0 element).
- The border box is observed, so padding and border changes are reported, matching the `getBoundingClientRect()` size you receive.
- Changes are handed over on the next animation frame, as element-resize-detector did. Updating state inside the observer callback could otherwise trigger "ResizeObserver loop completed with undelivered notifications", for example on synchronous `ReactDOM.render` roots.
- Every change then goes through the same throttle or debounce as before. Where `ResizeObserver` does not exist (very old browsers, jsdom in tests) you get that first measurement only. Add a polyfill if you need updates there.

## Usage

### HOC

```js
import withSize from "react-sizeme"; // or: import { withSize } from "react-sizeme"

function MyComponent({ size }) {
  return <div>My width is {size.width}px</div>;
}

export default withSize({ monitorHeight: true })(MyComponent);
```

CommonJS: `const sizeMe = require("react-sizeme");` returns `withSize`, with `sizeMe.withSize` and `sizeMe.SizeMe` attached, as upstream.

### onSize callback

Pass `onSize` and the parent receives the size; the wrapped component gets no `size` prop and no placeholder is rendered:

```js
const Sized = withSize()(MyComponent);

<Sized onSize={(size) => console.log(size.width)} />;
```

### Render prop

```js
import { SizeMe } from "react-sizeme";

<SizeMe monitorHeight>
  {({ size }) => <div>{size.width} x {size.height}</div>}
</SizeMe>;
```

`render={({ size }) => ...}` works as well as a function child.

## Options

Pass these to `withSize(options)` or as props of `<SizeMe>`.

| Option | Default | Meaning |
| --- | --- | --- |
| `monitorWidth` | `true` | Report width changes. |
| `monitorHeight` | `false` | Report height changes. |
| `refreshRate` | `16` | Minimum milliseconds between measurements. Lower than 16 throws. |
| `refreshMode` | `"throttle"` | `"throttle"` measures at once, then at most once per `refreshRate`. `"debounce"` waits until changes stop for `refreshRate`. |
| `noPlaceholder` | `false` | Render your component straight away instead of a placeholder first; `size` values are `undefined` until measured. |

Globals:

- `withSize.noPlaceholders = true` disables placeholders everywhere, for example for server rendering.
- `withSize.enableSSRBehaviour` still works but is deprecated upstream in favour of `noPlaceholders`.

### Placeholder

Without `noPlaceholder`, the first render is a placeholder `div` instead of your component, so the first size can be read before your component tree renders. It gets your `className` and `style` props, or `width: 100%; height: 100%` if you pass neither. As soon as it is measured your component renders in its place, and from then on your component's own element is measured.

## Limitations

- Finding the element reads React's fiber tree, which is not public API. It is checked against the real `findDOMNode` on React 18 in the test suite and works on 16.8 to 19.3, but a future React major could change it.
- Like before, only the first DOM element your component renders is measured, and a component that switches its root element through its own state (without the HOC re-rendering) keeps the old one until the HOC updates.
- Browsers without `ResizeObserver` get the first measurement only. The `box` option needs Chrome 84, Firefox 92 or Safari 15.4; older browsers fall back to the content box.

## Development

```sh
npm ci
npm run verify   # build, tests, type tests, tests of the built files, publint and attw
```

Run the tests against React 18 with `npm i --no-save react@18.3.1 react-dom@18.3.1 && npm test`.

## License

MIT. Original work copyright Sean Matheson, fork changes copyright Spidergy07. See [LICENSE](LICENSE).
