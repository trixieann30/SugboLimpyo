export type ReportType = "garbage_pile" | "clogged_drain" | "blocked_creek";
export type ReportStatus = "submitted" | "in_progress" | "cleaned";

export type BarangayRow = {
  id: string;
  name: string;
  city: string;
  created_at: string;
};

export type ReportRow = {
  id: string;
  code: string;
  type: ReportType;
  note: string | null;
  reporter_name: string | null;
  reporter_contact: string | null;
  lat: number;
  lng: number;
  photo_url: string;
  status: ReportStatus;
  created_at: string;
  in_progress_at: string | null;
  cleaned_at: string | null;
  after_photo_url: string | null;
  barangay_id: string;
};

export type TrackedReport = Pick<
  ReportRow,
  | "code"
  | "type"
  | "note"
  | "lat"
  | "lng"
  | "photo_url"
  | "status"
  | "created_at"
  | "in_progress_at"
  | "cleaned_at"
  | "after_photo_url"
>;

export type PublicReport = Pick<
  ReportRow,
  "id" | "type" | "status" | "lat" | "lng" | "created_at"
>;

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: { id: string; barangay_id: string; created_at: string };
        Insert: { id: string; barangay_id: string; created_at?: string };
        Update: { id?: string; barangay_id?: string; created_at?: string };
        Relationships: [];
      };
      barangays: {
        Row: BarangayRow;
        Insert: { id?: string; name: string; city?: string; created_at?: string };
        Update: { id?: string; name?: string; city?: string; created_at?: string };
        Relationships: [];
      };
      reports: {
        Row: ReportRow;
        Insert: Omit<ReportRow, "code" | "created_at" | "in_progress_at" | "cleaned_at" | "after_photo_url"> & {
          code?: string;
          created_at?: string;
          in_progress_at?: string | null;
          cleaned_at?: string | null;
          after_photo_url?: string | null;
        };
        Update: Partial<ReportRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_public_reports: { Args: Record<string, never>; Returns: PublicReport[] };
      get_report_by_code: { Args: { p_code: string }; Returns: TrackedReport[] };
      is_barangay_admin: { Args: { target_barangay_id: string }; Returns: boolean };
      submit_report: {
        Args: {
          p_id: string;
          p_type: ReportType;
          p_note: string | null;
          p_reporter_name: string | null;
          p_reporter_contact: string | null;
          p_lat: number;
          p_lng: number;
          p_photo_url: string;
          p_barangay_id: string;
        };
        Returns: string;
      };
    };
    Enums: {
      report_type: ReportType;
      report_status: ReportStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
