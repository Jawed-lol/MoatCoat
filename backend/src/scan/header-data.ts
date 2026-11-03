export interface HeaderData {
  name: string;
  present: boolean;
  value: string;
  status: 'full' | 'partial' | 'zero';
  score: number;
  maxScore: number;
  explanation: string;
  fix: string;
}
