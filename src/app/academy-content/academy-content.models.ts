export interface AcademySource {
  title: string;
  note?: string;
  url?: string;
}

export interface AcademyIndexItem {
  id: string;
  title: string;
  level: string;
  description: string;
  file: string;
  lessonCount: number;
}

export interface AcademySection {
  title: string;
  text: string;
  kind?: 'theory' | 'summary' | 'homework' |
         'practice' | 'quiz' | 'formula' | 'source';
}

export interface AcademyLesson {
  id: string;
  title: string;
  sections: AcademySection[];
  summary?: string;
  homework?: string;
  practice?: string;
  quiz?: { question: string; answer: string }[];
  media?: { src: string; alt: string }[];
  formulas?: {
    expression: string;
    meaning: string;
    example: string;
  }[];
  cases?: {
    type: 'real' | 'hypothetical';
    date?: string;
    title: string;
    source: AcademySource;
  }[];
}

export interface AcademyCourse {
  id: string;
  title: string;
  level: string;
  description: string;
  lessons: AcademyLesson[];
  sources?: AcademySource[];
}
