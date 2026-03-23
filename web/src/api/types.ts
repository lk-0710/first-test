export type UserRole = 'student' | 'teacher' | 'staff' | 'admin';

export interface User {
  id: number;
  login_username: string | null;
  student_no: string;
  email: string | null;
  display_name: string;
  organization: string;
  role: UserRole;
  created_at?: string;
}

export interface QuestionListItem {
  id: number;
  code: string;
  title: string;
  difficulty: string;
  category: string;
  created_at?: string;
}

export interface QuestionDetail extends QuestionListItem {
  description: string;
  requirements: string;
  starter_code: string;
}

export interface SubmissionRow {
  id: number;
  code: string;
  status: string;
  message: string | null;
  created_at: string;
}
