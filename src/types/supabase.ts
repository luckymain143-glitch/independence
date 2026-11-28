export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type OpportunityCategoryPg =
  | 'dealership'
  | 'cf_agency'
  | 'super_stockist'
  | 'distributorship';

export type ApplicationStatusPg =
  | 'Application Submitted'
  | 'Initial Screening'
  | 'Under Verification'
  | 'Documents Pending'
  | 'Business Evaluation'
  | 'Territory Availability Check'
  | 'Management Review'
  | 'Approved'
  | 'Rejected';

export type ProductStatusPg = 'published' | 'draft' | 'archived';
export type TerritoryStatusPg = 'open' | 'closed' | 'allocated';
export type EnquiryStatusPg = 'new' | 'in_progress' | 'resolved';
export type AdminRolePg =
  | 'super_admin'
  | 'operations_admin'
  | 'territory_manager'
  | 'reviewer';

export interface Database {
  public: {
    Tables: {
      admins: {
        Row: {
          id: string;
          auth_user_id: string | null;
          firebase_uid: string | null;
          email: string;
          display_name: string;
          role: AdminRolePg;
          active: boolean;
          permissions: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          auth_user_id?: string | null;
          firebase_uid?: string | null;
          email: string;
          display_name: string;
          role?: AdminRolePg;
          active?: boolean;
          permissions?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auth_user_id?: string | null;
          firebase_uid?: string | null;
          email?: string;
          display_name?: string;
          role?: AdminRolePg;
          active?: boolean;
          permissions?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      website_settings: {
        Row: {
          id: string;
          company_name: string;
          tagline: string;
          hero_heading: string;
          hero_subheading: string;
          hero_banner_url: string;
          about_intro: string;
          vision: string;
          mission: string;
          objectives: string;
          quality_commitment: string;
          distribution_strategy: string;
          contact_email: string;
          contact_phone: string;
          whatsapp_number: string;
          office_address: string;
          faqs: Json;
          updated_at: string;
        };
        Insert: {
          id: string;
          company_name: string;
          tagline: string;
          hero_heading: string;
          hero_subheading: string;
          hero_banner_url?: string;
          about_intro?: string;
          vision?: string;
          mission?: string;
          objectives?: string;
          quality_commitment?: string;
          distribution_strategy?: string;
          contact_email?: string;
          contact_phone?: string;
          whatsapp_number?: string;
          office_address?: string;
          faqs?: Json;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['website_settings']['Insert']>;
        Relationships: [];
      };
      product_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          image_url: string;
          sort_order: number;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          slug: string;
          description?: string;
          image_url?: string;
          sort_order?: number;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['product_categories']['Insert']>;
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          name: string;
          category_id: string;
          category_name: string;
          description: string;
          product_info: string;
          pack_sizes: string;
          image_url: string;
          status: ProductStatusPg;
          featured: boolean;
          is_sample: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          category_id: string;
          category_name: string;
          description: string;
          product_info?: string;
          pack_sizes?: string;
          image_url?: string;
          status?: ProductStatusPg;
          featured?: boolean;
          is_sample?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'product_categories';
            referencedColumns: ['id'];
          },
        ];
      };
      investment_settings: {
        Row: {
          opportunity_type: OpportunityCategoryPg;
          title: string;
          summary: string;
          initial_investment: string;
          security_deposit: string;
          initial_stock: string;
          infrastructure: string;
          warehouse: string;
          transportation: string;
          other_charges: string;
          terms_label:
            | 'Estimated Indicative Range'
            | 'Approved Commercial Terms'
            | 'Subject to Territory Assessment';
          disclaimer: string;
          eligibility_points: Json;
          required_documents: Json;
          updated_at: string;
        };
        Insert: {
          opportunity_type: OpportunityCategoryPg;
          title: string;
          summary: string;
          initial_investment?: string;
          security_deposit?: string;
          initial_stock?: string;
          infrastructure?: string;
          warehouse?: string;
          transportation?: string;
          other_charges?: string;
          terms_label:
            | 'Estimated Indicative Range'
            | 'Approved Commercial Terms'
            | 'Subject to Territory Assessment';
          disclaimer: string;
          eligibility_points?: Json;
          required_documents?: Json;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['investment_settings']['Insert']>;
        Relationships: [];
      };
      states_uts: {
        Row: {
          code: string;
          name: string;
          region_type: 'State' | 'Union Territory';
        };
        Insert: {
          code: string;
          name: string;
          region_type: 'State' | 'Union Territory';
        };
        Update: Partial<Database['public']['Tables']['states_uts']['Insert']>;
        Relationships: [];
      };
      territories: {
        Row: {
          id: string;
          state: string;
          state_type: 'State' | 'Union Territory';
          district: string;
          city: string;
          pin_code: string;
          status: TerritoryStatusPg;
          available_categories: Json;
          allocated_partner: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          state: string;
          state_type: 'State' | 'Union Territory';
          district: string;
          city: string;
          pin_code: string;
          status?: TerritoryStatusPg;
          available_categories?: Json;
          allocated_partner?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['territories']['Insert']>;
        Relationships: [];
      };
      applications: {
        Row: {
          id: string;
          application_ref_id: string;
          category: OpportunityCategoryPg;
          applicant_name: string;
          mobile: string;
          email: string;
          state: string;
          district: string;
          city: string;
          pin_code: string;
          preferred_territory: string;
          business_details: Json;
          status: ApplicationStatusPg;
          internal_remarks: string;
          public_remarks: string;
          pending_documents: Json;
          document_count: number;
          tracking_key: string;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          application_ref_id: string;
          category: OpportunityCategoryPg;
          applicant_name: string;
          mobile: string;
          email: string;
          state: string;
          district: string;
          city: string;
          pin_code: string;
          preferred_territory: string;
          business_details?: Json;
          status?: ApplicationStatusPg;
          internal_remarks?: string;
          public_remarks?: string;
          pending_documents?: Json;
          document_count?: number;
          tracking_key: string;
          submitted_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['applications']['Insert']>;
        Relationships: [];
      };
      application_documents: {
        Row: {
          id: string;
          application_id: string;
          doc_type: string;
          file_name: string;
          mime_type: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
          file_size: number;
          storage_provider: 'supabase_storage' | 'postgres_private_vault';
          storage_path: string;
          data_url: string;
          verified: boolean;
          uploaded_at: string;
        };
        Insert: {
          id: string;
          application_id: string;
          doc_type: string;
          file_name: string;
          mime_type: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
          file_size: number;
          storage_provider: 'supabase_storage' | 'postgres_private_vault';
          storage_path?: string;
          data_url?: string;
          verified?: boolean;
          uploaded_at?: string;
        };
        Update: Partial<Database['public']['Tables']['application_documents']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'application_documents_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
        ];
      };
      application_status_history: {
        Row: {
          id: string;
          application_id: string;
          status: ApplicationStatusPg;
          remark: string;
          changed_by: string;
          changed_at: string;
        };
        Insert: {
          id: string;
          application_id: string;
          status: ApplicationStatusPg;
          remark?: string;
          changed_by: string;
          changed_at?: string;
        };
        Update: Partial<Database['public']['Tables']['application_status_history']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'application_status_history_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: false;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
        ];
      };
      tracking_records: {
        Row: {
          tracking_key: string;
          application_id: string;
          application_ref_id: string;
          category: OpportunityCategoryPg;
          state: string;
          district: string;
          status: ApplicationStatusPg;
          public_remarks: string;
          pending_documents: Json;
          timeline: Json;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          tracking_key: string;
          application_id: string;
          application_ref_id: string;
          category: OpportunityCategoryPg;
          state: string;
          district: string;
          status: ApplicationStatusPg;
          public_remarks?: string;
          pending_documents?: Json;
          timeline?: Json;
          submitted_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['tracking_records']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'tracking_records_application_id_fkey';
            columns: ['application_id'];
            isOneToOne: true;
            referencedRelation: 'applications';
            referencedColumns: ['id'];
          },
        ];
      };
      enquiries: {
        Row: {
          id: string;
          name: string;
          mobile: string;
          email: string;
          enquiry_type:
            | 'Business Enquiry'
            | 'Franchise Enquiry'
            | 'Dealership Support'
            | 'C&F Support'
            | 'Distributor Support'
            | 'General Support';
          state: string;
          message: string;
          status: EnquiryStatusPg;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          mobile: string;
          email: string;
          enquiry_type:
            | 'Business Enquiry'
            | 'Franchise Enquiry'
            | 'Dealership Support'
            | 'C&F Support'
            | 'Distributor Support'
            | 'General Support';
          state?: string;
          message: string;
          status?: EnquiryStatusPg;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['enquiries']['Insert']>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          channel: 'email' | 'sms' | 'whatsapp';
          recipient_masked: string;
          event_type: string;
          application_ref_id: string;
          status: 'sent' | 'not_configured' | 'failed';
          detail: string;
          created_at: string;
        };
        Insert: {
          id: string;
          channel: 'email' | 'sms' | 'whatsapp';
          recipient_masked: string;
          event_type: string;
          application_ref_id?: string;
          status: 'sent' | 'not_configured' | 'failed';
          detail?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_email: string;
          action: string;
          target_type: string;
          target_id: string;
          summary: string;
          created_at: string;
        };
        Insert: {
          id: string;
          actor_email: string;
          action: string;
          target_type: string;
          target_id: string;
          summary: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['audit_logs']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      opportunity_category: OpportunityCategoryPg;
      application_status: ApplicationStatusPg;
      product_status: ProductStatusPg;
      territory_status: TerritoryStatusPg;
      enquiry_status: EnquiryStatusPg;
      admin_role: AdminRolePg;
    };
    CompositeTypes: Record<string, never>;
  };
}
