import type { OpeningLine } from './data';

export interface TreeNode {
  children: Map<string, TreeNode>;
  /** How many lines pass through this node: a proxy for how common the move is. */
  lines: number;
}

export function buildTree(lines: OpeningLine[]): TreeNode {
  const root: TreeNode = { children: new Map(), lines: 0 };
  for (const l of lines) {
    let node = root;
    node.lines++;
    for (const m of l.uci) {
      let next = node.children.get(m);
      if (!next) {
        next = { children: new Map(), lines: 0 };
        node.children.set(m, next);
      }
      next.lines++;
      node = next;
    }
  }
  return root;
}

export function nodeAt(root: TreeNode, moves: string[]): TreeNode | null {
  let node: TreeNode | null = root;
  for (const m of moves) {
    node = node.children.get(m) ?? null;
    if (!node) return null;
  }
  return node;
}

/** Every book move (UCI) after these moves, most common first. */
export function bookMoves(root: TreeNode, moves: string[]): string[] {
  const node = nodeAt(root, moves);
  if (!node) return [];
  return [...node.children.entries()].sort((a, b) => b[1].lines - a[1].lines).map(([m]) => m);
}
