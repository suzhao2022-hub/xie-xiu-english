import { create } from 'zustand';

export interface Word {
  id: string;
  english: string;
  chinese: string;
  blackDots: number;
  level: 'A1' | 'A2' | 'B1' | 'B2';
  lastReviewed?: string;
  nextReview?: string;
  status: 'new' | 'learning' | 'learned';
}

export interface Article {
  id: string;
  title: string;
  description: string;
  level: 'A1' | 'A2' | 'B1' | 'B2';
  wordCount: number;
  pages: {
    image: string;
    text: string;
    translation: string;
  }[];
  audioUrl?: string;
  currentStep: 1 | 2 | 3 | 4;
  completed: boolean;
}

interface LearningStore {
  words: Word[];
  articles: Article[];
  streak: number;
  totalWordsLearned: number;
  totalArticlesRead: number;
  totalListeningHours: number;

  // Setters (called after fetching from API)
  setWords: (words: Word[]) => void;
  setArticles: (articles: Article[]) => void;
  setStats: (stats: { streak?: number; totalWordsLearned?: number; totalArticlesRead?: number; totalListeningHours?: number }) => void;

  // Local-only actions
  addArticleLocal: (article: Article) => void;
}

export const useLearningStore = create<LearningStore>()((set) => ({
  words: [],
  articles: [],
  streak: 0,
  totalWordsLearned: 0,
  totalArticlesRead: 0,
  totalListeningHours: 0,

  setWords: (words) => set({ words }),
  setArticles: (articles) => set({ articles }),
  setStats: (stats) => set(stats),
  addArticleLocal: (article) => set((state) => ({ articles: [article, ...state.articles] })),
}));
