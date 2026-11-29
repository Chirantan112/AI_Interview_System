import axios from 'axios';
import {
  User, UserPreference, Question, GeneratedQuestionItem,
  PracticeSession, Answer, Note, DashboardStats,
  ProgressOverview, OllamaStatus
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

export const systemApi = {
  getStatus: () => api.get<OllamaStatus>('/system/status'),
  updateModel: (data: { model: string; base_url?: string }) =>
    api.post<OllamaStatus>('/system/model', data),
};

export default api;
