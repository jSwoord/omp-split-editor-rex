export interface RexEditResult {
  text: string;
  code: number | null;
  signal: NodeJS.Signals | null;
  stderr: string;
}

export interface RexEditOptions {
  text: string;
  session: string;
  block: string;
  cwd: string;
  editor: string;
  signal: AbortSignal;
}

export function editInRex(options: RexEditOptions): Promise<RexEditResult>;