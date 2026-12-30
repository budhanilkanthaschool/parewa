import { Megaphone } from 'lucide-react'
import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'announcement',
  title: 'Announcement',
  type: 'document',
  icon: Megaphone,
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required().max(120),
    }),
    defineField({
      name: 'message',
      title: 'Message',
      type: 'text',
      rows: 5,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'Photo',
      type: 'image',
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          description: 'Describe the photo for readers who cannot see it.',
          validation: (rule) => rule.required(),
        }),
      ],
    }),
    defineField({
      name: 'expiresAt',
      title: 'Show until',
      type: 'datetime',
      description: 'Leave empty to keep the announcement available until it is unpublished.',
      options: { displayTimeZone: 'Asia/Kathmandu' },
    }),
  ],
  preview: {
    select: { title: 'title', subtitle: 'message', media: 'image' },
  },
})
