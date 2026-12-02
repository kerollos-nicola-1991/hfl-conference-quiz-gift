export interface QuizQuestion {
  id: string;
  product_name: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation?: string;
  sort_order: number;
  is_active: boolean;
}

export interface DoctorInfo {
  doctor_name: string;
  phone: string;
  clinic_address: string;
  hospital_address: string;
}

export interface QuizSubmission extends DoctorInfo {
  id: string;
  conference_name: string;
  score: number;
  total_questions: number;
  answers: Array<{
    question_id: string;
    selected_index: number;
    correct_index: number;
    is_correct: boolean;
  }>;
  raffle_code: string;
  is_winner: boolean;
  created_at: string;
}

export interface AppSettings {
  conference_name: string;
  conference_topic: string;
  conference_logo: string;
}
