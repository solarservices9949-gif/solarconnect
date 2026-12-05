-- Optional Supabase PostgreSQL + Storage Schema for Cloud Deployment
-- Run this in Supabase SQL Editor if deploying with Supabase Postgres & Storage

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  mobile TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  address TEXT,
  state TEXT,
  district TEXT,
  pin_code TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.applications (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_uid TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  residential_address TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  pin_code TEXT NOT NULL,
  consumer_number TEXT NOT NULL,
  discom TEXT NOT NULL,
  property_type TEXT NOT NULL,
  avg_monthly_bill NUMERIC NOT NULL,
  capacity_kw NUMERIC NOT NULL,
  system_type TEXT NOT NULL CHECK (system_type IN ('On-Grid', 'Off-Grid', 'Hybrid')),
  rooftop_availability TEXT NOT NULL,
  rooftop_area_sqft NUMERIC,
  installation_status_input TEXT NOT NULL,
  preferred_install_date TEXT,
  apply_subsidy_assist BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  estimated_cost NUMERIC NOT NULL,
  estimated_subsidy NUMERIC NOT NULL,
  estimated_final_cost NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN (
    'Submitted', 'Under Verification', 'Documents Required', 'Approved',
    'Installation in Progress', 'Installation Completed', 'Rejected'
  )),
  installation_stage TEXT NOT NULL DEFAULT 'Application Received',
  admin_remarks TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.documents (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  original_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'Pending' CHECK (verification_status IN ('Pending', 'Verified', 'Rejected')),
  verification_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.service_requests (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_uid TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  service_type TEXT NOT NULL,
  system_capacity_kw NUMERIC,
  address TEXT NOT NULL,
  state TEXT,
  pin_code TEXT,
  preferred_date TEXT NOT NULL,
  preferred_slot TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested', 'Scheduled', 'In Progress', 'Completed', 'Cancelled')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

-- Private storage bucket for customer verification documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('solar-documents', 'solar-documents', FALSE)
ON CONFLICT (id) DO NOTHING;
