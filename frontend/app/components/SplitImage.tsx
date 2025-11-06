import {type PortableTextBlock} from 'next-sanity'
import {Image} from 'next-sanity/image'
import {getImageDimensions} from '@sanity/asset-utils'

import PortableText from '@/app/components/PortableText'
import {urlForImage} from '@/sanity/lib/utils'

type SplitImageBlock = {
  _type: 'splitImage'
  orientation?: 'imageLeft' | 'imageRight'
  heading?: string
  image?: any // Will be replaced with proper type after typegen
  content?: PortableTextBlock[]
}

type SplitImageProps = {
  block: SplitImageBlock
  index: number
}

export default function SplitImage({block}: SplitImageProps) {
  const isImageLeft = block.orientation === 'imageLeft' || block.orientation === undefined

  return (
    <div className="container my-12">
      <div
        className={`flex flex-col lg:flex-row gap-8 lg:gap-12 items-center ${
          isImageLeft ? '' : 'lg:flex-row-reverse'
        }`}
      >
        {/* Image Section */}
        <div className="w-full lg:w-1/2">
          {block.image?.asset ? (
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden">
              <Image
                className="object-cover"
                width={getImageDimensions(block.image).width}
                height={getImageDimensions(block.image).height}
                alt={block.image.alt || ''}
                src={urlForImage(block.image)?.url() as string}
              />
            </div>
          ) : (
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
              <span className="text-gray-400">No image</span>
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="w-full lg:w-1/2">
          <div className="flex flex-col gap-4">
            {block.heading && (
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold">{block.heading}</h2>
            )}
            {block.content?.length && (
              <div className="mt-2">
                <PortableText className="" value={block.content as PortableTextBlock[]} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

