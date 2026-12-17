/* eslint-disable */
// CommonJS declarations: require('react-sizeme') returns withSize with
// SizeMe and withSize attached. Same shape as upstream react-sizeme.d.ts.

import { Component, ComponentType, ReactElement } from 'react'

type Omit<T, K> = Pick<T, Exclude<keyof T, K>>

declare namespace sizeMe {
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

  export class SizeMe extends Component<SizeMeRenderProps> {}

  export type WithSizeOnSizeCallback = (size: SizeMeProps['size']) => void

  export interface WithSizeProps {
    onSize?: WithSizeOnSizeCallback
  }

  export function withSize(
    options?: SizeMeOptions,
  ): <P extends object = {}>(
    component: ComponentType<P>,
  ) => ComponentType<Omit<P, 'size'> & WithSizeProps>

  export let noPlaceholders: boolean
  /** @deprecated Use noPlaceholders. */
  export let enableSSRBehaviour: boolean
}

declare function sizeMe(
  options?: sizeMe.SizeMeOptions,
): <P extends object = {}>(
  component: ComponentType<P>,
) => ComponentType<Omit<P, 'size'> & sizeMe.WithSizeProps>

export = sizeMe
