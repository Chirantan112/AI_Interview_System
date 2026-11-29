export type JobRole = 
  | 'Python Developer'
  | 'Java Developer'
  | 'Frontend Developer'
  | 'Backend Developer'
  | 'Full Stack Developer'
  | 'Data Analyst'
  | 'Data Scientist'
  | 'Machine Learning Engineer'
  | 'AI Engineer'
  | 'Software Engineer'
  | 'DevOps Engineer'
  | 'HR Interview Preparation'
  | string;

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type InterviewType = 'Technical' | 'HR' | 'Behavioral' | 'Mixed';
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface UserPreference {
  id: number;
  user_id: number;
  job_role: JobRole;
  experience_level: ExperienceLevel;
  preferred_difficulty: DifficultyLevel;
  interview_type: InterviewType;
  updated_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
  preference?: UserPreference;
}

export interface Question {
  id: number;
  user_id: number;
  job_role: string;
  category: string;
  topic: string;
  difficulty: DifficultyLevel;
  question_text: string;
  key_concepts?: string;
  is_completed: boolean;
  is_bookmarked?: boolean;
  created_at: string;
}

export interface GeneratedQuestionItem {
  question_text: string;
  category: string;
  topic: string;
  difficulty: string;
  key_concepts: string[];
}

export interface Answer {
  id: number;
  session_id?: number;
  question_id: number;
  user_answer: string;
  overall_score: number;
  technical_accuracy: number;
  relevance: number;
  completeness: number;
  clarity: number;
  feedback: string;
  missing_concepts?: string;
  mistakes?: string;
  suggestions?: string;
  improved_answer: string;
  created_at: string;
}

export interface PracticeSession {
  id: number;
  user_id: number;
  job_role: string;
  interview_type: string;
  difficulty: string;
  started_at: string;
  completed_at?: string;
  total_questions: number;
  is_completed: boolean;
  average_score?: number;
  answers: Answer[];
}

export interface Note {
  id: number;
  user_id: number;
  title: string;
  content: string;
  category: string;
  tags: string;
  is_pinned: boolean;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityDay {
  date: string;
  count: number;
}

export interface Recommendation {
  area: string;
  priority: 'High' | 'Medium' | 'Low';
  reason: string;
  action_plan: string;
}

export interface DashboardStats {
  selected_role: string;
  experience_level: string;
  total_practiced: number;
  questions_completed: number;
  average_score: number;
  total_notes: number;
  completion_percentage: number;
  recent_sessions: any[];
  recent_notes: any[];
  weekly_activity: ActivityDay[];
  recommended_areas: Recommendation[];
}

export interface TopicPerformance {
  topic: string;
  category: string;
  attempted: number;
  avg_score: number;
}

export interface DifficultyPerformance {
  difficulty: string;
  attempted: number;
  avg_score: number;
}

export interface ProgressOverview {
  total_attempted: number;
  total_completed: number;
  average_score: number;
  sessions_completed: number;
  total_notes: number;
  score_trend: {
    id: number;
    date: string;
    score: number;
    accuracy: number;
    relevance: number;
    completeness: number;
    clarity: number;
  }[];
  topic_performance: TopicPerformance[];
  difficulty_performance: DifficultyPerformance[];
  activity_history: ActivityDay[];
  ai_recommendations: Recommendation[];
}

export interface OllamaStatus {
  is_connected: boolean;
  base_url: string;
  active_model: string;
  available_models: string[];
  message?: string;
}
