import axios from 'axios';
import {
  User, UserPreference, Question, GeneratedQuestionItem,
  PracticeSession, Answer, Note, DashboardStats,
  ProgressOverview, OllamaStatus, Resume, ResumeAnalysis,
  VoiceInterview, VoiceTurnResponse, PreparationRoadmap,
  DSACompany, DSAQuestion, DSAQuestionListResponse, DSAHintResponse, DSAAnalyzeResponse
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Authorization bearer token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('interviewprep_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to catch 401s and redirect to login if session expires
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register' && window.location.pathname !== '/') {
        localStorage.removeItem('interviewprep_token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (name: string, email: string, password: string) =>
    api.post<{ access_token: string }>('/auth/register', { name, email, password }),
  login: (email: string, password: string) =>
    api.post<{ access_token: string }>('/auth/login', { email, password }),
  getMe: () => api.get<User>('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const userApi = {
  getPreference: () => api.get<UserPreference>('/users/preference'),
  updatePreference: (data: Partial<UserPreference>) =>
    api.put<UserPreference>('/users/preference', data),
  updateProfile: (data: { name?: string; password?: string }) =>
    api.put<User>('/users/profile', data),
};

export const dashboardApi = {
  getStats: () => api.get<DashboardStats>('/dashboard'),
};

export const questionApi = {
  generate: (params: { job_role: string; category: string; difficulty: string; count: number; specific_topic?: string }) =>
    api.post<{ job_role: string; questions: GeneratedQuestionItem[] }>('/questions/generate', params),
  save: (data: Partial<Question>) => api.post<Question>('/questions', data),
  getAll: (params?: { role?: string; category?: string; topic?: string; difficulty?: string; search?: string; completed?: boolean; bookmarked_only?: boolean }) =>
    api.get<Question[]>('/questions', { params }),
  getById: (id: number) => api.get<Question>(`/questions/${id}`),
  toggleComplete: (id: number) => api.put<Question>(`/questions/${id}/complete`),
  delete: (id: number) => api.delete(`/questions/${id}`),
};

export const practiceApi = {
  startSession: (data: { job_role: string; interview_type: string; difficulty: string; topic?: string; question_count: number }) =>
    api.post<PracticeSession>('/practice/start', data),
  submitAnswer: (data: { session_id?: number; question_id: number; user_answer: string }) =>
    api.post<Answer>('/practice/answer', data),
  getHistory: () => api.get<PracticeSession[]>('/practice/history'),
  getSession: (id: number) => api.get<PracticeSession>(`/practice/${id}`),
  completeSession: (id: number) => api.post(`/practice/${id}/complete`),
};

export const notesApi = {
  getAll: (params?: { category?: string; tag?: string; search?: string; is_pinned?: boolean; is_favorite?: boolean }) =>
    api.get<Note[]>('/notes', { params }),
  getById: (id: number) => api.get<Note>(`/notes/${id}`),
  create: (data: { title: string; content: string; category: string; tags?: string; is_pinned?: boolean; is_favorite?: boolean }) =>
    api.post<Note>('/notes', data),
  update: (id: number, data: Partial<Note>) => api.put<Note>(`/notes/${id}`, data),
  delete: (id: number) => api.delete(`/notes/${id}`),
  generateAI: (data: { topic: string; category?: string; depth?: string }) =>
    api.post<Note>('/notes/generate', data),
  performActionAI: (data: { action: string; content: string; context?: string }) =>
    api.post<{ action: string; result: string }>('/notes/action', data),
};

export const progressApi = {
  getOverview: () => api.get<ProgressOverview>('/progress/overview'),
};

export const bookmarkApi = {
  add: (question_id: number) => api.post('/bookmarks', { question_id }),
  remove: (question_id: number) => api.delete(`/bookmarks/${question_id}`),
  getAll: () => api.get<Question[]>('/bookmarks'),
};

export const resumeApi = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<Resume>('/resumes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  analyze: (id: number, data: { target_role: string; job_description: string; target_company?: string; weights?: Record<string, number> }) =>
    api.post<ResumeAnalysis>(`/resumes/${id}/analyze`, data),
  getAll: () => api.get<Resume[]>('/resumes'),
  getById: (id: number) => api.get<Resume>(`/resumes/${id}`),
  getAnalyses: (id: number) => api.get<ResumeAnalysis[]>(`/resumes/${id}/analyses`),
  delete: (id: number) => api.delete(`/resumes/${id}`),
};

export const voiceApi = {
  start: (data: { job_role: string; target_company?: string; interview_category: string; difficulty: string; duration_minutes: number; language: string }) =>
    api.post<VoiceInterview>('/voice/start', data),
  sendTurn: (id: number, data: { candidate_speech: string; question_index: number }) =>
    api.post<VoiceTurnResponse>(`/voice/${id}/turn`, data),
  complete: (id: number) =>
    api.post<VoiceInterview>(`/voice/${id}/complete`),
  getHistory: () =>
    api.get<VoiceInterview[]>('/voice/history'),
  getById: (id: number) =>
    api.get<VoiceInterview>(`/voice/${id}`),
};

export const roadmapApi = {
  getLatest: () =>
    api.get<PreparationRoadmap>('/roadmap'),
  generate: (data: { resume_id?: number; target_role?: string }) =>
    api.post<PreparationRoadmap>('/roadmap/generate', data),
};

export const systemApi = {
  getStatus: () => api.get<OllamaStatus>('/system/status'),
  updateModel: (data: { model: string; base_url?: string }) =>
    api.post<OllamaStatus>('/system/model', data),
};

export const dsaApi = {
  getTopics: () => api.get<string[]>('/dsa/topics'),
  getCompanies: () => api.get<DSACompany[]>('/dsa/companies'),
  getCompanySummary: (id: number) => api.get<any>(`/dsa/companies/${id}/summary`),
  getQuestions: (params: {
    company_id?: number;
    topic?: string;
    difficulty?: string;
    status_filter?: string;
    bookmarked_only?: boolean;
    source_type?: string;
    search?: string;
    sort_by?: string;
    page?: number;
    page_size?: number;
  }) => api.get<DSAQuestionListResponse>('/dsa/questions', { params }),
  getQuestionDetail: (id: number) => api.get<DSAQuestion>(`/dsa/questions/${id}`),
  updateProgress: (id: number, data: { status: string; user_notes?: string; user_code?: string }) =>
    api.post<{ message: string; status: string; attempts: number }>(`/dsa/questions/${id}/progress`, data),
  toggleBookmark: (id: number) => api.post<{ bookmarked: boolean }>(`/dsa/questions/${id}/bookmark`),
  generateQuestion: (data: {
    company_name: string;
    topic: string;
    difficulty?: string;
    experience_level?: string;
    focus_area?: string;
  }) => api.post<DSAQuestion>('/dsa/ai/generate', data),
  getHint: (data: { question_id: number; hint_level: number; candidate_thoughts?: string }) =>
    api.post<DSAHintResponse>('/dsa/ai/hint', data),
  analyzeSolution: (data: { question_id: number; code_or_approach: string; language?: string }) =>
    api.post<DSAAnalyzeResponse>('/dsa/ai/analyze-solution', data),
  importDataset: () => api.post<any>('/dsa/admin/import'),
};

export default api;
