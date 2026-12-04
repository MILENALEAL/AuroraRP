export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      application_reviews: {
        Row: {
          application_id: string
          applicant_character: string | null
          applicant_discord_id: string | null
          applicant_user_id: string | null
          created_at: string
          decision: Database["public"]["Enums"]["application_status"]
          id: string
          previous_status: Database["public"]["Enums"]["application_status"] | null
          response: string | null
          reviewer_discord_id: string | null
          reviewer_name: string | null
          reviewer_user_id: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          applicant_character?: string | null
          applicant_discord_id?: string | null
          applicant_user_id?: string | null
          created_at?: string
          decision: Database["public"]["Enums"]["application_status"]
          id?: string
          previous_status?: Database["public"]["Enums"]["application_status"] | null
          response?: string | null
          reviewer_discord_id?: string | null
          reviewer_name?: string | null
          reviewer_user_id: string
        }
        Update: {
          application_id?: string
          applicant_character?: string | null
          applicant_discord_id?: string | null
          applicant_user_id?: string | null
          created_at?: string
          decision?: Database["public"]["Enums"]["application_status"]
          id?: string
          previous_status?: Database["public"]["Enums"]["application_status"] | null
          response?: string | null
          reviewer_discord_id?: string | null
          reviewer_name?: string | null
          reviewer_user_id?: string
        }
        Relationships: []
      }
      staff_members: {
        Row: {
          created_at: string
          discord_id: string
          email: string | null
          id: string
          name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discord_id: string
          email?: string | null
          id?: string
          name: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string | null
        }
        Update: {
          created_at?: string
          discord_id?: string
          email?: string | null
          id?: string
          name?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whitelist_applications: {
        Row: {
          adult_confirmed: boolean
          applicant_discord_id: string | null
          applicant_user_id: string | null
          character_age: number
          character_lore: string
          character_name: string
          created_at: string
          discord_username: string
          house_preference_1: string
          house_preference_2: string
          id: string
          real_age: number
          real_name: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewed_by_name: string | null
          staff_response: string | null
          status: Database["public"]["Enums"]["application_status"]
        }
        ComputedFields: never
        Insert: {
          adult_confirmed: boolean
          applicant_discord_id?: string | null
          applicant_user_id?: string | null
          character_age: number
          character_lore: string
          character_name: string
          created_at?: string
          discord_username: string
          house_preference_1: string
          house_preference_2: string
          id?: string
          real_age: number
          real_name: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewed_by_name?: string | null
          staff_response?: string | null
          status?: Database["public"]["Enums"]["application_status"]
        }
        Update: {
          adult_confirmed?: boolean
          applicant_discord_id?: string | null
          applicant_user_id?: string | null
          character_age?: number
          character_lore?: string
          character_name?: string
          created_at?: string
          discord_username?: string
          house_preference_1?: string
          house_preference_2?: string
          id?: string
          real_age?: number
          real_name?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewed_by_name?: string | null
          staff_response?: string | null
          status?: Database["public"]["Enums"]["application_status"]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_application: {
        Args: { _discord: string; _id: string }
        Returns: {
          character_name: string
          reviewed_at: string
          staff_response: string
          status: Database["public"]["Enums"]["application_status"]
        }[]
      }
      sync_staff_role: {
        Args: never
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "staff"
      application_status: "pending" | "approved" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "staff"],
      application_status: ["pending", "approved", "rejected"],
    },
  },
} as const
