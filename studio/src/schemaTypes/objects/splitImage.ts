import {defineField, defineType} from 'sanity'
import {ImageIcon} from '@sanity/icons'

/**
 * Split Image schema object. A split image component with text and image side by side.
 * Learn more: https://www.sanity.io/docs/object-type
 */

export const splitImage = defineType({
  name: 'splitImage',
  title: 'Split Image',
  type: 'object',
  icon: ImageIcon,
  fields: [
    defineField({
      name: 'orientation',
      title: 'Image Position',
      type: 'string',
      options: {
        list: [
          {value: 'imageLeft', title: 'Image Left'},
          {value: 'imageRight', title: 'Image Right'},
        ],
        layout: 'radio',
      },
      initialValue: 'imageLeft',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'heading',
      title: 'Heading',
      type: 'string',
    }),
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),
    defineField({
      name: 'content',
      title: 'Content',
      type: 'blockContent',
    }),
  ],
  preview: {
    select: {
      title: 'heading',
      media: 'image',
    },
    prepare({title, media}) {
      return {
        title: title || 'Untitled Split Image',
        subtitle: 'Split Image',
        media,
      }
    },
  },
})

