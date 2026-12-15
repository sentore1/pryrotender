-- ═══════════════════════════════════════════════════════════════════
-- Migration: Supplier Directory Enhancements
-- ═══════════════════════════════════════════════════════════════════
-- This migration adds:
-- 1. show_as_supplier and supplier_categories columns to profiles
-- 2. target_user_id to supplier_quote_requests (for sending quotes to platform users)
-- 3. saved_suppliers table (for saving suppliers from directory to "My Suppliers")
-- 4. RLS policies for visibility and access control

-- ── Add supplier profile columns to profiles table ─────────────────
-- These columns control supplier directory visibility
alter table profiles
  add column if not exists show_as_supplier boolean default true;

alter table profiles
  add column if not exists supplier_categories text[] default '{}';

-- Create index for performance
create index if not exists idx_profiles_show_as_supplier
  on profiles(show_as_supplier) where show_as_supplier = true;

-- ── Add target_user_id to supplier_quote_requests ─────────────────
-- This allows quote requests to be sent directly to users on the platform
alter table supplier_quote_requests
  add column if not exists target_user_id uuid references profiles(id) on delete set null;

-- Create index for performance
create index if not exists idx_supplier_quote_requests_target_user_id
  on supplier_quote_requests(target_user_id);

-- ── Saved suppliers (from directory to my list) ──────────────────
create table if not exists saved_suppliers (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references profiles(id) on delete cascade not null,
  supplier_user_id uuid references profiles(id) on delete cascade not null,
  created_at    timestamptz default now(),
  unique(user_id, supplier_user_id)
);

alter table saved_suppliers enable row level security;

create policy "Users can manage their saved suppliers"
  on saved_suppliers for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── Update RLS for quote requests to allow target users to view ──
drop policy if exists "Users can manage own quote requests" on supplier_quote_requests;

create policy "Users can manage own quote requests"
  on supplier_quote_requests for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Target users can view and respond to quotes sent to them
create policy "Target users can view and respond to their quote requests"
  on supplier_quote_requests for select
  using  (auth.uid() = target_user_id);

create policy "Target users can update responses"
  on supplier_quote_requests for update
  using  (auth.uid() = target_user_id)
  with check (auth.uid() = target_user_id);

-- ── Ensure show_as_supplier defaults to true for new users ────────
-- The column default handles this automatically
-- Existing users with NULL will show as false in the UI, but can be toggled

-- ═══════════════════════════════════════════════════════════════════
-- END Migration
-- ═══════════════════════════════════════════════════════════════════
