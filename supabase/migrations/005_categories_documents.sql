-- ============================================================
-- Migration 005: Pricing Categories, Company Documents,
-- Supplier quote improvements (supplier_name, category)
-- Run in your Supabase SQL editor
-- ============================================================

-- ── Supplier quote requests: who submitted + category ──────
alter table supplier_quote_requests
  add column if not exists supplier_name text;

alter table supplier_quote_requests
  add column if not exists category text;

-- ── Pricing Categories ────────────────────────────────────
-- Custom categories (e.g. IT Equipment, Furniture, Medical Supplies)
-- with a default margin applied when an item has no own margin.
create table if not exists pricing_categories (
  id                  uuid default gen_random_uuid() primary key,
  user_id             uuid references profiles(id) on delete cascade not null,
  name                text not null,
  default_margin_pct  numeric(5,2) not null default 0,
  created_at          timestamptz default now()
);

alter table pricing_categories enable row level security;

create policy "Users can manage own pricing categories"
  on pricing_categories for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table pricing_categories
  add constraint pricing_categories_user_name_unique unique (user_id, name);

-- ── Company Documents ──────────────────────────────────────
-- Product attachments, certificates of completion, client documents.
-- Files live in the company-assets storage bucket under <userId>/documents/.
create table if not exists company_documents (
  id            uuid default gen_random_uuid() primary key,
  user_id       uuid references profiles(id) on delete cascade not null,
  name          text not null,
  doc_type      text not null default 'product',  -- 'product' | 'certificate' | 'client'
  description   text,
  file_url      text not null,                    -- public URL in company-assets
  file_name     text,                             -- original filename
  content_type  text,
  storage_path  text,                             -- bucket path, used for deletion
  created_at    timestamptz default now()
);

alter table company_documents enable row level security;

create policy "Users can manage own company documents"
  on company_documents for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
