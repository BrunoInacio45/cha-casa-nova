/**
 * Tipos do banco, mantidos à mão para refletir supabase/migrations.
 * Para regenerar a partir do seu projeto:
 *   npx supabase gen types typescript --project-id <ID> --schema public > src/types/database.ts
 * (a CLI do Supabase exige login: veja o README).
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      categories: Table<
        { id: string; name: string; created_at: string },
        { name: string; id?: string }
      >;
      products: Table<
        {
          id: string; name: string; description: string; category_id: string;
          image_url: string | null; active: boolean; created_at: string; updated_at: string;
          estimated_price: number | null;
        }
      >;
      store_links: Table<
        {
          id: string; product_id: string; store_name: string; url: string;
          position: number; created_at: string;
        }
      >;
      guests: Table<{
        id: string; full_name: string; phone: string; private_token_hash: string;
        created_at: string; updated_at: string;
      }>;
      reservations: Table<{
        id: string; product_id: string; guest_id: string; status: 'active' | 'canceled';
        created_at: string; canceled_at: string | null;
      }>;
      rsvps: Table<{
        id: string; guest_id: string; status: 'confirmed' | 'canceled'; confirmed_at: string;
        created_at: string; updated_at: string; canceled_at: string | null;
      }>;
      companions: Table<{
        id: string; rsvp_id: string; name: string; position: number; created_at: string;
      }>;
      event_settings: Table<{
        id: number; pix_key: string | null; pix_qr_code_url: string | null; updated_at: string;
      }>;
      admins: Table<{ user_id: string; created_at: string }>;
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      register_guest: { Args: { p_token: string; p_full_name: string; p_phone: string }; Returns: Json };
      get_my_profile: { Args: { p_token: string }; Returns: Json };
      list_gifts: {
        Args: { p_token?: string };
        Returns: {
          id: string; name: string; description: string; image_url: string | null;
          category_id: string; category_name: string; created_at: string; stores: Json;
          is_reserved: boolean; is_mine: boolean; estimated_price: number | null;
        }[];
      };
      list_my_gifts: {
        Args: { p_token: string };
        Returns: {
          reservation_id: string; product_id: string; name: string; description: string;
          image_url: string | null; category_name: string; stores: Json; reserved_at: string;
        }[];
      };
      reserve_gift: { Args: { p_token: string; p_product_id: string }; Returns: Json };
      cancel_reservation: { Args: { p_token: string; p_reservation_id: string }; Returns: Json };
      save_rsvp: { Args: { p_token: string; p_companions?: string[] }; Returns: Json };
      cancel_rsvp: { Args: { p_token: string }; Returns: Json };
      admin_dashboard_stats: { Args: Record<string, never>; Returns: Json };
      admin_list_rsvps: {
        Args: Record<string, never>;
        Returns: {
          rsvp_id: string; guest_name: string; phone: string; companions: string[];
          total_people: number; confirmed_at: string;
        }[];
      };
      admin_list_gift_status: {
        Args: Record<string, never>;
        Returns: {
          product_id: string; product_name: string; category_name: string; active: boolean;
          status: string;
          reserved_at: string | null;
        }[];
      };
      admin_save_product: {
        Args: {
          p_id: string | null; p_name: string; p_description: string; p_category_id: string;
          p_image_url: string | null; p_active: boolean; p_stores: Json;
          p_estimated_price?: number | null;
        };
        Returns: string;
      };
      admin_delete_product: { Args: { p_id: string }; Returns: string };
      admin_cancel_reservation: { Args: { p_product_id: string }; Returns: string };
      admin_cancel_rsvp: { Args: { p_rsvp_id: string }; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
