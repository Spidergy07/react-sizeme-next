// Smoke test of the built files, both module formats, on the installed React.
import React from 'react';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import esmDefault, { SizeMe as EsmSizeMe, withSize as esmWithSize } from '../dist/react-sizeme.mjs';

const require = createRequire(import.meta.url);
const cjs = require('../dist/react-sizeme.js');

describe(`dist on React ${React.version}`, () => {
  it('CommonJS returns withSize itself, like upstream', () => {
    expect(typeof cjs).toBe('function');
    expect(cjs.withSize).toBe(cjs);
    expect(typeof cjs.SizeMe).toBe('function');
    expect(cjs.noPlaceholders).toBe(false);
  });

  it('ESM has a default export and named exports', () => {
    expect(esmWithSize).toBe(esmDefault);
    expect(esmDefault.SizeMe).toBe(EsmSizeMe);
  });

  it('does not reference findDOMNode or element-resize-detector', () => {
    for (const file of ['react-sizeme.mjs', 'react-sizeme.js']) {
      const code = readFileSync(`${process.cwd()}/dist/${file}`, 'utf8');
      expect(code).not.toMatch(/findDOMNode|element-resize-detector/);
    }
  });

  it.each([
    ['esm', esmDefault],
    ['cjs', cjs],
  ])('%s build measures a component', (_name, withSize) => {
    setDefaultSize({ width: 123, height: 4 });
    const Sized = withSize({ monitorHeight: true })(({ size }) => <p>{`${size.width}x${size.height}`}</p>);
    const { container } = render(<Sized />);
    expect(container.textContent).toBe('123x4');
  });
});
