-- Migration: Proposal design & length preferences
-- Adds per-user custom proposal header/footer design and proposal length
-- to the profiles table. Run this in the Supabase SQL editor.

-- Proposal length preference: '1' (1 page), '10' (10 pages), '20' (20 pages)
alter table profiles
  add column if not exists proposal_length text default '10';

-- Custom proposal header design
alter table profiles
  add column if not exists proposal_header_image_url text;  -- letterhead banner image (stored in company-assets bucket)

alter table profiles
  add column if not exists proposal_header_text text;       -- styled line shown below the banner/company info

-- Custom proposal footer design
alter table profiles
  add column if not exists proposal_footer_text text;       -- text block shown below the signature

-- Keep values valid
alter table profiles
  add constraint proposal_length_valid
  check (proposal_length in ('1', '10', '20'))
  not valid;

-- Backfill existing rows to the default (10 pages)
update profiles set proposal_length = '10' where proposal_length is null;
