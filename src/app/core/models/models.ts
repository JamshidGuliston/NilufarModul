export interface Module {
  id: string;
  teacher: string;
  teacher_name: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  order_index: number;
  is_sequential: boolean;
  is_published: boolean;
  lessons_count: number;
  created_at: string;
  updated_at: string;
}

export interface Lesson {
  id: string;
  module: string;
  parent: string | null;
  title: string;
  description: string | null;
  order_index: number;
  is_sequential: boolean;
  required_completion_percent: number;
  is_published: boolean;
  assignments_count: number;
  children_count: number;
  has_children: boolean;
  created_at: string;
  updated_at: string;
}

export interface AssignmentType {
  id: string;
  name: string;
  description: string;
  config_schema: any;
  grader_type: 'auto' | 'ai' | 'teacher' | 'peer' | 'self' | 'none';
  teacher?: string | null;
}

export interface Assignment {
  id: string;
  lesson: string;
  assignment_type: AssignmentType;
  title: string;
  description: string | null;
  total_points: number;
  time_limit: number | null;
  attempts_allowed: number;
  order_index: number;
  is_published: boolean;
  questions_count: number;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  assignment: string;
  part: string | null;
  question_text: string;
  question_data: any;
  correct_answer: any;
  points: number;
  order_index: number;
  explanation: string;
}

export interface AssignmentPart {
  id: string;
  assignment: string;
  title: string;
  instructions: string | null;
  order_index: number;
  assignment_type: string | null;
  questions_count: number;
}

export interface AssignmentPartDetail {
  id: string;
  assignment: string;
  title: string;
  instructions: string | null;
  order_index: number;
  assignment_type: string | null;
  assignment_type_detail: AssignmentType | null;
  questions: Question[];
}

export interface AssignmentDetail extends Assignment {
  parts: AssignmentPartDetail[];
  questions: Question[]; // partga biriktirilmagan savollar
}

export interface Enrollment {
  id: string;
  student: string;
  student_name: string;
  module: string;
  module_title: string;
  enrolled_at: string;
  completed_at: string | null;
  progress_percent: number;
}

export interface LessonProgress {
  id: string;
  student: string;
  lesson: string;
  lesson_title: string;
  is_unlocked: boolean;
  started_at: string | null;
  completed_at: string | null;
  completion_percent: number;
}

export interface AssignmentAttempt {
  id: string;
  student: string;
  student_name: string;
  assignment: string;
  assignment_title: string;
  attempt_number: number;
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  max_score: number;
  percentage: number | null;
  is_passed: boolean | null;
}

export interface QuestionAnswer {
  id: string;
  attempt: string;
  question: string;
  answer_data: any;
  is_correct: boolean | null;
  points_earned: number;
  score_breakdown: any;
  feedback: string | null;
  answered_at: string;
}

export interface DiscussionMessage {
  id: string;
  question: string;
  student: string;
  student_name: string;
  student_avatar: string | null;
  sender_type: 'student' | 'teacher';
  message: string;
  created_at: string;
}
