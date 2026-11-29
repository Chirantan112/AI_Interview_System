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
export type InterviewType = 'Technical' | 'HR' | 'Behavioral' | 'DSA' | 'System Design' | 'Mixed';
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

/* Feature 1: Resume & ATS Interfaces */
export interface ImprovedBullet {
  original: string;
  improved: string;
  rationale: string;
}

export interface CategoryScores {
  skills_score: number;
  keywords_score: number;
  experience_score: number;
  education_score: number;
  formatting_score: number;
  weights?: Record<string, number>;
}

export interface ResumeAnalysis {
  id: number;
  resume_id: number;
  user_id: number;
  target_role: string;
  target_company?: string;
  job_description: string;
  overall_score: number;
  category_scores: CategoryScores;
  matched_keywords: string[];
  missing_keywords: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  improved_bullets: ImprovedBullet[];
  created_at: string;
}

export interface Resume {
  id: number;
  user_id: number;
  filename: string;
  file_type: 'pdf' | 'docx';
  file_size: number;
  parsed_data: {
    name?: string;
    email?: string;
    phone?: string;
    links?: string[];
    skills?: string[];
    education?: string[];
    experience_snippets?: string[];
    project_snippets?: string[];
    word_count?: number;
  };
  created_at: string;
  latest_analysis?: ResumeAnalysis;
}

/* Feature 2: Voice Interview Interfaces */
export interface VoiceTranscript {
  id: number;
  speaker: 'interviewer' | 'candidate';
  message: string;
  question_index: number;
  created_at: string;
}

export interface VoiceEvaluationSummary {
  overall_score: number;
  criteria_scores: {
    technical_correctness: number;
    relevance: number;
    clarity: number;
    communication: number;
    answer_structure: number;
    problem_solving: number;
  };
  strengths: string[];
  weaknesses: string[];
  actionable_tips: string[];
  sample_improvements?: {
    topic: string;
    model_response: string;
  }[];
}

export interface VoiceInterview {
  id: number;
  user_id: number;
  job_role: string;
  target_company?: string;
  interview_category: string;
  difficulty: string;
  duration_minutes: number;
  language: string;
  is_completed: boolean;
  overall_score?: number;
  evaluation_summary?: VoiceEvaluationSummary;
  started_at: string;
  completed_at?: string;
  transcripts: VoiceTranscript[];
}

export interface VoiceTurnResponse {
  interviewer_question: string;
  is_followup: boolean;
  question_index: number;
  interviewer_feedback?: string;
}

/* Feature 3: Preparation Roadmap Interfaces */
export interface TopicItem {
  topic: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  rationale: string;
}

export interface PreparationRoadmap {
  id: number;
  user_id: number;
  resume_analysis_id?: number;
  target_role: string;
  skill_gaps: string[];
  recommended_topics: TopicItem[];
  action_plan: string;
  created_at: string;
}

/* Feature 4: Company-Wise DSA Question Bank Interfaces */
export interface DSACompany {
  id: number;
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  color?: string;
  created_at: string;
  total_questions: number;
  solved_questions: number;
  easy_count: number;
  medium_count: number;
  hard_count: number;
}

export interface DSAQuestionCompanyRef {
  id: number;
  name: string;
  slug: string;
  frequency_weight: number;
}

export interface DSAExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface DSAQuestion {
  id: number;
  title: string;
  slug: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  constraints?: string;
  examples?: string;
  expected_approach?: string;
  solution?: string;
  time_complexity?: string;
  space_complexity?: string;
  source_type: 'dataset' | 'ai_generated' | string;
  source_url?: string;
  tags?: string;
  interview_frequency: number;
  created_at: string;
  updated_at: string;
  companies: DSAQuestionCompanyRef[];
  status: 'unsolved' | 'attempted' | 'solved';
  is_bookmarked: boolean;
  attempts_count: number;
  user_notes?: string;
  user_code?: string;
}

export interface DSAQuestionListResponse {
  questions: DSAQuestion[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  stats: {
    total_bank_questions: number;
    user_solved_count: number;
    easy_count: number;
    medium_count: number;
    hard_count: number;
    filter_matched_count: number;
  };
}

export interface DSAHintResponse {
  question_id: number;
  hint_level: number;
  title: string;
  hint: string;
  key_takeaway: string;
}

export interface DSAAnalyzeResponse {
  question_id: number;
  is_optimal: boolean;
  estimated_time_complexity: string;
  estimated_space_complexity: string;
  correctness_feedback: string;
  edge_cases_identified: string[];
  optimization_suggestions: string[];
  refined_code_or_approach?: string;
}

