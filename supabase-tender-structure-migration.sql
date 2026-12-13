-- ════════════════════════════════════════════════════════════════════════════
-- Migration: Enhanced Tender Document Generation Settings
-- Description: Adds fields for structured tender generation with customizable
--              document structure, detail levels, and requirement-based filtering
-- ════════════════════════════════════════════════════════════════════════════

-- Add proposal detail level preference: 'specific' (numerical focus), 
-- 'expanded' (descriptive), 'both' (mixed numbers and descriptions)
alter table profiles
  add column if not exists proposal_detail_level text default 'both';

-- Document structure preferences (which sections to include)
alter table profiles
  add column if not exists include_cover_page boolean default true;

alter table profiles
  add column if not exists include_presentation_page boolean default true;

alter table profiles
  add column if not exists include_bid_submission_form boolean default true;

alter table profiles
  add column if not exists include_bidder_info_form boolean default true;

alter table profiles
  add column if not exists include_company_profile boolean default true;

-- Smart document filtering: only attach requested documents from tender requirements
alter table profiles
  add column if not exists smart_document_filtering boolean default true;

-- Stamp URL already exists, but ensure it's available
-- alter table profiles add column if not exists stamp_url text;

-- Add constraints to ensure valid values
alter table profiles
  add constraint proposal_detail_level_valid
  check (proposal_detail_level in ('specific', 'expanded', 'both'))
  not valid;

-- Backfill existing rows to defaults
update profiles 
set 
  proposal_detail_level = 'both',
  include_cover_page = true,
  include_presentation_page = true,
  include_bid_submission_form = true,
  include_bidder_info_form = true,
  include_company_profile = true,
  smart_document_filtering = true
where 
  proposal_detail_level is null;

-- Add tender_requirements column to proposals table if not exists
-- This stores the original requirements so we can filter documents intelligently
alter table proposals
  add column if not exists tender_requirements text;

-- Index for faster lookups
create index if not exists idx_proposals_user_created 
  on proposals(user_id, created_at desc);

-- Comments for documentation
comment on column profiles.proposal_detail_level is 'Controls how pricing and details are presented: specific (numbers focus), expanded (descriptive), both (mixed)';
comment on column profiles.include_cover_page is 'Generate a cover page with tender details';
comment on column profiles.include_presentation_page is 'Generate a presentation page (Who We Are)';
comment on column profiles.include_bid_submission_form is 'Generate a bid submission form with signature and stamp';
comment on column profiles.include_bidder_info_form is 'Generate a bidder information form with company details';
comment on column profiles.include_company_profile is 'Generate a company profile section';
comment on column profiles.smart_document_filtering is 'Only attach documents mentioned in tender requirements, not all available documents';
