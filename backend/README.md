# Backend & Database Documentation

This folder contains database migrations, SQL schemas, and backend configurations for **StudentsHelper**.

## Files
- `final_migration.sql`: Complete PostgreSQL / Supabase schema including tables for:
  - Users / Profiles
  - Help Requests & Categories
  - Real-time Chat Messages
  - Ratings & Reviews
  - User Reports & Moderation

## Setup with Supabase
1. Create a project at [Supabase](https://supabase.com).
2. Navigate to the SQL Editor.
3. Paste and run the contents of `final_migration.sql`.
4. Add your Supabase project URL and Anon Key into `frontend/js/supabase.js`.
