// Tipos do schema "comercial" no formato do `supabase gen types`.
// Regenerar depois de mudar o banco: npm run gen:types
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13" };
  comercial: {
    Tables: {
      interactions: {
        Row: {
          id: string;
          lead_id: string;
          type: string;
          content: string;
          occurred_at: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          type: string;
          content: string;
          occurred_at?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          lead_id?: string;
          type?: string;
          content?: string;
          occurred_at?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "interactions_lead_id_fkey"; columns: ["lead_id"]; isOneToOne: false; referencedRelation: "leads"; referencedColumns: ["id"] },
        ];
      };
      leads: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          business_name: string | null;
          whatsapp: string | null;
          email: string | null;
          instagram: string | null;
          city_region: string | null;
          address: string | null;
          website_url: string | null;
          has_own_site: boolean | null;
          preview_url: string | null;
          product_id: string | null;
          segment: string | null;
          plan_id: string | null;
          score: number;
          fit_reasons: string[];
          temperature: string | null;
          source: string;
          google_place_id: string | null;
          google_maps_url: string | null;
          google_rating: number | null;
          google_reviews: number | null;
          google_category: string | null;
          stage_id: string;
          stage_changed_at: string;
          furthest_position: number;
          lost_reason: string | null;
          first_contact_at: string | null;
          last_action_at: string | null;
          meeting_at: string | null;
          trial_started_at: string | null;
          trial_ends_at: string | null;
          won_at: string | null;
          lost_at: string | null;
          next_action: string | null;
          next_action_at: string | null;
          response_test_sent_at: string | null;
          response_test_replied_at: string | null;
          discovery: Json;
          checklist: Json;
          setup_value: number | null;
          monthly_value: number | null;
          gestao_cliente_id: string | null;
          gestao_contrato_id: string | null;
          owner_id: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name: string;
          business_name?: string | null;
          whatsapp?: string | null;
          email?: string | null;
          instagram?: string | null;
          city_region?: string | null;
          address?: string | null;
          website_url?: string | null;
          has_own_site?: boolean | null;
          preview_url?: string | null;
          product_id?: string | null;
          segment?: string | null;
          plan_id?: string | null;
          score?: number;
          fit_reasons?: string[];
          source?: string;
          google_place_id?: string | null;
          google_maps_url?: string | null;
          google_rating?: number | null;
          google_reviews?: number | null;
          google_category?: string | null;
          stage_id?: string;
          stage_changed_at?: string;
          furthest_position?: number;
          lost_reason?: string | null;
          first_contact_at?: string | null;
          last_action_at?: string | null;
          meeting_at?: string | null;
          trial_started_at?: string | null;
          trial_ends_at?: string | null;
          won_at?: string | null;
          lost_at?: string | null;
          next_action?: string | null;
          next_action_at?: string | null;
          response_test_sent_at?: string | null;
          response_test_replied_at?: string | null;
          discovery?: Json;
          checklist?: Json;
          setup_value?: number | null;
          monthly_value?: number | null;
          gestao_cliente_id?: string | null;
          gestao_contrato_id?: string | null;
          owner_id?: string | null;
          temperature?: never;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name?: string;
          business_name?: string | null;
          whatsapp?: string | null;
          email?: string | null;
          instagram?: string | null;
          city_region?: string | null;
          address?: string | null;
          website_url?: string | null;
          has_own_site?: boolean | null;
          preview_url?: string | null;
          product_id?: string | null;
          segment?: string | null;
          plan_id?: string | null;
          score?: number;
          fit_reasons?: string[];
          source?: string;
          google_place_id?: string | null;
          google_maps_url?: string | null;
          google_rating?: number | null;
          google_reviews?: number | null;
          google_category?: string | null;
          stage_id?: string;
          stage_changed_at?: string;
          furthest_position?: number;
          lost_reason?: string | null;
          first_contact_at?: string | null;
          last_action_at?: string | null;
          meeting_at?: string | null;
          trial_started_at?: string | null;
          trial_ends_at?: string | null;
          won_at?: string | null;
          lost_at?: string | null;
          next_action?: string | null;
          next_action_at?: string | null;
          response_test_sent_at?: string | null;
          response_test_replied_at?: string | null;
          discovery?: Json;
          checklist?: Json;
          setup_value?: number | null;
          monthly_value?: number | null;
          gestao_cliente_id?: string | null;
          gestao_contrato_id?: string | null;
          owner_id?: string | null;
          temperature?: never;
        };
        Relationships: [
          { foreignKeyName: "leads_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] },
          { foreignKeyName: "leads_plan_id_fkey"; columns: ["plan_id"]; isOneToOne: false; referencedRelation: "plans"; referencedColumns: ["id"] },
          { foreignKeyName: "leads_stage_id_fkey"; columns: ["stage_id"]; isOneToOne: false; referencedRelation: "pipeline_stages"; referencedColumns: ["id"] },
        ];
      };
      message_templates: {
        Row: {
          id: string;
          slug: string;
          name: string;
          body: string;
          product_id: string | null;
          segment: string | null;
          stage_id: string | null;
          position: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          body: string;
          product_id?: string | null;
          segment?: string | null;
          stage_id?: string | null;
          position?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          body?: string;
          product_id?: string | null;
          segment?: string | null;
          stage_id?: string | null;
          position?: number;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: "message_templates_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] },
        ];
      };
      pipeline_stages: {
        Row: {
          id: string;
          name: string;
          position: number;
          kind: string;
        };
        Insert: {
          id: string;
          name: string;
          position: number;
          kind?: string;
        };
        Update: {
          id?: string;
          name?: string;
          position?: number;
          kind?: string;
        };
        Relationships: [];
      };
      plans: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          setup_value: number;
          monthly_value: number;
          limits: string | null;
          ideal_for: string | null;
          position: number;
          active: boolean;
        };
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          setup_value?: number;
          monthly_value?: number;
          limits?: string | null;
          ideal_for?: string | null;
          position?: number;
          active?: boolean;
        };
        Update: {
          id?: string;
          product_id?: string;
          name?: string;
          setup_value?: number;
          monthly_value?: number;
          limits?: string | null;
          ideal_for?: string | null;
          position?: number;
          active?: boolean;
        };
        Relationships: [
          { foreignKeyName: "plans_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] },
        ];
      };
      products: {
        Row: {
          id: string;
          name: string;
          tagline: string | null;
          color: string;
          icon: string;
          sistema_id: string | null;
          position: number;
          active: boolean;
        };
        Insert: {
          id: string;
          name: string;
          tagline?: string | null;
          color?: string;
          icon?: string;
          sistema_id?: string | null;
          position?: number;
          active?: boolean;
        };
        Update: {
          id?: string;
          name?: string;
          tagline?: string | null;
          color?: string;
          icon?: string;
          sistema_id?: string | null;
          position?: number;
          active?: boolean;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          id: boolean;
          gestao_owner_id: string | null;
          updated_at: string;
        };
        Insert: {
          id?: boolean;
          gestao_owner_id?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: boolean;
          gestao_owner_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      stage_history: {
        Row: {
          id: number;
          lead_id: string;
          from_stage: string | null;
          to_stage: string;
          changed_at: string;
          changed_by: string | null;
        };
        Insert: {
          id?: number;
          lead_id: string;
          from_stage?: string | null;
          to_stage: string;
          changed_at?: string;
          changed_by?: string | null;
        };
        Update: {
          id?: number;
          lead_id?: string;
          from_stage?: string | null;
          to_stage?: string;
          changed_at?: string;
          changed_by?: string | null;
        };
        Relationships: [
          { foreignKeyName: "stage_history_lead_id_fkey"; columns: ["lead_id"]; isOneToOne: false; referencedRelation: "leads"; referencedColumns: ["id"] },
        ];
      };
      team_members: {
        Row: {
          user_id: string;
          role: string;
          display_name: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          role?: string;
          display_name: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          role?: string;
          display_name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_member: { Args: never; Returns: boolean };
      is_admin: { Args: never; Returns: boolean };
      close_deal: {
        Args: { p_lead_id: string; p_plan_id: string | null; p_setup_value: number; p_monthly_value: number; p_setup_paid?: boolean };
        Returns: Json;
      };
      dashboard_metrics: { Args: { p_from: string; p_to: string; p_owner?: string | null }; Returns: Json };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type Schema = Database["comercial"];
export type Tables<T extends keyof Schema["Tables"]> = Schema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Schema["Tables"]> = Schema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Schema["Tables"]> = Schema["Tables"][T]["Update"];
