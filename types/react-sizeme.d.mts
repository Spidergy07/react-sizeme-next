/* eslint-disable */
// ES module declarations: default export is withSize, with SizeMe and
// withSize also available as named exports.

import { Component, ComponentType, ReactElement } from 'react'

type Omit<T, K> = Pick<T, Exclude<keyof T, K>>

export interface SizeMeProps {
  readonly size: {
    readonly width: number | null
    readonly height: number | null
  }
}

export interface SizeMeOptions {
  monitorHeight?: boolean
  monitorWidth?: boolean
  noPlaceholder?: boolean
  refreshMode?: 'throttle' | 'debounce'
  refreshRate?: number
  /**
   * @deprecated Ignored. Sizes come from the native ResizeObserver, which
   * has no strategies. Kept so existing code still type-checks.
   */
  resizeDetectorStrategy?: 'scroll' | 'object'
}

export interface SizeMeRenderProps extends SizeMeOptions {
  children: (props: SizeMeProps) => ReactElement
}

export declare class SizeMe extends Component<SizeMeRenderProps> {}

export type WithSizeOnSizeCallback = (size: SizeMeProps['size']) => void

export interface WithSizeProps {
  onSize?: WithSizeOnSizeCallback
}

export declare function withSize(
  options?: SizeMeOptions,
): <P extends object = {}>(
  component: ComponentType<P>,
) => ComponentType<Omit<P, 'size'> & WithSizeProps>

declare const sizeMe: typeof withSize & {
  SizeMe: typeof SizeMe
  withSize: typeof withSize
  noPlaceholders: boolean
  /** @deprecated Use noPlaceholders. */
  enableSSRBehaviour: boolean
}

export default sizeMe
