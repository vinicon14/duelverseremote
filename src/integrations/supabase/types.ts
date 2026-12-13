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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      advertisements: {
        Row: {
          content: string
          created_at: string
          expires_at: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string
          placement: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url: string
          placement?: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string
          placement?: string
          title?: string
        }
        Relationships: []
      }
      battle_pass_levels: {
        Row: {
          created_at: string
          id: string
          level: number
          season_id: string
          updated_at: string
          wins_required: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          level: number
          season_id: string
          updated_at?: string
          wins_required?: number
        }
        Update: {
          created_at?: string
          id?: string
          level?: number
          season_id?: string
          updated_at?: string
          wins_required?: number
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_levels_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass_missions: {
        Row: {
          created_at: string
          goal: number
          id: string
          is_active: boolean
          metric: string
          reward_duelcoins: number
          scope: string
          season_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal?: number
          id?: string
          is_active?: boolean
          metric: string
          reward_duelcoins?: number
          scope: string
          season_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          goal?: number
          id?: string
          is_active?: boolean
          metric?: string
          reward_duelcoins?: number
          scope?: string
          season_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_missions_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass_purchases: {
        Row: {
          created_at: string
          id: string
          price_duelcoins: number
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          price_duelcoins?: number
          season_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          price_duelcoins?: number
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_purchases_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass_reward_claims: {
        Row: {
          claimed_at: string
          id: string
          reward_id: string
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          reward_id: string
          season_id: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          reward_id?: string
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_reward_claims_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_pass_reward_claims_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass_rewards: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          level: number
          metadata: NonNullable<Json>
          reward_type: string
          season_id: string
          title: string
          track: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          level: number
          metadata?: NonNullable<Json>
          reward_type?: string
          season_id: string
          title: string
          track: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          level?: number
          metadata?: NonNullable<Json>
          reward_type?: string
          season_id?: string
          title?: string
          track?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_rewards_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass_seasons: {
        Row: {
          count_tournament_wins: boolean
          created_at: string
          ends_at: string
          id: string
          is_active: boolean
          max_levels: number
          name: string
          pro_price_duelcoins: number
          season_number: number
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          count_tournament_wins?: boolean
          created_at?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          max_levels?: number
          name: string
          pro_price_duelcoins?: number
          season_number: number
          starts_at?: string
          updated_at?: string
        }
        Update: {
          count_tournament_wins?: boolean
          created_at?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          max_levels?: number
          name?: string
          pro_price_duelcoins?: number
          season_number?: number
          starts_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      battle_pass_user_missions: {
        Row: {
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          id: string
          mission_id: string
          period_key: string
          progress: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          mission_id: string
          period_key: string
          progress?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          mission_id?: string
          period_key?: string
          progress?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_user_missions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_missions"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass_user_progress: {
        Row: {
          created_at: string
          duels_played: number
          id: string
          level: number
          season_id: string
          tournament_wins: number
          updated_at: string
          user_id: string
          wins: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duels_played?: number
          id?: string
          level?: number
          season_id: string
          tournament_wins?: number
          updated_at?: string
          user_id: string
          wins?: number
        }
        Update: {
          created_at?: string
          duels_played?: number
          id?: string
          level?: number
          season_id?: string
          tournament_wins?: number
          updated_at?: string
          user_id?: string
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_user_progress_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass_win_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          season_id: string
          source: string
          source_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          season_id: string
          source: string
          source_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          season_id?: string
          source?: string
          source_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_pass_win_events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          created_at: string
          duel_id: string
          id: string
          message: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duel_id: string
          id?: string
          message: string
          user_id: string
        }
        Update: {
          created_at?: string
          duel_id?: string
          id?: string
          message?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      discord_links: {
        Row: {
          access_token: string | null
          discord_avatar_url: string | null
          discord_email: string | null
          discord_global_name: string | null
          discord_id: string
          discord_username: string
          id: string
          linked_at: string
          refresh_token: string | null
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          discord_avatar_url?: string | null
          discord_email?: string | null
          discord_global_name?: string | null
          discord_id: string
          discord_username: string
          id?: string
          linked_at?: string
          refresh_token?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string | null
          discord_avatar_url?: string | null
          discord_email?: string | null
          discord_global_name?: string | null
          discord_id?: string
          discord_username?: string
          id?: string
          linked_at?: string
          refresh_token?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      discord_voice_participants: {
        Row: {
          discord_avatar_url: string | null
          discord_user_id: string
          discord_username: string
          duelverse_user_id: string | null
          duelverse_username: string | null
          id: string
          joined_at: string
          left_at: string | null
          voice_room_id: string
        }
        ComputedFields: never
        Insert: {
          discord_avatar_url?: string | null
          discord_user_id: string
          discord_username: string
          duelverse_user_id?: string | null
          duelverse_username?: string | null
          id?: string
          joined_at?: string
          left_at?: string | null
          voice_room_id: string
        }
        Update: {
          discord_avatar_url?: string | null
          discord_user_id?: string
          discord_username?: string
          duelverse_user_id?: string | null
          duelverse_username?: string | null
          id?: string
          joined_at?: string
          left_at?: string | null
          voice_room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discord_voice_participants_voice_room_id_fkey"
            columns: ["voice_room_id"]
            isOneToOne: false
            referencedRelation: "discord_voice_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      discord_voice_rooms: {
        Row: {
          channel_id: string
          channel_name: string | null
          closed_at: string | null
          created_at: string
          duel_id: string | null
          guild_id: string
          guild_name: string | null
          id: string
          invite_url: string | null
          is_active: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          channel_name?: string | null
          closed_at?: string | null
          created_at?: string
          duel_id?: string | null
          guild_id: string
          guild_name?: string | null
          id?: string
          invite_url?: string | null
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          channel_id?: string
          channel_name?: string | null
          closed_at?: string | null
          created_at?: string
          duel_id?: string | null
          guild_id?: string
          guild_name?: string | null
          id?: string
          invite_url?: string | null
          is_active?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "discord_voice_rooms_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_coupons: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          discount_percent: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number | null
          times_used: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_percent: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          times_used?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_percent?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          times_used?: number
          updated_at?: string
        }
        Relationships: []
      }
      duel_invites: {
        Row: {
          created_at: string
          duel_id: string
          id: string
          receiver_id: string
          sender_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duel_id: string
          id?: string
          receiver_id: string
          sender_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          duel_id?: string
          id?: string
          receiver_id?: string
          sender_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "duel_invites_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      duel_room_occupants: {
        Row: {
          duel_id: string
          last_seen: string
          role: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          duel_id: string
          last_seen?: string
          role: string
          session_id: string
          user_id: string
        }
        Update: {
          duel_id?: string
          last_seen?: string
          role?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "duel_room_occupants_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      duel_room_secrets: {
        Row: {
          duel_id: string
          password: string
        }
        ComputedFields: never
        Insert: {
          duel_id: string
          password: string
        }
        Update: {
          duel_id?: string
          password?: string
        }
        Relationships: [
          {
            foreignKeyName: "duel_room_secrets_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: true
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      duelcoins_orders: {
        Row: {
          amount_brl: number
          coupon_code: string | null
          created_at: string
          discount_percent: number
          duelcoins_amount: number
          external_order_id: string | null
          external_payment_id: string | null
          id: string
          package_id: string
          paid_at: string | null
          payment_method: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_brl: number
          coupon_code?: string | null
          created_at?: string
          discount_percent?: number
          duelcoins_amount: number
          external_order_id?: string | null
          external_payment_id?: string | null
          id?: string
          package_id: string
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_brl?: number
          coupon_code?: string | null
          created_at?: string
          discount_percent?: number
          duelcoins_amount?: number
          external_order_id?: string | null
          external_payment_id?: string | null
          id?: string
          package_id?: string
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "duelcoins_orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "duelcoins_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duelcoins_orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "duelcoins_orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      duelcoins_packages: {
        Row: {
          checkout_url: string | null
          created_at: string
          description: string | null
          duelcoins_amount: number
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          name: string
          price_brl: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checkout_url?: string | null
          created_at?: string
          description?: string | null
          duelcoins_amount: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name: string
          price_brl: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          checkout_url?: string | null
          created_at?: string
          description?: string | null
          duelcoins_amount?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name?: string
          price_brl?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      duelcoins_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          receiver_id: string | null
          sender_id: string | null
          tournament_id: string | null
          transaction_type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          receiver_id?: string | null
          sender_id?: string | null
          tournament_id?: string | null
          transaction_type: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          receiver_id?: string | null
          sender_id?: string | null
          tournament_id?: string | null
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "duelcoins_transactions_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      friend_requests: {
        Row: {
          created_at: string
          id: string
          receiver_id: string
          sender_id: string
          status: Database["public"]["Enums"]["friend_request_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          receiver_id: string
          sender_id: string
          status?: Database["public"]["Enums"]["friend_request_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          receiver_id?: string
          sender_id?: string
          status?: Database["public"]["Enums"]["friend_request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_requests_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "friend_requests_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "friend_requests_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "friend_requests_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      genesis_card_costs: {
        Row: {
          card_id: string
          card_name: string | null
          created_at: string
          id: string
          points: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          card_name?: string | null
          created_at?: string
          id?: string
          points: number
          updated_at?: string
        }
        Update: {
          card_id?: string
          card_name?: string | null
          created_at?: string
          id?: string
          points?: number
          updated_at?: string
        }
        Relationships: []
      }
      global_chat_messages: {
        Row: {
          created_at: string
          discord_user_id: string | null
          id: string
          language_code: string
          message: string
          source_avatar_url: string | null
          source_type: string
          source_username: string | null
          tcg_type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discord_user_id?: string | null
          id?: string
          language_code?: string
          message: string
          source_avatar_url?: string | null
          source_type?: string
          source_username?: string | null
          tcg_type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          discord_user_id?: string | null
          id?: string
          language_code?: string
          message?: string
          source_avatar_url?: string | null
          source_type?: string
          source_username?: string | null
          tcg_type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      judge_actions: {
        Row: {
          action_type: string
          created_at: string | null
          id: string
          judge_id: string
          match_id: string | null
          notes: string | null
          stream_id: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string | null
          id?: string
          judge_id: string
          match_id?: string | null
          notes?: string | null
          stream_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          id?: string
          judge_id?: string
          match_id?: string | null
          notes?: string | null
          stream_id?: string | null
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "judge_actions_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "judges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "judge_actions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "tournament_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      judge_logs: {
        Row: {
          created_at: string
          id: string
          judge_entered_at: string | null
          judge_id: string | null
          match_id: string
          player_id: string
          resolved_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          judge_entered_at?: string | null
          judge_id?: string | null
          match_id: string
          player_id: string
          resolved_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          judge_entered_at?: string | null
          judge_id?: string | null
          match_id?: string
          player_id?: string
          resolved_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "judge_logs_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      judges: {
        Row: {
          active: boolean | null
          assigned_match_id: string | null
          created_at: string | null
          id: string
          total_matches_judged: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          assigned_match_id?: string | null
          created_at?: string | null
          id?: string
          total_matches_judged?: number | null
          user_id: string
        }
        Update: {
          active?: boolean | null
          assigned_match_id?: string | null
          created_at?: string | null
          id?: string
          total_matches_judged?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "judges_assigned_match_id_fkey"
            columns: ["assigned_match_id"]
            isOneToOne: false
            referencedRelation: "tournament_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      live_duels: {
        Row: {
          bet_amount: number
          closed_reason: string | null
          coin_flip: Json | null
          created_at: string
          creator_id: string
          custom_counters: NonNullable<Json>
          discord_messages: NonNullable<Json>
          duel_mode: string
          duration_minutes: number
          expires_at: string | null
          expiry_warned: boolean
          finalize_conflict_count: number
          finalize_votes: NonNullable<Json>
          finished_at: string | null
          id: string
          is_private: boolean
          is_ranked: boolean
          is_timer_paused: boolean
          max_players: number
          opponent_id: string | null
          password: string | null
          player1_lp: number
          player2_lp: number
          player3_id: string | null
          player3_lp: number
          player4_id: string | null
          player4_lp: number
          remaining_seconds: number | null
          room_name: string | null
          server_format: string
          started_at: string | null
          status: Database["public"]["Enums"]["game_status"]
          tcg_type: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          bet_amount?: number
          closed_reason?: string | null
          coin_flip?: Json | null
          created_at?: string
          creator_id: string
          custom_counters?: NonNullable<Json>
          discord_messages?: NonNullable<Json>
          duel_mode?: string
          duration_minutes?: number
          expires_at?: string | null
          expiry_warned?: boolean
          finalize_conflict_count?: number
          finalize_votes?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          is_private?: boolean
          is_ranked?: boolean
          is_timer_paused?: boolean
          max_players?: number
          opponent_id?: string | null
          password?: string | null
          player1_lp?: number
          player2_lp?: number
          player3_id?: string | null
          player3_lp?: number
          player4_id?: string | null
          player4_lp?: number
          remaining_seconds?: number | null
          room_name?: string | null
          server_format?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["game_status"]
          tcg_type?: string
          winner_id?: string | null
        }
        Update: {
          bet_amount?: number
          closed_reason?: string | null
          coin_flip?: Json | null
          created_at?: string
          creator_id?: string
          custom_counters?: NonNullable<Json>
          discord_messages?: NonNullable<Json>
          duel_mode?: string
          duration_minutes?: number
          expires_at?: string | null
          expiry_warned?: boolean
          finalize_conflict_count?: number
          finalize_votes?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          is_private?: boolean
          is_ranked?: boolean
          is_timer_paused?: boolean
          max_players?: number
          opponent_id?: string | null
          password?: string | null
          player1_lp?: number
          player2_lp?: number
          player3_id?: string | null
          player3_lp?: number
          player4_id?: string | null
          player4_lp?: number
          remaining_seconds?: number | null
          room_name?: string | null
          server_format?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["game_status"]
          tcg_type?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "live_duels_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "live_duels_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "live_duels_opponent_id_fkey"
            columns: ["opponent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "live_duels_opponent_id_fkey"
            columns: ["opponent_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "live_duels_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "live_duels_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lives: {
        Row: {
          finished_at: string | null
          id: string
          match_id: string | null
          started_at: string | null
          status: string | null
          viewer_count: number | null
        }
        ComputedFields: never
        Insert: {
          finished_at?: string | null
          id?: string
          match_id?: string | null
          started_at?: string | null
          status?: string | null
          viewer_count?: number | null
        }
        Update: {
          finished_at?: string | null
          id?: string
          match_id?: string | null
          started_at?: string | null
          status?: string | null
          viewer_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lives_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_products: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_approved: boolean
          is_third_party_seller: boolean
          metadata: Json | null
          name: string
          payment_type: string
          price_brl: number | null
          price_duelcoins: number
          product_type: string
          seller_id: string | null
          stock: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_approved?: boolean
          is_third_party_seller?: boolean
          metadata?: Json | null
          name: string
          payment_type?: string
          price_brl?: number | null
          price_duelcoins?: number
          product_type?: string
          seller_id?: string | null
          stock?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_approved?: boolean
          is_third_party_seller?: boolean
          metadata?: Json | null
          name?: string
          payment_type?: string
          price_brl?: number | null
          price_duelcoins?: number
          product_type?: string
          seller_id?: string | null
          stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      marketplace_purchases: {
        Row: {
          admin_notes: string | null
          amount_brl: number | null
          buyer_email: string | null
          created_at: string
          external_order_id: string | null
          external_payment_id: string | null
          id: string
          paid_at: string | null
          payment_provider: string | null
          product_id: string
          quantity: number
          shipping_address: string | null
          shipping_city: string | null
          shipping_complement: string | null
          shipping_district: string | null
          shipping_name: string | null
          shipping_number: string | null
          shipping_phone: string | null
          shipping_state: string | null
          shipping_zip: string | null
          status: string
          status_history: NonNullable<Json>
          total_price: number
          tracking_code: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount_brl?: number | null
          buyer_email?: string | null
          created_at?: string
          external_order_id?: string | null
          external_payment_id?: string | null
          id?: string
          paid_at?: string | null
          payment_provider?: string | null
          product_id: string
          quantity?: number
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_complement?: string | null
          shipping_district?: string | null
          shipping_name?: string | null
          shipping_number?: string | null
          shipping_phone?: string | null
          shipping_state?: string | null
          shipping_zip?: string | null
          status?: string
          status_history?: NonNullable<Json>
          total_price: number
          tracking_code?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount_brl?: number | null
          buyer_email?: string | null
          created_at?: string
          external_order_id?: string | null
          external_payment_id?: string | null
          id?: string
          paid_at?: string | null
          payment_provider?: string | null
          product_id?: string
          quantity?: number
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_complement?: string | null
          shipping_district?: string | null
          shipping_name?: string | null
          shipping_number?: string | null
          shipping_phone?: string | null
          shipping_state?: string | null
          shipping_zip?: string | null
          status?: string
          status_history?: NonNullable<Json>
          total_price?: number
          tracking_code?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_purchases_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "marketplace_products"
            referencedColumns: ["id"]
          },
        ]
      }
      match_history: {
        Row: {
          bet_amount: number
          duel_id: string | null
          id: string
          played_at: string
          player1_id: string
          player1_score: number
          player2_id: string
          player2_score: number
          ranked_points_awarded: boolean
          ranked_points_change: number
          tcg_type: string | null
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          bet_amount?: number
          duel_id?: string | null
          id?: string
          played_at?: string
          player1_id: string
          player1_score?: number
          player2_id: string
          player2_score?: number
          ranked_points_awarded?: boolean
          ranked_points_change?: number
          tcg_type?: string | null
          winner_id?: string | null
        }
        Update: {
          bet_amount?: number
          duel_id?: string | null
          id?: string
          played_at?: string
          player1_id?: string
          player1_score?: number
          player2_id?: string
          player2_score?: number
          ranked_points_awarded?: boolean
          ranked_points_change?: number
          tcg_type?: string | null
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_history_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "match_history_player1_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "match_history_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "match_history_player2_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "match_history_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "match_history_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      match_recordings: {
        Row: {
          created_at: string | null
          description: string | null
          duel_id: string | null
          duration: number | null
          external_video_id: string | null
          file_size: number | null
          id: string
          is_public: boolean
          source_platform: string
          thumbnail_url: string | null
          title: string
          tournament_id: string | null
          user_id: string
          video_url: string
          views: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          duel_id?: string | null
          duration?: number | null
          external_video_id?: string | null
          file_size?: number | null
          id?: string
          is_public?: boolean
          source_platform?: string
          thumbnail_url?: string | null
          title: string
          tournament_id?: string | null
          user_id: string
          video_url: string
          views?: number | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          duel_id?: string | null
          duration?: number | null
          external_video_id?: string | null
          file_size?: number | null
          id?: string
          is_public?: boolean
          source_platform?: string
          thumbnail_url?: string | null
          title?: string
          tournament_id?: string | null
          user_id?: string
          video_url?: string
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "match_recordings_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      matchmaking_invites: {
        Row: {
          created_at: string
          discord_messages: NonNullable<Json>
          duel_id: string | null
          expires_at: string
          host_user_id: string
          id: string
          language_code: string
          match_type: string
          matched_at: string | null
          matched_user_id: string | null
          max_players: number
          status: string
          tcg_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discord_messages?: NonNullable<Json>
          duel_id?: string | null
          expires_at?: string
          host_user_id: string
          id?: string
          language_code?: string
          match_type: string
          matched_at?: string | null
          matched_user_id?: string | null
          max_players?: number
          status?: string
          tcg_type?: string
        }
        Update: {
          created_at?: string
          discord_messages?: NonNullable<Json>
          duel_id?: string | null
          expires_at?: string
          host_user_id?: string
          id?: string
          language_code?: string
          match_type?: string
          matched_at?: string | null
          matched_user_id?: string | null
          max_players?: number
          status?: string
          tcg_type?: string
        }
        Relationships: []
      }
      matchmaking_queue: {
        Row: {
          duel_id: string | null
          expires_at: string
          id: string
          joined_at: string
          language_code: string
          match_type: string
          max_players: number
          status: string
          tcg_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          duel_id?: string | null
          expires_at: string
          id?: string
          joined_at?: string
          language_code?: string
          match_type: string
          max_players?: number
          status?: string
          tcg_type?: string
          user_id: string
        }
        Update: {
          duel_id?: string | null
          expires_at?: string
          id?: string
          joined_at?: string
          language_code?: string
          match_type?: string
          max_players?: number
          status?: string
          tcg_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matchmaking_queue_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      news: {
        Row: {
          author_id: string | null
          content: string
          created_at: string
          id: string
          image_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "news_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          data: Json | null
          id: string
          message: string
          read: boolean | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data?: Json | null
          id?: string
          message: string
          read?: boolean | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          data?: Json | null
          id?: string
          message?: string
          read?: boolean | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      party_participants: {
        Row: {
          camera_on: boolean
          force_muted: boolean
          id: string
          joined_at: string
          left_at: string | null
          mic_on: boolean
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          camera_on?: boolean
          force_muted?: boolean
          id?: string
          joined_at?: string
          left_at?: string | null
          mic_on?: boolean
          room_id: string
          user_id: string
        }
        Update: {
          camera_on?: boolean
          force_muted?: boolean
          id?: string
          joined_at?: string
          left_at?: string | null
          mic_on?: boolean
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "party_participants_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "party_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      party_rooms: {
        Row: {
          closed_at: string | null
          created_at: string
          description: string | null
          host_id: string
          id: string
          is_active: boolean
          is_private: boolean
          language_code: string
          name: string
          password: string | null
          tcg_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          description?: string | null
          host_id: string
          id?: string
          is_active?: boolean
          is_private?: boolean
          language_code?: string
          name: string
          password?: string | null
          tcg_type?: string | null
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          description?: string | null
          host_id?: string
          id?: string
          is_active?: boolean
          is_private?: boolean
          language_code?: string
          name?: string
          password?: string | null
          tcg_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      players: {
        Row: {
          duel_id: string
          id: string
          is_ready: boolean
          joined_at: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          duel_id: string
          id?: string
          is_ready?: boolean
          joined_at?: string
          score?: number
          user_id: string
        }
        Update: {
          duel_id?: string
          id?: string
          is_ready?: boolean
          joined_at?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      private_messages: {
        Row: {
          created_at: string | null
          id: string
          message: string
          read: boolean | null
          receiver_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          message: string
          read?: boolean | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          message?: string
          read?: boolean | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          avatar_url: string | null
          country_code: string | null
          created_at: string
          duelcoins_balance: number
          is_banned: boolean
          is_online: boolean
          is_verified: boolean
          language_code: string
          last_seen: string
          level: number
          losses: number
          points: number
          updated_at: string
          user_id: string
          username: string
          verified_at: string | null
          wins: number
        }
        ComputedFields: never
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"]
          avatar_url?: string | null
          country_code?: string | null
          created_at?: string
          duelcoins_balance?: number
          is_banned?: boolean
          is_online?: boolean
          is_verified?: boolean
          language_code?: string
          last_seen?: string
          level?: number
          losses?: number
          points?: number
          updated_at?: string
          user_id: string
          username: string
          verified_at?: string | null
          wins?: number
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          avatar_url?: string | null
          country_code?: string | null
          created_at?: string
          duelcoins_balance?: number
          is_banned?: boolean
          is_online?: boolean
          is_verified?: boolean
          language_code?: string
          last_seen?: string
          level?: number
          losses?: number
          points?: number
          updated_at?: string
          user_id?: string
          username?: string
          verified_at?: string | null
          wins?: number
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      redirects: {
        Row: {
          created_at: string | null
          duel_id: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          duel_id?: string | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          duel_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "redirects_duel_id_fkey"
            columns: ["duel_id"]
            isOneToOne: false
            referencedRelation: "live_duels"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_decks: {
        Row: {
          created_at: string
          description: string | null
          extra_deck: NonNullable<Json>
          id: string
          is_public: boolean | null
          main_deck: NonNullable<Json>
          name: string
          side_deck: NonNullable<Json>
          tcg_type: string
          tokens_deck: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          extra_deck?: NonNullable<Json>
          id?: string
          is_public?: boolean | null
          main_deck?: NonNullable<Json>
          name: string
          side_deck?: NonNullable<Json>
          tcg_type?: string
          tokens_deck?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          extra_deck?: NonNullable<Json>
          id?: string
          is_public?: boolean | null
          main_deck?: NonNullable<Json>
          name?: string
          side_deck?: NonNullable<Json>
          tcg_type?: string
          tokens_deck?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          created_at: string
          description: string | null
          duration_days: number
          duration_type: string
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          name: string
          price_duelcoins: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_days?: number
          duration_type?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name: string
          price_duelcoins?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_days?: number
          duration_type?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name?: string
          price_duelcoins?: number
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          created_at: string | null
          id: string
          key: string
          updated_at: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: []
      }
      tcg_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          level: number
          losses: number
          points: number
          tcg_type: string
          updated_at: string
          user_id: string
          username: string
          wins: number
          xp_ads_watched: number
          xp_last_daily_claim: string | null
          xp_level: number
          xp_total: number
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          level?: number
          losses?: number
          points?: number
          tcg_type?: string
          updated_at?: string
          user_id: string
          username: string
          wins?: number
          xp_ads_watched?: number
          xp_last_daily_claim?: string | null
          xp_level?: number
          xp_total?: number
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          level?: number
          losses?: number
          points?: number
          tcg_type?: string
          updated_at?: string
          user_id?: string
          username?: string
          wins?: number
          xp_ads_watched?: number
          xp_last_daily_claim?: string | null
          xp_level?: number
          xp_total?: number
        }
        Relationships: []
      }
      tournament_chat_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          tournament_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          tournament_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          tournament_id?: string
          user_id?: string
        }
        Relationships: []
      }
      tournament_decklists: {
        Row: {
          created_at: string
          id: string
          image_url: string
          tournament_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          tournament_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_decklists_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_lobby_presence: {
        Row: {
          last_seen: string
          tournament_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_seen?: string
          tournament_id: string
          user_id: string
        }
        Update: {
          last_seen?: string
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_lobby_presence_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_lobby_state: {
        Row: {
          countdown_ends_at: string | null
          is_paused: boolean
          paused_remaining: number | null
          round: number
          tournament_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          countdown_ends_at?: string | null
          is_paused?: boolean
          paused_remaining?: number | null
          round?: number
          tournament_id: string
          updated_at?: string
        }
        Update: {
          countdown_ends_at?: string | null
          is_paused?: boolean
          paused_remaining?: number | null
          round?: number
          tournament_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_lobby_state_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: true
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_match_reports: {
        Row: {
          created_at: string
          id: string
          match_id: string
          reporter_id: string
          result: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          reporter_id: string
          result: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          reporter_id?: string
          result?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_match_reports_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "tournament_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_matches: {
        Row: {
          conflict_count: number | null
          created_at: string | null
          duel_id: string | null
          id: string
          match_deadline: string | null
          player1_id: string | null
          player1_reported: boolean | null
          player1_result: string | null
          player2_id: string | null
          player2_reported: boolean | null
          player2_result: string | null
          round: number
          scheduled_at: string | null
          status: string | null
          table_number: number | null
          tournament_id: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          conflict_count?: number | null
          created_at?: string | null
          duel_id?: string | null
          id?: string
          match_deadline?: string | null
          player1_id?: string | null
          player1_reported?: boolean | null
          player1_result?: string | null
          player2_id?: string | null
          player2_reported?: boolean | null
          player2_result?: string | null
          round: number
          scheduled_at?: string | null
          status?: string | null
          table_number?: number | null
          tournament_id: string
          winner_id?: string | null
        }
        Update: {
          conflict_count?: number | null
          created_at?: string | null
          duel_id?: string | null
          id?: string
          match_deadline?: string | null
          player1_id?: string | null
          player1_reported?: boolean | null
          player1_result?: string | null
          player2_id?: string | null
          player2_reported?: boolean | null
          player2_result?: string | null
          round?: number
          scheduled_at?: string | null
          status?: string | null
          table_number?: number | null
          tournament_id?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_participants: {
        Row: {
          draws: number
          id: string
          losses: number | null
          registered_at: string | null
          score: number | null
          seed: number | null
          status: string | null
          tournament_id: string
          user_id: string
          wins: number | null
        }
        ComputedFields: never
        Insert: {
          draws?: number
          id?: string
          losses?: number | null
          registered_at?: string | null
          score?: number | null
          seed?: number | null
          status?: string | null
          tournament_id: string
          user_id: string
          wins?: number | null
        }
        Update: {
          draws?: number
          id?: string
          losses?: number | null
          registered_at?: string | null
          score?: number | null
          seed?: number | null
          status?: string | null
          tournament_id?: string
          user_id?: string
          wins?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_participants_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_players: {
        Row: {
          created_at: string | null
          id: string
          status: string | null
          tournament_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          status?: string | null
          tournament_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          status?: string | null
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_players_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          country_code: string | null
          created_at: string
          created_by: string | null
          current_round: number | null
          description: string | null
          end_date: string
          entry_fee: number
          entry_type: string | null
          id: string
          is_verified: boolean
          is_weekly: boolean | null
          max_participants: number
          min_participants: number | null
          name: string
          prize_paid: boolean | null
          prize_pool: number
          requires_decklist: boolean
          rules: string | null
          server_format: string
          start_date: string
          status: string
          tcg_type: string
          total_collected: number | null
          total_prize: number
          total_rounds: number | null
          tournament_type: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          current_round?: number | null
          description?: string | null
          end_date: string
          entry_fee?: number
          entry_type?: string | null
          id?: string
          is_verified?: boolean
          is_weekly?: boolean | null
          max_participants: number
          min_participants?: number | null
          name: string
          prize_paid?: boolean | null
          prize_pool?: number
          requires_decklist?: boolean
          rules?: string | null
          server_format?: string
          start_date: string
          status?: string
          tcg_type?: string
          total_collected?: number | null
          total_prize?: number
          total_rounds?: number | null
          tournament_type?: string | null
          type?: string | null
        }
        Update: {
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          current_round?: number | null
          description?: string | null
          end_date?: string
          entry_fee?: number
          entry_type?: string | null
          id?: string
          is_verified?: boolean
          is_weekly?: boolean | null
          max_participants?: number
          min_participants?: number | null
          name?: string
          prize_paid?: boolean | null
          prize_pool?: number
          requires_decklist?: boolean
          rules?: string | null
          server_format?: string
          start_date?: string
          status?: string
          tcg_type?: string
          total_collected?: number | null
          total_prize?: number
          total_rounds?: number | null
          tournament_type?: string | null
          type?: string | null
        }
        Relationships: []
      }
      user_inventory: {
        Row: {
          created_at: string
          id: string
          is_used: boolean
          product_id: string
          quantity: number
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_used?: boolean
          product_id: string
          quantity?: number
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_used?: boolean
          product_id?: string
          quantity?: number
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_inventory_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "marketplace_products"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          plan_id: string
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          is_active?: boolean
          plan_id: string
          starts_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          plan_id?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_requests: {
        Row: {
          birth_date: string | null
          cpf: string
          created_at: string
          full_name: string
          id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          cpf: string
          created_at?: string
          full_name: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_date?: string | null
          cpf?: string
          created_at?: string
          full_name?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      discord_links_admin_view: {
        Row: {
          discord_avatar_url: string | null
          discord_email: string | null
          discord_global_name: string | null
          discord_id: string | null
          discord_username: string | null
          id: string | null
          linked_at: string | null
          token_expires_at: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          discord_avatar_url?: string | null
          discord_email?: string | null
          discord_global_name?: string | null
          discord_id?: string | null
          discord_username?: string | null
          id?: string | null
          linked_at?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          discord_avatar_url?: string | null
          discord_email?: string | null
          discord_global_name?: string | null
          discord_id?: string | null
          discord_username?: string | null
          id?: string | null
          linked_at?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar_url: string | null
          losses: number | null
          points: number | null
          user_id: string | null
          username: string | null
          wins: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          losses?: number | null
          points?: number | null
          user_id?: string | null
          username?: string | null
          wins?: number | null
        }
        Update: {
          avatar_url?: string | null
          losses?: number | null
          points?: number | null
          user_id?: string | null
          username?: string | null
          wins?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_matchmaking_invite: {
        Args: { p_invite_id: string; p_user_id: string }
        Returns: {
          duel_id: string
          message: string
          status: string
        }[]
      }
      activate_subscription: {
        Args: { p_plan_id: string; p_user_id: string }
        Returns: Json
      }
      admin_cleanup_orphaned_auth_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_email: string
          deleted_user_id: string
          status: string
        }[]
      }
      admin_country_metrics: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          country_code: string
          new_in_period: number
          online: number
          total: number
        }[]
      }
      admin_duelverse_overview: {
        Args: { p_period?: string; p_server?: string }
        Returns: Json
      }
      admin_manage_duelcoins: {
        Args: {
          p_amount: number
          p_operation: string
          p_reason?: string
          p_user_id: string
        }
        Returns: Json
      }
      admin_party_rooms: {
        Args: { p_include_closed?: boolean }
        Returns: {
          closed_at: string
          created_at: string
          description: string
          host_id: string
          host_username: string
          id: string
          is_active: boolean
          is_private: boolean
          language_code: string
          name: string
          participants: number
          tcg_type: string
        }[]
      }
      admin_platform_metrics: { Args: { p_days?: number }; Returns: Json }
      admin_platform_metrics_v2: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      admin_reset_ranked_points: {
        Args: { p_reset_record?: boolean; p_tcg_type?: string }
        Returns: Json
      }
      admin_set_user_verified: {
        Args: { _user_id: string; _verified: boolean }
        Returns: Json
      }
      apply_coupon: {
        Args: { p_code: string }
        Returns: {
          discount_percent: number
          message: string
          success: boolean
        }[]
      }
      apply_tournament_profile_outcome: {
        Args: {
          p_result: string
          p_sign: number
          p_tcg_type: string
          p_user_id: string
        }
        Returns: undefined
      }
      award_xp: {
        Args: { _amount: number; _reason?: string; _tcg_type: string }
        Returns: Json
      }
      bp_admin_set_progress: {
        Args: { p_season_id: string; p_user_id: string; p_wins: number }
        Returns: Json
      }
      bp_bump_missions: {
        Args: {
          p_amount: number
          p_metric: string
          p_season_id: string
          p_user_id: string
        }
        Returns: undefined
      }
      bp_claim_mission: { Args: { p_mission_id: string }; Returns: Json }
      bp_claim_reward: { Args: { p_reward_id: string }; Returns: Json }
      bp_current_season_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      bp_get_overview: { Args: { p_season_id?: string }; Returns: Json }
      bp_level_for_wins: {
        Args: { p_season_id: string; p_wins: number }
        Returns: number
      }
      bp_period_key: { Args: { p_scope: string }; Returns: string }
      bp_purchase_pro: { Args: { p_season_id: string }; Returns: Json }
      bp_register_event: {
        Args: {
          p_kind: string
          p_source: string
          p_source_id: string
          p_user_id: string
        }
        Returns: undefined
      }
      calculate_level_from_points: {
        Args: { p_points: number }
        Returns: number
      }
      change_nickname: { Args: { p_new_username: string }; Returns: Json }
      check_expired_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      claim_ads_xp_bundle: {
        Args: { _tcg_type: string }
        Returns: {
          ads_watched: number
          bundle_awarded: boolean
          leveled_up: boolean
          new_level: number
          new_total: number
        }[]
      }
      claim_daily_xp: {
        Args: { _amount?: number; _tcg_type: string }
        Returns: {
          claimed: boolean
          leveled_up: boolean
          new_level: number
          new_total: number
        }[]
      }
      cleanup_empty_duel_rooms: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_empty_duels: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_empty_party_rooms: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_expired_matchmaking_queue: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_expired_queue_entries: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_matchmaking_queue: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_orphaned_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_count: number
          deleted_emails: string[]
        }[]
      }
      compute_xp_level: { Args: { _total: number }; Returns: number }
      consume_coupon: { Args: { p_code: string }; Returns: boolean }
      create_normal_tournament: {
        Args: {
          p_description: string
          p_end_date: string
          p_entry_fee: number
          p_max_participants: number
          p_name: string
          p_prize_pool: number
          p_requires_decklist?: boolean
          p_start_date: string
          p_tcg_type?: string
          p_tournament_type?: string
        }
        Returns: Json
      }
      create_normal_tournament_for_server: {
        Args: {
          p_description: string
          p_end_date: string
          p_entry_fee: number
          p_max_participants: number
          p_name: string
          p_prize_pool: number
          p_requires_decklist: boolean
          p_server_format: string
          p_start_date: string
          p_tcg_type: string
          p_tournament_type: string
        }
        Returns: Json
      }
      create_notification: {
        Args: {
          p_data?: Json
          p_message: string
          p_title: string
          p_type: string
          p_user_id: string
        }
        Returns: string
      }
      create_weekly_tournament: {
        Args: {
          p_description: string
          p_entry_fee: number
          p_max_participants?: number
          p_name: string
          p_prize_pool: number
        }
        Returns: Json
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      delete_party_room: { Args: { _room_id: string }; Returns: undefined }
      duel_presence_heartbeat: {
        Args: { p_duel_id: string; p_role?: string; p_session_id: string }
        Returns: Json
      }
      duel_presence_leave: {
        Args: { p_duel_id: string; p_session_id: string }
        Returns: Json
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      expire_idle_duel_rooms: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      generate_next_round: { Args: { p_tournament_id: string }; Returns: Json }
      get_discord_link_for_user: {
        Args: { p_user_id: string }
        Returns: {
          discord_avatar_url: string
          discord_id: string
          discord_username: string
        }[]
      }
      get_leaderboard:
        | {
            Args: { limit_count?: number }
            Returns: {
              avatar_url: string
              losses: number
              points: number
              user_id: string
              username: string
              wins: number
            }[]
          }
        | {
            Args: { limit_count?: number; p_tcg_type?: string }
            Returns: {
              avatar_url: string
              losses: number
              points: number
              user_id: string
              username: string
              wins: number
            }[]
          }
      get_my_created_tournaments: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          is_weekly: boolean
          name: string
          participant_count: number
          prize_paid: boolean
          prize_pool: number
          status: string
          total_collected: number
        }[]
      }
      get_my_tournaments: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          created_by: string
          current_round: number
          id: string
          is_weekly: boolean
          name: string
          status: string
        }[]
      }
      get_tournament_opponents: {
        Args: { p_tournament_id: string }
        Returns: {
          match_id: string
          opponent_id: string
          opponent_username: string
          round: number
          status: string
        }[]
      }
      get_tournament_participants: {
        Args: { p_tournament_id: string }
        Returns: {
          avatar_url: string
          is_online: boolean
          joined_at: string
          user_id: string
          username: string
        }[]
      }
      get_user_by_discord_id: {
        Args: { p_discord_id: string }
        Returns: {
          avatar_url: string
          user_id: string
          username: string
        }[]
      }
      get_user_profile: {
        Args: { p_user_id: string }
        Returns: {
          avatar_url: string
          losses: number
          points: number
          user_id: string
          username: string
          wins: number
        }[]
      }
      get_weekly_tournaments: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      has_active_pro: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_recording_views: {
        Args: { p_recording_id: string }
        Returns: undefined
      }
      increment_video_views: { Args: { video_id: string }; Returns: undefined }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_direct_video_access: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_judge: { Args: { _user_id: string }; Returns: boolean }
      join_duel: { Args: { p_duel_id: string }; Returns: Json }
      join_weekly_tournament: {
        Args: { p_tournament_id: string }
        Returns: Json
      }
      lobby_can_access: { Args: { p_t: string; p_u: string }; Returns: boolean }
      lobby_set_paused: {
        Args: { p_paused: boolean; p_tournament_id: string }
        Returns: Json
      }
      lobby_tick: { Args: { p_tournament_id: string }; Returns: Json }
      matchmake: {
        Args: {
          p_language_code?: string
          p_match_type: string
          p_max_players?: number
          p_tcg_type?: string
          p_user_id: string
        }
        Returns: {
          duel_id: string
          status: string
        }[]
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      place_ranked_bet: {
        Args: {
          p_difficulty: string
          p_duel_id?: string
          p_tcg_type: string
          p_xp_bet: number
        }
        Returns: Json
      }
      purchase_marketplace_items: {
        Args: { p_coupon_code?: string; p_items: Json; p_shipping?: Json }
        Returns: Json
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      recalc_tournament_stats: {
        Args: { p_tournament_id: string }
        Returns: Json
      }
      recalc_tournament_stats_internal: {
        Args: { p_tournament_id: string }
        Returns: undefined
      }
      record_match_result: {
        Args: {
          p_bet_amount: number
          p_duel_id: string
          p_player1_id: string
          p_player1_score: number
          p_player2_id: string
          p_player2_score: number
          p_winner_id: string
        }
        Returns: string
      }
      regenerate_tournament_bracket: {
        Args: { p_from_round: number; p_tournament_id: string }
        Returns: Json
      }
      register_tournament_participant: {
        Args: { p_tournament_id: string }
        Returns: Json
      }
      review_verification_request: {
        Args: { _approve: boolean; _reason?: string; _request_id: string }
        Returns: Json
      }
      reward_judge_resolution: {
        Args: { p_judge_id: string; p_log_id: string }
        Returns: boolean
      }
      search_users: {
        Args: { limit_count?: number; search_term: string }
        Returns: {
          avatar_url: string
          points: number
          user_id: string
          username: string
        }[]
      }
      seller_marketplace_orders: {
        Args: Record<PropertyKey, never>
        Returns: {
          buyer_id: string
          buyer_username: string
          created_at: string
          id: string
          is_physical: boolean
          product_category: string
          product_id: string
          product_image_url: string
          product_name: string
          quantity: number
          shipping_address: string
          shipping_city: string
          shipping_complement: string
          shipping_district: string
          shipping_number: string
          shipping_phone: string
          shipping_state: string
          shipping_zip: string
          status: string
          total_price: number
          tracking_code: string
          updated_at: string
        }[]
      }
      seller_update_order_status: {
        Args: {
          p_purchase_id: string
          p_status: string
          p_tracking_code?: string
        }
        Returns: Json
      }
      set_duel_room_password: {
        Args: { p_duel_id: string; p_password: string }
        Returns: Json
      }
      set_match_result: {
        Args: { p_match_id: string; p_result: string }
        Returns: Json
      }
      set_match_winner: {
        Args: { p_match_id: string; p_winner_id: string }
        Returns: Json
      }
      sync_storage_recordings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      tournament_finalize_winner: {
        Args: { p_tournament_id: string; p_winner_id: string }
        Returns: Json
      }
      tournament_pay_winner: {
        Args: { p_amount: number; p_tournament_id: string; p_winner_id: string }
        Returns: Json
      }
      tournament_refund_participant: {
        Args: { p_participant_id: string; p_tournament_id: string }
        Returns: Json
      }
      tournament_standings: {
        Args: { p_tournament_id: string }
        Returns: {
          draws: number
          losses: number
          rank_position: number
          score: number
          user_id: string
          wins: number
        }[]
      }
      transfer_duelcoins: {
        Args: { p_amount: number; p_receiver_id: string }
        Returns: Json
      }
      transfer_inventory_item: {
        Args: { p_inventory_id: string; p_recipient_id: string }
        Returns: Json
      }
      use_inventory_item: { Args: { p_inventory_id: string }; Returns: Json }
      validate_coupon: {
        Args: { p_code: string }
        Returns: {
          discount_percent: number
          message: string
          valid: boolean
        }[]
      }
      validate_marketplace_coupon: { Args: { p_code: string }; Returns: Json }
      verify_duel_room_password: {
        Args: { p_duel_id: string; p_password: string }
        Returns: boolean
      }
      verify_party_room_password: {
        Args: { _password: string; _room_id: string }
        Returns: boolean
      }
    }
    Enums: {
      account_type: "free" | "pro"
      app_role: "admin" | "user" | "judge"
      friend_request_status: "pending" | "accepted" | "rejected"
      game_status: "waiting" | "in_progress" | "finished"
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
      account_type: ["free", "pro"],
      app_role: ["admin", "user", "judge"],
      friend_request_status: ["pending", "accepted", "rejected"],
      game_status: ["waiting", "in_progress", "finished"],
    },
  },
} as const
