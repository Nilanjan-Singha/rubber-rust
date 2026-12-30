import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { RefCardView } from './RefCardView';

export const RefCardExtension = Node.create({
  name: 'refCard',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      targetType: {
        default: 'canvas',
        parseHTML: (el) => el.getAttribute('data-target-type') || 'canvas',
        renderHTML: (attrs) => ({ 'data-target-type': attrs.targetType }),
      },
      targetFileId: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-target-file-id') || '',
        renderHTML: (attrs) => ({ 'data-target-file-id': attrs.targetFileId }),
      },
      targetElementId: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-target-element-id'),
        renderHTML: (attrs) =>
          attrs.targetElementId ? { 'data-target-element-id': attrs.targetElementId } : {},
      },
      fallbackLabel: {
        default: 'Reference',
        parseHTML: (el) => el.getAttribute('data-fallback-label') || 'Reference',
        renderHTML: (attrs) => ({ 'data-fallback-label': attrs.fallbackLabel }),
      },
      fallbackSub: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-fallback-sub') || '',
        renderHTML: (attrs) => ({ 'data-fallback-sub': attrs.fallbackSub }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="ref-card"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'ref-card' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(RefCardView);
  },
});
