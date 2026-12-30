export type ViewMode = 'document' | 'both' | 'canvas';

export type ThemeMode = 'dark' | 'light';

export type ConnectorStyle = 'straight' | 'zigzag' | 'curved';

export type ToolType =
  | 'select'
  | 'pan'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'connector'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'icon'
  | 'figure';

export type ElementType =
  | 'figure'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'icon'
  | 'sticky'
  | 'device'
  | 'ui-button'
  | 'ui-input'
  | 'ui-card'
  | 'ui-dropdown'
  | 'ui-badge'
  | 'ui-badge-group'
  | 'ui-store'
  | 'ui-progress'
  | 'ui-qr'
  | 'ui-radio'
  | 'ui-social'
  | 'ui-editor'
  | 'ui-textarea'
  | 'ui-toggle'
  | 'ui-otp'
  | 'ui-video'
  | 'ui-alert'
  | 'ui-hero'
  | 'ui-bento'
  | 'ui-pricing'
  | 'ui-navbar'
  | 'ui-auth'
  | 'ui-footer'
  | 'ui-sidebar'
  | 'ui-faq'
  | 'ui-logos'
  | 'ui-cta'
  | 'ui-testimonials'
  | 'ui-contact'
  | 'ui-waitlist'
  | 'ui-stats'
  | 'ui-team'
  | 'ui-blog'
  | 'ui-integrations'
  | 'ui-compare'
  | 'ui-announcement'
  | 'ui-settings'
  | 'ui-chatbot'
  | 'ui-steps'
  | 'ui-dashboard'
  | 'ui-empty'
  | 'ui-table'
  | 'ui-breadcrumbs'
  | 'ui-pagination'
  | 'ui-tabs'
  | 'ui-toast'
  | 'ui-upload'
  | 'ui-calendar'
  | 'ui-arch-card'
  | 'ui-erm-table'
  | 'ui-seq-actor'
  | 'ui-swimlane'
  | 'ui-adr-card'
  | 'ui-api-card'
  | 'ui-legend'
  | 'ui-flow-node'
  | 'ui-section-box'
  | 'ui-mini-node';

export interface Point {
  x: number;
  y: number;
}

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  stroke: string;
  fill: string;
  strokeWidth: number;
  dashed?: boolean;
  text?: string;
  fontSize?: number;
  fontFamily?: 'sans' | 'mono';
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
  // Design / UI properties
  borderRadius?: number;
  opacity?: number;
  rotation?: number; // degrees
  hidden?: boolean;
  locked?: boolean;
  deviceKind?: 'browser' | 'phone' | 'tablet';
  // Auto Layout (for figure frames)
  autoLayout?: boolean;
  layoutDirection?: 'row' | 'column';
  layoutGap?: number;
  layoutPadding?: number;
  // Editable inner content for composite UI components
  body?: string;
  imageUrl?: string;
  buttonText?: string;
  // Untitled UI Kit customization fields
  uiVariant?: string;          // e.g. primary/secondary/delete, pill/rounded/outline, simple/detailed
  uiLabel?: string;            // Field/toggle/code label
  uiHint?: string;             // Helper hint text below field
  uiRequired?: boolean;        // Shows * asterisk
  uiChecked?: boolean;         // Toggle switch state
  uiProgress?: number;         // 0..100 for progress bar
  uiBadgeText?: string;        // Inner pill text for badge group
  uiSecondaryAction?: string;  // Secondary link text (e.g. 'Dismiss')
  uiStore?: 'google-play' | 'app-store' | 'galaxy-store';
  uiSocial?: 'google' | 'facebook' | 'apple';
  uiCodeDigits?: number;       // OTP box count (e.g. 4 or 6)
  uiOptions?: { label: string; description: string }[];
  uiSelectedIndex?: number;    // Active radio option index
  // For line / arrow / connector
  points?: Point[];
  connectorStyle?: ConnectorStyle;
  ermCardinality?: 'none' | '1:1' | '1:n' | 'n:m';
  startElementId?: string;
  startAnchor?: 'top' | 'right' | 'bottom' | 'left';
  startOffset?: number;
  endElementId?: string;
  endAnchor?: 'top' | 'right' | 'bottom' | 'left';
  endOffset?: number;
  // For figure
  title?: string;
  figureId?: string; // parent figure id if inside a figure
  // For icon
  iconName?: string;
  // For DSL-generated elements
  dslGroupId?: string;
  // Base dimensions before proportional UI scaling
  baseWidth?: number;
  baseHeight?: number;
  // For user-grouped elements (Ctrl+G / Ctrl+Shift+G)
  groupId?: string;
  zIndex: number;
}

export interface DslDiagram {
  id: string;
  title: string;
  code: string;
  figureId?: string;
}

export type FolderType = 'general' | 'documents' | 'design' | 'architecture' | 'code' | 'media';

export type FolderColor = 'lavender' | 'blue' | 'amber' | 'emerald' | 'rose' | 'orange' | 'slate';

export interface RubberWorkspace {
  id: string;
  name: string;
  createdAt: string;
}

export interface RubberFolder {
  id: string;
  name: string;
  parentId: string | null;
  workspaceId?: string;
  color?: FolderColor;
  folderType?: FolderType;
  description?: string;
  createdAt: string;
}

export interface RubberFile {
  version: 1;
  id: string;
  title: string;
  workspaceId?: string;
  folderId?: string | null;
  starred?: boolean;
  updatedAt: string;
  documentHtml: string;
  elements: CanvasElement[];
  dslDiagrams: DslDiagram[];
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}
