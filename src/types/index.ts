export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'user';
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: 'active' | 'completed' | 'archived';
  owner_id: string;
  created_at: string;
}

export interface Consultation {
  id: string;
  patient_name: string;
  symptoms: string;
  diagnosis: string | null;
  prescription: string | null;
  status: 'pending' | 'completed' | 'cancelled';
  doctor_id: string;
  created_at: string;
}
