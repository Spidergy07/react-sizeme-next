# Changelog

## 3.1.1

No code changes. Published from GitHub Actions with npm provenance.

## 3.1.0 (react-sizeme-next)

First release of the maintained fork, based on react-sizeme 3.0.2.

- React 19 support: `findDOMNode` is no longer used. The measured element is found from a ref on the internal wrapper, without adding DOM.
- Sizes come from the native `ResizeObserver` (border box, notifications on the next animation frame). `element-resize-detector`, `invariant` and `shallowequal` were removed; `throttle-debounce` was updated to 5.x.
- Elements React 19 hoists into `<head>` are skipped when looking for the element to measure.
- The first measurement happens while the component mounts, so the placeholder is not painted.
- `resizeDetectorStrategy` is accepted and ignored.
- Fix: new `<SizeMe>` props take effect immediately instead of after the next unrelated render.
- Fix: two size-aware components on the same element no longer remove each other's listener on unmount.
- Fix: sizes keep updating after StrictMode's development unmount and remount (React 18+). Upstream replaced its size checker with a no-op on unmount, so a remounted component never updated again.
- Package: ESM (`.mjs`) and CommonJS builds behind `exports`, ESM type declarations, `sideEffects: false`, peer range `react`/`react-dom` `>=16.8 <20`.
- Tests moved from Jest + enzyme to Vitest + Testing Library and run on React 18.3 and 19.3.

## Upstream history

We follow semantic versioning.

See the [releases](https://github.com/ctrlplusb/react-sizeme/releases) page on
GitHub for information regarding each release.
