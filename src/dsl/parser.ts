export interface ParsedNode {
  id: string;
  label: string;
  icon?: string;
  color?: string;
  shape?: 'rect' | 'ellipse' | 'diamond';
  fields?: string[];
  groupId?: string;
}

export interface ParsedEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  dashed: boolean;
  arrow: boolean;
  ermCardinality?: 'none' | '1:1' | '1:n' | 'n:m';
}

export interface ParsedGroup {
  id: string;
  label: string;
  color?: string;
}

export interface ParsedDiagram {
  title: string;
  groups: ParsedGroup[];
  nodes: ParsedNode[];
  edges: ParsedEdge[];
}

const COLOR_MAP: Record<string, string> = {
  blue: '#60a5fa',
  purple: '#a78bfa',
  green: '#34d399',
  orange: '#fb923c',
  yellow: '#fbbf24',
  red: '#f87171',
  pink: '#f472b6',
  gray: '#a1a1aa',
};

export function resolveColor(color?: string): string {
  if (!color) return '#60a5fa';
  const lower = color.toLowerCase().trim();
  return COLOR_MAP[lower] || (lower.startsWith('#') ? lower : '#60a5fa');
}

function parseProps(raw?: string): Record<string, string> {
  const props: Record<string, string> = {};
  if (!raw) return props;
  raw.split(',').forEach((pair) => {
    const idx = pair.indexOf(':');
    if (idx > -1) {
      const k = pair.slice(0, idx).trim().toLowerCase();
      const v = pair.slice(idx + 1).trim();
      props[k] = v;
    }
  });
  return props;
}

function parseNodeToken(token: string): {
  label: string;
  props: Record<string, string>;
} {
  const match = token.trim().match(/^([^[]+?)(?:\s*\[([^\]]+)\])?$/);
  if (!match) return { label: token.trim(), props: {} };
  return {
    label: match[1].trim().replace(/^["']|["']$/g, ''),
    props: parseProps(match[2]),
  };
}

export function parseDsl(source: string): ParsedDiagram {
  let title = 'DSL Diagram';
  const groups: ParsedGroup[] = [];
  const nodeMap = new Map<string, ParsedNode>();
  const edges: ParsedEdge[] = [];
  let currentGroupId: string | undefined;
  let currentTableId: string | undefined;

  const ensureNode = (label: string, props: Record<string, string>, groupId?: string, fields?: string[]) => {
    const id = label;
    const existing = nodeMap.get(id);
    const shape =
      props.shape === 'oval' || props.shape === 'ellipse'
        ? 'ellipse'
        : props.shape === 'diamond'
        ? 'diamond'
        : existing?.shape || 'rect';

    nodeMap.set(id, {
      id,
      label,
      icon: props.icon || existing?.icon,
      color: props.color || existing?.color,
      shape,
      fields: fields ?? existing?.fields,
      groupId: groupId || existing?.groupId,
    });
  };

  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('//') || line.startsWith('#')) continue;

    if (line === '}') {
      if (currentTableId) {
        currentTableId = undefined;
      } else {
        currentGroupId = undefined;
      }
      continue;
    }

    if (currentTableId) {
      const tbl = nodeMap.get(currentTableId);
      if (tbl) {
        tbl.fields = [...(tbl.fields || []), line];
      }
      continue;
    }

    if (line.toLowerCase().startsWith('title ')) {
      title = line.slice(6).trim();
      continue;
    }

    // Table / Entity block: table users [color: blue] {
    const tableMatch = line.match(/^(?:table|entity)\s+([^[{]+?)(?:\s*\[([^\]]+)\])?\s*\{$/i);
    if (tableMatch) {
      const tLabel = tableMatch[1].trim().replace(/^["']|["']$/g, '');
      const tProps = parseProps(tableMatch[2]);
      ensureNode(tLabel, tProps, currentGroupId, []);
      currentTableId = tLabel;
      continue;
    }

    // Group start: group Name [color: blue] {
    const groupMatch = line.match(/^group\s+([^[{]+?)(?:\s*\[([^\]]+)\])?\s*\{$/i);
    if (groupMatch) {
      const gLabel = groupMatch[1].trim().replace(/^["']|["']$/g, '');
      const gProps = parseProps(groupMatch[2]);
      const gid = `grp-${groups.length + 1}`;
      groups.push({ id: gid, label: gLabel, color: gProps.color });
      currentGroupId = gid;
      continue;
    }

    // Edge: A > B: label  OR  A --> B: label  OR  A - B
    const edgeMatch = line.match(/^(.+?)\s*(-->|<>|->|--|-|>)\s*(.+)$/);
    if (edgeMatch) {
      const leftRaw = edgeMatch[1];
      const op = edgeMatch[2];
      let rightRaw = edgeMatch[3];
      let edgeLabel: string | undefined;

      // Find ':' OUTSIDE of [...] property brackets so [icon: foo, color: bar] isn't truncated!
      let depth = 0;
      let labelColonIdx = -1;
      for (let c = 0; c < rightRaw.length; c++) {
        const ch = rightRaw[c];
        if (ch === '[') depth++;
        else if (ch === ']') depth = Math.max(0, depth - 1);
        else if (ch === ':' && depth === 0) {
          labelColonIdx = c;
          break;
        }
      }
      if (labelColonIdx > -1) {
        edgeLabel = rightRaw.slice(labelColonIdx + 1).trim();
        rightRaw = rightRaw.slice(0, labelColonIdx).trim();
      }

      const left = parseNodeToken(leftRaw);
      const right = parseNodeToken(rightRaw);

      ensureNode(left.label, left.props, currentGroupId);
      ensureNode(right.label, right.props, currentGroupId);

      let ermCardinality: ParsedEdge['ermCardinality'];
      if (edgeLabel) {
        const lower = edgeLabel.toLowerCase();
        if (lower === '1:1' || lower.startsWith('1:1 ')) ermCardinality = '1:1';
        else if (lower === '1:n' || lower.startsWith('1:n ')) ermCardinality = '1:n';
        else if (lower === 'n:m' || lower.startsWith('n:m ') || lower === 'm:n') ermCardinality = 'n:m';
      }

      edges.push({
        id: `edge-${edges.length + 1}`,
        from: left.label,
        to: right.label,
        label: edgeLabel,
        dashed: op.includes('--'),
        arrow: op.includes('>'),
        ermCardinality,
      });
      continue;
    }

    // Standalone node declaration
    const single = parseNodeToken(line);
    if (single.label) {
      ensureNode(single.label, single.props, currentGroupId);
    }
  }

  return {
    title,
    groups,
    nodes: Array.from(nodeMap.values()),
    edges,
  };
}
