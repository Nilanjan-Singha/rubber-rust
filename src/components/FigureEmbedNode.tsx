import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { FigureEmbedView } from './FigureEmbedView';

export const FigureEmbedExtension = Node.create({
  name: 'figureEmbed',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      figureId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-figure-id'),
        renderHTML: (attributes) => ({
          'data-figure-id': attributes.figureId,
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="figure-embed"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'figure-embed' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureEmbedView);
  },
});
