// require('react-sizeme') returns withSize itself, as upstream.
import * as React from 'react'
import sizeMe = require('react-sizeme-next')

const Sized = sizeMe({ monitorWidth: true })((props: sizeMe.SizeMeProps) =>
  React.createElement('div'),
)
const viaProp = sizeMe.withSize()((props: sizeMe.SizeMeProps) => null)
const Render = sizeMe.SizeMe
sizeMe.noPlaceholders = false

export { Sized, viaProp, Render }
