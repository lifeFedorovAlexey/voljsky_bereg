import React, { Fragment } from 'react'

import type { Page } from '@/payload-types'

import {
  blockRenderers,
  ContactBookingRenderer,
  isUnavailableBooking,
} from '@/modules/page-builder/renderers'

const isArrivalHeading = (block: Page['layout'][number] | undefined) =>
  block?.blockType === 'siteHero' && block.anchor === 'contacts'

export const RenderBlocks: React.FC<{
  blocks: Page['layout'][0][]
}> = (props) => {
  const { blocks } = props

  const hasBlocks = blocks && Array.isArray(blocks) && blocks.length > 0

  if (hasBlocks) {
    return (
      <Fragment>
        {blocks.map((block, index) => {
          const { blockType } = block
          const nextBlock = blocks[index + 1]
          const previousBlock = blocks[index - 1]

          if (isArrivalHeading(block) && nextBlock?.blockType === 'locationMap' && nextBlock.anchor === 'location') {
            const Heading = blockRenderers.siteHero
            const Map = blockRenderers.locationMap
            return (
              <div className="container vb-arrival" key={block.id || index}>
                <Heading {...block} />
                <Map {...nextBlock} compactMap />
              </div>
            )
          }

          if (blockType === 'locationMap' && block.anchor === 'location' && isArrivalHeading(previousBlock)) return null

          if (blockType === 'faq' && nextBlock?.blockType === 'booking' && !isUnavailableBooking(nextBlock)) {
            const Faq = blockRenderers.faq
            const Booking = blockRenderers.booking

            return (
              <div className="vb-faq-booking" key={index}>
                <Faq {...block} disableInnerContainer />
                <Booking {...nextBlock} disableInnerContainer />
              </div>
            )
          }

          if (blockType === 'booking' && previousBlock?.blockType === 'contacts' && isUnavailableBooking(block)) {
            return null
          }

          if (blockType === 'booking' && previousBlock?.blockType === 'faq' && !isUnavailableBooking(block)) {
            return null
          }

          if (blockType === 'contacts' && isUnavailableBooking(nextBlock)) {
            return (
              <div key={index}>
                <ContactBookingRenderer booking={nextBlock} contact={block} />
              </div>
            )
          }

          if (blockType && blockType in blockRenderers) {
            const Block = blockRenderers[blockType]

            if (Block) {
              return (
                <div key={index}>
                  <Block {...block} disableInnerContainer />
                </div>
              )
            }
          }
          return null
        })}
      </Fragment>
    )
  }

  return null
}
