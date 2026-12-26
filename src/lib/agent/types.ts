export interface AgentSource {
  label: string;
  asOf: string;
}

export interface AgentAnswer {
  answer: string;
  sources: AgentSource[];
  refused: boolean;
}
