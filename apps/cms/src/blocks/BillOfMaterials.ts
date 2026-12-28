import type { Block } from 'payload'

/**
 * The bill of materials on an application note: the exact part numbers a
 * reference architecture is built from, one row each, so a visitor searching
 * for a model code lands on the page that uses it. The frontend adds a
 * "Request datasheet" link per row (unless the row says otherwise) and the quote / WhatsApp buttons under the
 * table, so neither is restated here.
 */
export const BillOfMaterials: Block = {
  slug: 'bom',
  interfaceName: 'BillOfMaterialsBlock',
  labels: { singular: 'Bill of materials', plural: 'Bills of materials' },
  fields: [
    { name: 'eyebrow', type: 'text' },
    {
      name: 'heading',
      type: 'text',
      admin: { description: 'Wrap the closing words in *asterisks* to set them in the red italic accent.' },
    },
    { name: 'intro', type: 'textarea' },
    {
      name: 'rows',
      type: 'array',
      required: true,
      minRows: 1,
      labels: { singular: 'Part', plural: 'Parts' },
      fields: [
        { name: 'partNumber', type: 'text', required: true, admin: { description: 'The exact model code, e.g. ADAM-3600-C2G.' } },
        { name: 'role', type: 'text', required: true, admin: { description: 'What it does in this architecture, e.g. Edge RTU / controller.' } },
        { name: 'description', type: 'textarea' },
        {
          name: 'datasheet',
          type: 'text',
          admin: {
            description:
              'Leave empty to offer a "Request datasheet" link. For a part that has no datasheet of its own, say why instead, e.g. Included, Selected per site.',
          },
        },
      ],
    },
    { name: 'footnote', type: 'textarea', admin: { description: 'Small print under the table.' } },
  ],
}
