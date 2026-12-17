/* eslint-disable react/prop-types */

import React, { Component } from 'react'
import withSize from './with-size.js'
import { shallowEqual } from './utils.js'

export default class SizeMe extends Component {
  static defaultProps = {
    children: undefined,
    render: undefined,
  }

  constructor(props) {
    super(props)
    // eslint-disable-next-line no-unused-vars
    const { children, render, ...sizeMeConfig } = props
    this.createComponent(sizeMeConfig)
    this.state = {
      size: {
        width: undefined,
        height: undefined,
      },
    }
  }

  componentDidUpdate(prevProps) {
    // eslint-disable-next-line no-unused-vars
    const {
      children: prevChildren,
      render: prevRender,
      ...currentSizeMeConfig
    } = this.props
    // eslint-disable-next-line no-unused-vars
    const {
      children: nextChildren,
      render: nextRender,
      ...prevSizeMeConfig
    } = prevProps
    if (!shallowEqual(currentSizeMeConfig, prevSizeMeConfig)) {
      this.createComponent(currentSizeMeConfig)
      // Upstream swapped the component without rendering it, so a new
      // config only applied after some unrelated re-render.
      this.forceUpdate()
    }
  }

  createComponent = (config) => {
    this.SizeAware = withSize(config)(({ children }) => children)
  }

  onSize = (size) => this.setState({ size })

  render() {
    const { SizeAware } = this
    const render = this.props.children || this.props.render
    return React.createElement(
      SizeAware,
      { onSize: this.onSize },
      render({ size: this.state.size }),
    )
  }
}
