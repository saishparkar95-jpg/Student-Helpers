-- Run this in Supabase SQL Editor
-- Adds lat/lng support for map feature

alter table requests add column if not exists lat double precision;
alter table requests add column if not exists lng double precision;
