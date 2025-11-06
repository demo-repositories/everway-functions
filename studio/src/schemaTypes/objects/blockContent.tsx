import {defineArrayMember, defineType, defineField} from 'sanity'
import {DocumentIcon, TrashIcon} from '@sanity/icons'
import React from 'react'
import {PortableTextEditorPlugins} from '../../components/portable-text-plugins'

/**
 * This is the schema definition for the rich text fields used for
 * for this blog studio. When you import it in schemas.js it can be
 * reused in other parts of the studio with:
 *  {
 *    name: 'someName',
 *    title: 'Some title',
 *    type: 'blockContent'
 *  }
 *
 * Learn more: https://www.sanity.io/docs/block-content
 */
export const blockContent = defineType({
  title: 'Block Content',
  name: 'blockContent',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      marks: {
        annotations: [
          {
            name: 'link',
            type: 'object',
            title: 'Link',
            fields: [
              defineField({
                name: 'linkType',
                title: 'Link Type',
                type: 'string',
                initialValue: 'href',
                options: {
                  list: [
                    {title: 'URL', value: 'href'},
                    {title: 'Page', value: 'page'},
                    {title: 'Post', value: 'post'},
                  ],
                  layout: 'radio',
                },
              }),
              defineField({
                name: 'href',
                title: 'URL',
                type: 'url',
                hidden: ({parent}) => parent?.linkType !== 'href' && parent?.linkType != null,
                validation: (Rule) =>
                  Rule.custom((value, context: any) => {
                    if (context.parent?.linkType === 'href' && !value) {
                      return 'URL is required when Link Type is URL'
                    }
                    return true
                  }),
              }),
              defineField({
                name: 'page',
                title: 'Page',
                type: 'reference',
                to: [{type: 'page'}],
                hidden: ({parent}) => parent?.linkType !== 'page',
                validation: (Rule) =>
                  Rule.custom((value, context: any) => {
                    if (context.parent?.linkType === 'page' && !value) {
                      return 'Page reference is required when Link Type is Page'
                    }
                    return true
                  }),
              }),
              defineField({
                name: 'post',
                title: 'Post',
                type: 'reference',
                to: [{type: 'post'}],
                hidden: ({parent}) => parent?.linkType !== 'post',
                validation: (Rule) =>
                  Rule.custom((value, context: any) => {
                    if (context.parent?.linkType === 'post' && !value) {
                      return 'Post reference is required when Link Type is Post'
                    }
                    return true
                  }),
              }),
              defineField({
                name: 'openInNewTab',
                title: 'Open in new tab',
                type: 'boolean',
                initialValue: false,
              }),
            ],
          },
        ],
      },
    }),
    defineArrayMember({
      type: 'object',
      name: 'pageBreak',
      title: 'Page Break',
      icon: DocumentIcon,
      fields: [
        defineField({
          name: 'marker',
          type: 'string',
          title: 'Marker',
          initialValue: 'page-break',
          readOnly: true,
          hidden: true,
        }),
      ],
      preview: {
        select: {},
        prepare() {
          return {
            title: '',
            media: () => (
              <div
                style={{
                  width: '100%',
                  height: '1px',
                  backgroundColor: '#ccc',
                  margin: '8px 0',
                }}
              />
            ),
          }
        },
      },
      components: {
        block: (props: any) => {
          const {onRemove} = props
          
          return (
            <div style={{display: 'flex', alignItems: 'center', gap: '8px', width: '100%'}}>
              <div
                style={{
                  flex: 1,
                  height: '1px',
                  backgroundColor: '#ccc',
                  margin: '8px 0',
                }}
              />
              {onRemove && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemove()
                  }}
                  style={{
                    padding: '4px 8px',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    color: '#ef4444',
                  }}
                  title="Remove page break"
                >
                  <TrashIcon style={{width: '16px', height: '16px'}} />
                </button>
              )}
            </div>
          )
        },
        preview: (props: any) => {
          return (
            <div
              style={{
                width: '100%',
                height: '1px',
                backgroundColor: '#ccc',
                margin: '8px 0',
              }}
            />
          )
        },
      },
    }),
  ],
  components: {
    portableText: {
      plugins: PortableTextEditorPlugins,
    },
  },
})
