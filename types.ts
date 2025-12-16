export type SectionStatus = 'pending' | 'drafting' | 'completed' | 'editing';

export interface Section {
  id: string;
  title: string;
  description: string;
  content: string;
  status: SectionStatus;
}

export interface Paper {
  title: string;
  sections: Section[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
}

export type AppMode = 'initial' | 'planning' | 'drafting';
