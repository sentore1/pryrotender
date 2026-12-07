-- Migration: Proposal header template selection
-- Adds two columns to profiles for the template picker added in settings.
-- Run this in the Supabase SQL editor.

alter table profiles
  add column if not exists proposal_header_template text default 'none';
  -- values: 'none' | 'blue-banner' | 'green-banner' | 'red-banner' | 'dark-banner' | 'minimal-line' | 'custom'

alter table profiles
  add column if not exists proposal_header_accent_color text default '#1e40af';
  -- hex colour used by banner and minimal-line templates

-- Backfill existing rows to sensible defaults
update profiles set proposal_header_template    = 'none'    where proposal_header_template    is null;
update profiles set proposal_header_accent_color = '#1e40af' where proposal_header_accent_color is null;
