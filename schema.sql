-- ============================================================
-- BizPOS Database Schema (Fixed)
-- Tables ordered by foreign key dependencies
-- ============================================================

-- ===================== LEVEL 0: No FK dependencies =====================

create table public.users (
  id uuid not null default gen_random_uuid (),
  customer_name character varying(255) not null,
  store_name character varying(255) not null,
  email character varying(255) not null,
  password character varying(255) not null,
  created_at timestamp with time zone null default now(),
  invoice_status character varying(20) null default 'Unpaid'::character varying,
  store_logo text null,
  store_address text null,
  phone character varying(20) null,
  role character varying(20) null default 'admin'::character varying,
  is_active boolean null default true,
  expense_pin character varying(6) null,
  updated_at timestamp without time zone null,
  qr_code text null,
  hashtag1 text null,
  hashtag2 text null,
  show_footer_section boolean null default true,
  show_logo_on_receipt boolean null default true,
  show_business_name_on_receipt boolean null default true,
  business_start_time time without time zone null default '10:00:00'::time without time zone,
  business_end_time time without time zone null default '03:00:00'::time without time zone,
  is_print_server boolean null default false,
  share_printer_mode boolean null default false,
  constraint users_pkey primary key (id),
  constraint users_email_key unique (email),
  constraint users_invoice_status_check check (
    (
      (invoice_status)::text = any (
        (
          array[
            'Paid'::character varying,
            'Unpaid'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint users_role_check check (
    (
      (role)::text = any (
        (
          array[
            'admin'::character varying,
            'cashier'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_users_printer_settings on public.users using btree (is_print_server, share_printer_mode) TABLESPACE pg_default
where
  (
    (is_print_server = true)
    or (share_printer_mode = true)
  );

create table public.order_types (
  id uuid not null default gen_random_uuid (),
  name character varying(50) not null,
  code character varying(20) not null,
  description text null,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  constraint order_types_pkey primary key (id),
  constraint order_types_code_key unique (code)
) TABLESPACE pg_default;

create table public.permissions (
  id uuid not null default gen_random_uuid (),
  permission_key character varying(100) not null,
  permission_name character varying(255) not null,
  description text null,
  permission_type character varying(20) null default 'PAGE'::character varying,
  created_at timestamp with time zone null default now(),
  constraint permissions_pkey primary key (id),
  constraint permissions_permission_key_key unique (permission_key)
) TABLESPACE pg_default;

create index IF not exists idx_permissions_type on public.permissions using btree (permission_type) TABLESPACE pg_default;

create table public.marketing_campaigns (
  id uuid not null default gen_random_uuid (),
  user_email text not null,
  campaign_name text not null,
  campaign_type text not null,
  message_template text not null,
  media_path text null,
  total_numbers integer null default 0,
  sent_count integer null default 0,
  failed_count integer null default 0,
  pending_count integer null default 0,
  status text null default 'pending'::text,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint marketing_campaigns_pkey primary key (id),
  constraint marketing_campaigns_campaign_type_check check (
    (
      campaign_type = any (array['whatsapp'::text, 'sms'::text])
    )
  ),
  constraint marketing_campaigns_status_check check (
    (
      status = any (
        array[
          'pending'::text,
          'processing'::text,
          'completed'::text,
          'failed'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_campaigns_user_email on public.marketing_campaigns using btree (user_email) TABLESPACE pg_default;

create index IF not exists idx_campaigns_type on public.marketing_campaigns using btree (campaign_type) TABLESPACE pg_default;

-- ===================== LEVEL 1: Depends on users =====================

create table public.units (
  id uuid not null default gen_random_uuid (),
  name character varying(50) not null,
  abbreviation character varying(10) not null,
  created_at timestamp with time zone null default now(),
  user_id uuid null,
  constraint units_pkey primary key (id),
  constraint units_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_units_user_id on public.units using btree (user_id) TABLESPACE pg_default;

create table public.menus (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  name character varying(255) not null,
  description text null,
  is_default boolean null default false,
  sort_order integer null default 0,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint menus_pkey primary key (id),
  constraint menus_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_menus_user_id on public.menus using btree (user_id) TABLESPACE pg_default;

create table public.cashiers (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  name character varying(255) not null,
  phone character varying(20) null,
  email character varying(255) null,
  password character varying(255) not null,
  is_active boolean null default true,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  country_code character varying(5) null default '+92'::character varying,
  role character varying(50) null default null::character varying,
  is_print_server boolean null default false,
  share_printer_mode boolean null default false,
  constraint cashiers_pkey primary key (id),
  constraint cashiers_email_key unique (email),
  constraint cashiers_phone_key unique (phone),
  constraint cashiers_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_cashiers_user_id on public.cashiers using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_cashiers_printer_settings on public.cashiers using btree (is_print_server, share_printer_mode) TABLESPACE pg_default
where
  (
    (is_print_server = true)
    or (share_printer_mode = true)
  );

create table public.customers (
  id uuid not null default gen_random_uuid (),
  phone character varying(20) not null,
  email character varying(255) null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  addressline text null,
  user_id uuid null,
  full_name text null,
  account_balance numeric(10, 2) null default 0,
  credit_limit numeric(10, 2) null default 0,
  last_payment_date date null,
  last_payment_amount numeric(10, 2) null,
  password text null,
  login_type text null default 'web'::text,
  constraint customers_pkey primary key (id),
  constraint customers_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint customers_login_type_check check (
    (
      login_type = any (array['web'::text, 'software'::text])
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_customers_phone on public.customers using btree (phone) TABLESPACE pg_default;

create index IF not exists idx_customers_user_id on public.customers using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_customers_balance on public.customers using btree (user_id, account_balance) TABLESPACE pg_default
where
  (account_balance > (0)::numeric);

create table public.suppliers (
  id uuid not null default gen_random_uuid (),
  name character varying(255) not null,
  contact_person character varying(255) null,
  phone character varying(50) null,
  email character varying(255) null,
  address text null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  user_id uuid null,
  opening_amount numeric(12, 2) null default 0,
  constraint suppliers_pkey primary key (id),
  constraint suppliers_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_suppliers_user_id on public.suppliers using btree (user_id) TABLESPACE pg_default;

create table public.inventory_categories (
  id uuid not null default gen_random_uuid (),
  name character varying(255) not null,
  description text null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  user_id uuid null,
  constraint inventory_categories_pkey primary key (id),
  constraint inventory_categories_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_inventory_categories_user_id on public.inventory_categories using btree (user_id) TABLESPACE pg_default;

create unique INDEX IF not exists idx_inventory_categories_name_user on public.inventory_categories using btree (user_id, name) TABLESPACE pg_default;

create table public.expense_categories (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  name character varying(255) not null,
  description text null,
  created_at timestamp with time zone null default now(),
  icon character varying(50) null default 'Package'::character varying,
  color character varying(7) null default '#8B5CF6'::character varying,
  updated_at timestamp with time zone null default now(),
  constraint expense_categories_pkey primary key (id),
  constraint expense_categories_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_expense_categories_user_id on public.expense_categories using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_expense_categories_user on public.expense_categories using btree (user_id) TABLESPACE pg_default;

create table public.delivery_boys (
  id uuid not null default extensions.uuid_generate_v4 (),
  name text not null,
  phone text null,
  email text null,
  address text null,
  vehicle_type text null,
  license_number text null,
  status text null default 'active'::text,
  created_at timestamp with time zone null default timezone ('utc'::text, now()),
  updated_at timestamp with time zone null default timezone ('utc'::text, now()),
  user_id uuid null,
  constraint delivery_boys_pkey primary key (id),
  constraint delivery_boys_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_delivery_boys_name on public.delivery_boys using btree (name) TABLESPACE pg_default;

create index IF not exists idx_delivery_boys_status on public.delivery_boys using btree (status) TABLESPACE pg_default;

create index IF not exists idx_delivery_boys_user_id on public.delivery_boys using btree (user_id) TABLESPACE pg_default;

create table public.tables (
  id uuid not null default gen_random_uuid (),
  table_number character varying(50) not null,
  table_name character varying(100) null,
  capacity integer not null default 4,
  status character varying(20) not null default 'available'::character varying,
  location character varying(100) null,
  is_active boolean not null default true,
  user_id uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint tables_pkey primary key (id),
  constraint tables_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint tables_status_check check (
    (
      (status)::text = any (
        (
          array[
            'available'::character varying,
            'occupied'::character varying,
            'reserved'::character varying,
            'maintenance'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_tables_user_id on public.tables using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_tables_status on public.tables using btree (status) TABLESPACE pg_default;

create table public.linked_stores (
  id uuid not null default gen_random_uuid (),
  parent_user_id uuid not null,
  linked_user_id uuid not null,
  brand_name character varying(255) not null,
  is_active boolean not null default true,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint linked_stores_pkey primary key (id),
  constraint linked_stores_unique unique (parent_user_id, linked_user_id),
  constraint linked_stores_linked_user_fkey foreign KEY (linked_user_id) references users (id) on delete CASCADE,
  constraint linked_stores_parent_user_fkey foreign KEY (parent_user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_linked_stores_parent on public.linked_stores using btree (parent_user_id) TABLESPACE pg_default;

create index IF not exists idx_linked_stores_linked on public.linked_stores using btree (linked_user_id) TABLESPACE pg_default;

create table public.notification_settings (
  id uuid not null default gen_random_uuid (),
  email_enabled boolean null default false,
  email_addresses text[] null,
  low_stock_alerts boolean null default true,
  expiry_alerts boolean null default true,
  expiry_days_before integer null default 7,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  user_id uuid null,
  constraint notification_settings_pkey primary key (id),
  constraint notification_settings_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_notification_settings_user_id on public.notification_settings using btree (user_id) TABLESPACE pg_default;

create table public.audit_logs (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  action character varying(50) not null,
  table_name character varying(100) not null,
  record_id uuid null,
  old_values jsonb null,
  new_values jsonb null,
  description text null,
  ip_address character varying(50) null,
  created_at timestamp with time zone null default now(),
  constraint audit_logs_pkey primary key (id),
  constraint audit_logs_user_id_fkey foreign KEY (user_id) references users (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_audit_logs_user_id on public.audit_logs using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_audit_logs_table_name on public.audit_logs using btree (table_name) TABLESPACE pg_default;

create index IF not exists idx_audit_logs_created_at on public.audit_logs using btree (created_at desc) TABLESPACE pg_default;

create index IF not exists idx_audit_logs_action on public.audit_logs using btree (action) TABLESPACE pg_default;

create table public.network_print_jobs (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  print_data jsonb not null,
  status character varying(20) not null default 'pending'::character varying,
  created_at timestamp with time zone not null default now(),
  completed_at timestamp with time zone null,
  error_message text null,
  constraint network_print_jobs_pkey primary key (id),
  constraint network_print_jobs_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint network_print_jobs_status_check check (
    (
      (status)::text = any (
        (
          array[
            'pending'::character varying,
            'processing'::character varying,
            'completed'::character varying,
            'failed'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_network_print_jobs_user_id on public.network_print_jobs using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_network_print_jobs_status on public.network_print_jobs using btree (status) TABLESPACE pg_default;

create index IF not exists idx_network_print_jobs_created_at on public.network_print_jobs using btree (created_at desc) TABLESPACE pg_default;

create table public.printers (
  id uuid not null default gen_random_uuid (),
  created_by uuid not null,
  name character varying(255) not null,
  connection_type character varying(20) not null default 'ethernet'::character varying,
  ip_address character varying(15) null,
  port integer null default 9100,
  usb_device_path character varying(500) null,
  usb_device_name character varying(255) null,
  usb_vendor_id character varying(10) null,
  usb_product_id character varying(10) null,
  model character varying(255) null,
  printer_type character varying(100) null default 'thermal'::character varying,
  is_default boolean null default false,
  is_active boolean null default true,
  connection_status character varying(50) null default 'disconnected'::character varying,
  last_connected_at timestamp with time zone null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint printers_pkey primary key (id),
  constraint printers_created_by_fkey foreign KEY (created_by) references users (id) on delete CASCADE,
  constraint ethernet_requires_ip check (
    (
      ((connection_type)::text <> 'ethernet'::text)
      or (ip_address is not null)
    )
  ),
  constraint printers_connection_type_check check (
    (
      (connection_type)::text = any (
        (
          array[
            'ethernet'::character varying,
            'usb'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint usb_requires_path check (
    (
      ((connection_type)::text <> 'usb'::text)
      or (usb_device_path is not null)
    )
  ),
  constraint valid_port check (
    (
      (port is null)
      or (
        (port > 0)
        and (port <= 65535)
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_printers_created_by on public.printers using btree (created_by) TABLESPACE pg_default;

create index IF not exists idx_printers_active on public.printers using btree (is_active) TABLESPACE pg_default
where
  (is_active = true);

create index IF not exists idx_printers_connection_type on public.printers using btree (connection_type) TABLESPACE pg_default;

create index IF not exists idx_printers_ip_port on public.printers using btree (ip_address, port) TABLESPACE pg_default;

create index IF not exists idx_printers_usb_device on public.printers using btree (usb_device_path) TABLESPACE pg_default
where
  ((connection_type)::text = 'usb'::text);

create unique INDEX IF not exists idx_unique_printer_name_per_user on public.printers using btree (created_by, name) TABLESPACE pg_default
where
  (is_active = true);

create unique INDEX IF not exists idx_unique_ethernet_per_user on public.printers using btree (created_by, ip_address, port) TABLESPACE pg_default
where
  (
    (is_active = true)
    and ((connection_type)::text = 'ethernet'::text)
  );

create unique INDEX IF not exists idx_unique_usb_per_user on public.printers using btree (created_by, usb_device_path) TABLESPACE pg_default
where
  (
    (is_active = true)
    and ((connection_type)::text = 'usb'::text)
  );

create index IF not exists idx_printers_default_per_user on public.printers using btree (created_by, is_default) TABLESPACE pg_default
where
  (is_default = true);

create table public.unit_conversions (
  id uuid not null default gen_random_uuid (),
  from_unit_id uuid not null,
  to_unit_id uuid not null,
  conversion_factor numeric(20, 10) not null,
  user_id uuid not null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint unit_conversions_pkey primary key (id),
  constraint unit_conversions_user_from_to_key unique (user_id, from_unit_id, to_unit_id),
  constraint unit_conversions_from_unit_id_fkey foreign KEY (from_unit_id) references units (id) on delete CASCADE,
  constraint unit_conversions_to_unit_id_fkey foreign KEY (to_unit_id) references units (id) on delete CASCADE,
  constraint unit_conversions_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_unit_conversions_user_id on public.unit_conversions using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_unit_conversions_from_unit on public.unit_conversions using btree (from_unit_id) TABLESPACE pg_default;

create index IF not exists idx_unit_conversions_to_unit on public.unit_conversions using btree (to_unit_id) TABLESPACE pg_default;

create table public.website_configurations (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  store_name character varying(255) not null,
  store_slug character varying(255) null,
  logo_url character varying(512) null,
  cover_image_url character varying(512) null,
  favicon_url character varying(512) null,
  description text null,
  terms_conditions_url character varying(512) null,
  privacy_policy_url character varying(512) null,
  refund_policy_url character varying(512) null,
  allow_takeaway boolean null default true,
  allow_delivery boolean null default true,
  opening_time time without time zone null,
  closing_time time without time zone null,
  is_store_open boolean null default true,
  timezone character varying(100) null default 'Asia/Karachi'::character varying,
  address text null,
  city character varying(100) null,
  state character varying(100) null,
  country character varying(100) null default 'Pakistan'::character varying,
  postal_code character varying(20) null,
  latitude numeric(10, 7) null,
  longitude numeric(10, 7) null,
  support_phone character varying(50) null,
  support_email character varying(150) null,
  whatsapp_number character varying(50) null,
  facebook_url character varying(255) null,
  instagram_url character varying(255) null,
  twitter_url character varying(255) null,
  tiktok_url character varying(255) null,
  currency_code character varying(10) null default 'PKR'::character varying,
  currency_symbol character varying(5) null default 'Rs'::character varying,
  tax_percentage numeric(5, 2) null default 0.00,
  delivery_fee numeric(8, 2) null default 0.00,
  minimum_order_amount numeric(8, 2) null default 0.00,
  estimated_delivery_time character varying(50) null,
  free_delivery_above numeric(8, 2) null,
  meta_title character varying(255) null,
  meta_description character varying(500) null,
  maintenance_mode boolean null default false,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  theme_color character varying(7) null default '#EF4444'::character varying,
  slider_images text[] null default array[]::text[],
  footer_logo_shape character varying(20) null default 'rounded'::character varying,
  footer_logo_bg_color character varying(7) null default '#FFFFFF'::character varying,
  footer_width character varying(20) null default 'full'::character varying,
  footer_bg_color character varying(7) null default '#1F2937'::character varying,
  footer_text_color character varying(7) null default '#FFFFFF'::character varying,
  pos_charges numeric(8, 2) null default 0.00,
  about_content text null,
  terms_conditions_content text null,
  privacy_policy_content text null,
  refund_policy_content text null,
  constraint website_configurations_pkey primary key (id),
  constraint website_configurations_store_slug_key unique (store_slug),
  constraint website_configurations_user_id_key unique (user_id),
  constraint website_configurations_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_website_configurations_user_id on public.website_configurations using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_website_configurations_store_slug on public.website_configurations using btree (store_slug) TABLESPACE pg_default;

create index IF not exists idx_website_configurations_is_store_open on public.website_configurations using btree (is_store_open) TABLESPACE pg_default;

create table public.reservations (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  customer_name character varying(255) not null,
  number_of_people integer not null,
  phone character varying(20) not null,
  reservation_date date not null,
  reservation_time time without time zone not null,
  table_no character varying(50) null,
  status character varying(20) null default 'Confirmed'::character varying,
  notes text null,
  created_at timestamp with time zone null default now(),
  constraint reservations_pkey primary key (id),
  constraint reservations_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint reservations_status_check check (
    (
      (status)::text = any (
        (
          array[
            'Confirmed'::character varying,
            'Cancelled'::character varying,
            'Completed'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_reservations_user_id on public.reservations using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_reservations_date on public.reservations using btree (reservation_date) TABLESPACE pg_default;

create table public.loyalty_rules (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  rule_name character varying(255) not null,
  description text null,
  is_active boolean null default true,
  priority integer null default 0,
  start_date timestamp with time zone null,
  end_date timestamp with time zone null,
  conditions jsonb not null default '{}'::jsonb,
  rewards jsonb not null,
  max_points_per_order integer null,
  max_points_per_day integer null,
  max_uses_per_customer integer null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint loyalty_rules_pkey primary key (id),
  constraint loyalty_rules_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_loyalty_rules_user_id on public.loyalty_rules using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_loyalty_rules_is_active on public.loyalty_rules using btree (is_active) TABLESPACE pg_default;

create index IF not exists idx_loyalty_rules_dates on public.loyalty_rules using btree (start_date, end_date) TABLESPACE pg_default;

create index IF not exists idx_loyalty_rules_priority on public.loyalty_rules using btree (priority desc) TABLESPACE pg_default;

create index IF not exists idx_loyalty_rules_conditions on public.loyalty_rules using gin (conditions) TABLESPACE pg_default;

-- ===================== LEVEL 2: Depends on level 1 =====================

create table public.categories (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  menu_id uuid null,
  name character varying(255) not null,
  subtitle text null,
  image_url text null,
  sort_order integer null default 0,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  enable_for_pos boolean null default true,
  enable_for_web boolean null default true,
  constraint categories_pkey primary key (id),
  constraint categories_menu_id_fkey foreign KEY (menu_id) references menus (id) on delete CASCADE,
  constraint categories_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_categories_menu_id on public.categories using btree (menu_id) TABLESPACE pg_default;

create index IF not exists idx_categories_user_id on public.categories using btree (user_id) TABLESPACE pg_default;

create table public.cashier_sessions (
  id uuid not null default gen_random_uuid (),
  cashier_id uuid null,
  user_id uuid null,
  login_time timestamp with time zone not null default now(),
  logout_time timestamp with time zone null,
  device_info text null,
  is_active boolean null default true,
  created_at timestamp with time zone null default now(),
  constraint cashier_sessions_pkey primary key (id),
  constraint cashier_sessions_cashier_id_fkey foreign KEY (cashier_id) references cashiers (id) on delete CASCADE,
  constraint cashier_sessions_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_cashier_sessions_cashier on public.cashier_sessions using btree (cashier_id) TABLESPACE pg_default;

create index IF not exists idx_cashier_sessions_user on public.cashier_sessions using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_cashier_sessions_active on public.cashier_sessions using btree (is_active) TABLESPACE pg_default;

create table public.cashier_permissions (
  id uuid not null default gen_random_uuid (),
  cashier_id uuid not null,
  permission_id uuid not null,
  granted_by uuid null,
  granted_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint cashier_permissions_pkey primary key (id),
  constraint cashier_permissions_cashier_id_permission_id_key unique (cashier_id, permission_id),
  constraint cashier_permissions_cashier_id_fkey foreign KEY (cashier_id) references cashiers (id) on delete CASCADE,
  constraint cashier_permissions_granted_by_fkey foreign KEY (granted_by) references users (id),
  constraint cashier_permissions_permission_id_fkey foreign KEY (permission_id) references permissions (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_cashier_permissions_cashier on public.cashier_permissions using btree (cashier_id) TABLESPACE pg_default;

create index IF not exists idx_cashier_permissions_permission on public.cashier_permissions using btree (permission_id) TABLESPACE pg_default;

create table public.deals (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  name character varying(255) not null,
  description text null,
  price numeric(10, 2) not null,
  image_url text null,
  is_active boolean null default true,
  sort_order integer null default 0,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  start_date timestamp with time zone null,
  end_date timestamp with time zone null,
  enable_for_pos boolean null default true,
  enable_for_web boolean null default true,
  constraint deals_pkey primary key (id),
  constraint deals_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint check_deal_date_range check (
    (
      (start_date is null)
      or (end_date is null)
      or (end_date > start_date)
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_deals_user_id on public.deals using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_deals_is_active on public.deals using btree (is_active) TABLESPACE pg_default;

create index IF not exists idx_deals_sort_order on public.deals using btree (sort_order) TABLESPACE pg_default;

create table public.expense_subcategories (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  category_id uuid null,
  name character varying(255) not null,
  description text null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint expense_subcategories_pkey primary key (id),
  constraint expense_subcategories_user_id_category_id_name_key unique (user_id, category_id, name),
  constraint expense_subcategories_category_id_fkey foreign KEY (category_id) references expense_categories (id) on delete CASCADE,
  constraint expense_subcategories_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_expense_subcategories_user_id on public.expense_subcategories using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_expense_subcategories_category_id on public.expense_subcategories using btree (category_id) TABLESPACE pg_default;

create index IF not exists idx_expense_subcategories_user on public.expense_subcategories using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_expense_subcategories_category on public.expense_subcategories using btree (category_id) TABLESPACE pg_default;

create table public.customer_addresses (
  id uuid not null default gen_random_uuid (),
  customer_id uuid not null,
  label character varying(50) null default 'Home'::character varying,
  address_line text not null,
  is_default boolean null default false,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint customer_addresses_pkey primary key (id),
  constraint customer_addresses_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_customer_addresses_customer_id on public.customer_addresses using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_customer_addresses_default on public.customer_addresses using btree (customer_id, is_default) TABLESPACE pg_default;

create table public.customer_loyalty_points (
  id uuid not null default gen_random_uuid (),
  customer_id uuid not null,
  user_id uuid not null,
  total_points_earned numeric(10, 2) null default 0,
  points_redeemed numeric(10, 2) null default 0,
  current_balance numeric(10, 2) null default 0,
  loyalty_tier character varying(50) null default 'BRONZE'::character varying,
  last_earned_at timestamp with time zone null,
  last_redeemed_at timestamp with time zone null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint customer_loyalty_points_pkey primary key (id),
  constraint unique_customer_loyalty unique (customer_id, user_id),
  constraint customer_loyalty_points_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE,
  constraint customer_loyalty_points_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_customer_loyalty_customer_id on public.customer_loyalty_points using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_customer_loyalty_user_id on public.customer_loyalty_points using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_customer_loyalty_balance on public.customer_loyalty_points using btree (current_balance) TABLESPACE pg_default;

create table public.customer_payments (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  customer_id uuid not null,
  payment_number serial not null,
  payment_date date not null default CURRENT_DATE,
  payment_time time without time zone not null default CURRENT_TIME,
  amount_received numeric(10, 2) not null,
  payment_method character varying(50) not null,
  amount_settled numeric(10, 2) not null default 0,
  amount_unapplied numeric(10, 2) not null default 0,
  reference_number character varying(100) null,
  notes text null,
  received_by uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint customer_payments_pkey primary key (id),
  constraint customer_payments_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE,
  constraint customer_payments_received_by_fkey foreign KEY (received_by) references users (id) on delete set null,
  constraint customer_payments_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint customer_payments_payment_method_check check (
    (
      (payment_method)::text = any (
        (
          array[
            'Cash'::character varying,
            'EasyPaisa'::character varying,
            'JazzCash'::character varying,
            'Bank'::character varying,
            'Card'::character varying,
            'Account'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint customer_payments_amount_received_check check ((amount_received > (0)::numeric)),
  constraint customer_payments_settlement_valid check (
    (
      (amount_settled + amount_unapplied) = amount_received
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_payments_customer on public.customer_payments using btree (customer_id, payment_date desc) TABLESPACE pg_default;

create index IF not exists idx_payments_user_id on public.customer_payments using btree (user_id) TABLESPACE pg_default;

create unique INDEX IF not exists idx_payments_number_user on public.customer_payments using btree (user_id, payment_number) TABLESPACE pg_default;

create table public.supplier_payments (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  supplier_id uuid not null,
  payment_number serial not null,
  payment_date date not null default CURRENT_DATE,
  payment_time time without time zone not null default CURRENT_TIME,
  amount_paid numeric(10, 2) not null,
  payment_method character varying(50) not null,
  amount_settled numeric(10, 2) not null default 0,
  amount_unapplied numeric(10, 2) not null default 0,
  reference_number character varying(100) null,
  bank_name character varying(100) null,
  account_number character varying(50) null,
  notes text null,
  paid_by uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint supplier_payments_pkey primary key (id),
  constraint supplier_payments_paid_by_fkey foreign KEY (paid_by) references users (id) on delete set null,
  constraint supplier_payments_supplier_id_fkey foreign KEY (supplier_id) references suppliers (id) on delete CASCADE,
  constraint supplier_payments_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint supplier_payments_payment_method_check check (
    (
      (payment_method)::text = any (
        array[
          ('Cash'::character varying)::text,
          ('EasyPaisa'::character varying)::text,
          ('JazzCash'::character varying)::text,
          ('Bank'::character varying)::text,
          ('Cheque'::character varying)::text
        ]
      )
    )
  ),
  constraint supplier_payments_amount_paid_check check ((amount_paid > (0)::numeric)),
  constraint supplier_payments_settlement_valid check (
    ((amount_settled + amount_unapplied) = amount_paid)
  )
) TABLESPACE pg_default;

create index IF not exists idx_supplier_payments_supplier on public.supplier_payments using btree (supplier_id, payment_date desc) TABLESPACE pg_default;

create index IF not exists idx_supplier_payments_user_id on public.supplier_payments using btree (user_id) TABLESPACE pg_default;

create unique INDEX IF not exists idx_supplier_payments_number_user on public.supplier_payments using btree (user_id, payment_number) TABLESPACE pg_default;

create index IF not exists idx_supplier_payments_date on public.supplier_payments using btree (payment_date desc) TABLESPACE pg_default;

create table public.inventory_items (
  id uuid not null default gen_random_uuid (),
  name character varying(255) not null,
  category_id uuid null,
  unit_id uuid null,
  current_stock numeric(10, 3) null default 0,
  minimum_stock numeric(10, 3) null default 0,
  cost_per_unit numeric(10, 2) null default 0,
  average_cost numeric(10, 2) null default 0,
  total_value numeric(10, 2) null default 0,
  last_purchase_date date null,
  supplier_id uuid null,
  status character varying(50) null default 'normal'::character varying,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  sku character varying(100) not null default ''::character varying,
  user_id uuid null,
  order_type_id uuid null,
  is_order_inventory boolean null default false,
  order_quantity numeric(10, 3) null default 1,
  constraint inventory_items_pkey primary key (id),
  constraint inventory_items_category_id_fkey foreign KEY (category_id) references inventory_categories (id) on delete set null,
  constraint inventory_items_order_type_id_fkey foreign KEY (order_type_id) references order_types (id) on delete set null,
  constraint inventory_items_supplier_id_fkey foreign KEY (supplier_id) references suppliers (id) on delete set null,
  constraint inventory_items_unit_id_fkey foreign KEY (unit_id) references units (id) on delete RESTRICT,
  constraint inventory_items_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_inventory_items_category on public.inventory_items using btree (category_id) TABLESPACE pg_default;

create index IF not exists idx_inventory_items_status on public.inventory_items using btree (status) TABLESPACE pg_default;

create index IF not exists idx_inventory_items_sku on public.inventory_items using btree (sku) TABLESPACE pg_default;

create index IF not exists idx_inventory_items_order_type on public.inventory_items using btree (order_type_id) TABLESPACE pg_default;

create index IF not exists idx_inventory_items_order_inventory on public.inventory_items using btree (user_id, is_order_inventory) TABLESPACE pg_default
where
  (is_order_inventory = true);

create index IF not exists idx_inventory_items_user_id on public.inventory_items using btree (user_id) TABLESPACE pg_default;

create unique INDEX IF not exists idx_inventory_items_sku_user on public.inventory_items using btree (user_id, sku) TABLESPACE pg_default;

create table public.message_status (
  id uuid not null default gen_random_uuid (),
  campaign_id uuid null,
  phone_number text not null,
  first_name text null,
  last_name text null,
  message_sent text null,
  status text null default 'pending'::text,
  error_message text null,
  sent_at timestamp with time zone null,
  created_at timestamp with time zone null default now(),
  constraint message_status_pkey primary key (id),
  constraint message_status_campaign_id_fkey foreign KEY (campaign_id) references marketing_campaigns (id) on delete CASCADE,
  constraint message_status_status_check check (
    (
      status = any (
        array['pending'::text, 'sent'::text, 'failed'::text]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_message_status_campaign on public.message_status using btree (campaign_id) TABLESPACE pg_default;

create index IF not exists idx_message_status_phone on public.message_status using btree (phone_number) TABLESPACE pg_default;

create table public.loyalty_rule_usage (
  id uuid not null default gen_random_uuid (),
  rule_id uuid not null,
  customer_id uuid not null,
  user_id uuid not null,
  usage_count integer null default 0,
  total_points_earned numeric(10, 2) null default 0,
  first_used_at timestamp with time zone null,
  last_used_at timestamp with time zone null,
  last_usage_date date null,
  daily_points_earned numeric(10, 2) null default 0,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint loyalty_rule_usage_pkey primary key (id),
  constraint unique_rule_customer unique (rule_id, customer_id),
  constraint loyalty_rule_usage_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE,
  constraint loyalty_rule_usage_rule_id_fkey foreign KEY (rule_id) references loyalty_rules (id) on delete CASCADE,
  constraint loyalty_rule_usage_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_rule_usage_rule_id on public.loyalty_rule_usage using btree (rule_id) TABLESPACE pg_default;

create index IF not exists idx_rule_usage_customer_id on public.loyalty_rule_usage using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_rule_usage_user_id on public.loyalty_rule_usage using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_rule_usage_last_date on public.loyalty_rule_usage using btree (last_usage_date) TABLESPACE pg_default;

-- ===================== LEVEL 3: Depends on level 2 =====================

create table public.products (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  category_id uuid null,
  name character varying(255) not null,
  description text null,
  image_url text null,
  base_price numeric(10, 2) not null default 0,
  discount_percentage numeric(5, 2) null default 0,
  tax_rate numeric(5, 2) null default 0,
  ingredients text null,
  is_active boolean null default true,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  enable_for_pos boolean null default true,
  enable_for_web boolean null default true,
  constraint products_pkey primary key (id),
  constraint products_category_id_fkey foreign KEY (category_id) references categories (id) on delete CASCADE,
  constraint products_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_products_category_id on public.products using btree (category_id) TABLESPACE pg_default;

create index IF not exists idx_products_user_id on public.products using btree (user_id) TABLESPACE pg_default;

create table public.expenses (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  amount numeric(10, 2) not null,
  payment_method character varying(50) not null,
  category character varying(255) null,
  subcategory character varying(255) null,
  description text null,
  receipt_image_url text null,
  expense_date date not null default CURRENT_DATE,
  expense_time time without time zone not null default CURRENT_TIME,
  created_at timestamp with time zone null default now(),
  category_id uuid null,
  subcategory_id uuid null,
  tax_rate numeric(5, 2) null default 0,
  tax_amount numeric(10, 2) null default 0,
  total_amount numeric(10, 2) null,
  updated_at timestamp with time zone null default now(),
  constraint expenses_pkey primary key (id),
  constraint expenses_category_id_fkey foreign KEY (category_id) references expense_categories (id),
  constraint expenses_subcategory_id_fkey foreign KEY (subcategory_id) references expense_subcategories (id),
  constraint expenses_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint expenses_payment_method_check check (
    (
      (payment_method)::text = any (
        (
          array[
            'Cash'::character varying,
            'EasyPaisa'::character varying,
            'JazzCash'::character varying,
            'Bank'::character varying,
            'Unpaid'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_expenses_user_id on public.expenses using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_date on public.expenses using btree (expense_date) TABLESPACE pg_default;

create index IF not exists idx_expenses_category on public.expenses using btree (category_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_subcategory on public.expenses using btree (subcategory_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_payment on public.expenses using btree (payment_method) TABLESPACE pg_default;

create table public.notifications (
  id uuid not null default gen_random_uuid (),
  type character varying(50) not null,
  title character varying(255) not null,
  message text not null,
  inventory_item_id uuid null,
  severity character varying(20) null default 'info'::character varying,
  is_read boolean null default false,
  created_at timestamp with time zone null default now(),
  user_id uuid null,
  constraint notifications_pkey primary key (id),
  constraint notifications_inventory_item_id_fkey foreign KEY (inventory_item_id) references inventory_items (id) on delete CASCADE,
  constraint notifications_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_notifications_item on public.notifications using btree (inventory_item_id) TABLESPACE pg_default;

create index IF not exists idx_notifications_read on public.notifications using btree (is_read) TABLESPACE pg_default;

create index IF not exists idx_notifications_created on public.notifications using btree (created_at) TABLESPACE pg_default;

create index IF not exists idx_notifications_type on public.notifications using btree (type) TABLESPACE pg_default;

create index IF not exists idx_notifications_user_id on public.notifications using btree (user_id) TABLESPACE pg_default;

create table public.stock_history (
  id uuid not null default gen_random_uuid (),
  inventory_item_id uuid null,
  transaction_type character varying(50) not null,
  quantity numeric(10, 3) not null,
  cost_per_unit numeric(10, 2) null,
  total_cost numeric(10, 2) null,
  supplier_id uuid null,
  batch_number character varying(100) null,
  expiry_date date null,
  notes text null,
  before_stock numeric(10, 3) null,
  after_stock numeric(10, 3) null,
  created_at timestamp with time zone null default now(),
  reference_id uuid null,
  user_id uuid null,
  constraint stock_history_pkey primary key (id),
  constraint stock_history_inventory_item_id_fkey foreign KEY (inventory_item_id) references inventory_items (id) on delete CASCADE,
  constraint stock_history_supplier_id_fkey foreign KEY (supplier_id) references suppliers (id) on delete set null,
  constraint stock_history_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_stock_history_item on public.stock_history using btree (inventory_item_id) TABLESPACE pg_default;

create index IF not exists idx_stock_history_date on public.stock_history using btree (created_at) TABLESPACE pg_default;

create index IF not exists idx_stock_history_reference on public.stock_history using btree (reference_id) TABLESPACE pg_default;

create index IF not exists idx_stock_history_user_id on public.stock_history using btree (user_id) TABLESPACE pg_default;

create table public.supplier_ledger (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  supplier_id uuid not null,
  transaction_type character varying(20) not null,
  transaction_date date not null default CURRENT_DATE,
  transaction_time time without time zone not null default CURRENT_TIME,
  opening_amount numeric(10, 2) null default 0.00,
  amount numeric(10, 2) not null,
  balance_before numeric(10, 2) not null default 0,
  balance_after numeric(10, 2) not null,
  stock_history_id uuid null,
  payment_id uuid null,
  inventory_item_id uuid null,
  description text not null,
  invoice_number character varying(100) null,
  notes text null,
  created_by uuid null,
  created_at timestamp with time zone null default now(),
  constraint supplier_ledger_pkey primary key (id),
  constraint supplier_ledger_created_by_fkey foreign KEY (created_by) references users (id) on delete set null,
  constraint supplier_ledger_inventory_item_id_fkey foreign KEY (inventory_item_id) references inventory_items (id) on delete set null,
  constraint supplier_ledger_payment_id_fkey foreign KEY (payment_id) references supplier_payments (id) on delete set null,
  constraint supplier_ledger_stock_history_id_fkey foreign KEY (stock_history_id) references stock_history (id) on delete set null,
  constraint supplier_ledger_supplier_id_fkey foreign KEY (supplier_id) references suppliers (id) on delete CASCADE,
  constraint supplier_ledger_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint supplier_ledger_transaction_type_check check (
    (
      (transaction_type)::text = any (
        array[
          ('debit'::character varying)::text,
          ('credit'::character varying)::text,
          ('adjustment'::character varying)::text
        ]
      )
    )
  ),
  constraint supplier_ledger_amount_check check ((amount > (0)::numeric))
) TABLESPACE pg_default;

create index IF not exists idx_supplier_ledger_supplier_date on public.supplier_ledger using btree (
  supplier_id,
  transaction_date desc,
  transaction_time desc
) TABLESPACE pg_default;

create index IF not exists idx_supplier_ledger_user_id on public.supplier_ledger using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_supplier_ledger_stock_history_id on public.supplier_ledger using btree (stock_history_id) TABLESPACE pg_default;

create index IF not exists idx_supplier_ledger_payment_id on public.supplier_ledger using btree (payment_id) TABLESPACE pg_default;

create index IF not exists idx_supplier_ledger_inventory_item_id on public.supplier_ledger using btree (inventory_item_id) TABLESPACE pg_default;

create index IF not exists idx_supplier_ledger_transaction_type on public.supplier_ledger using btree (transaction_type) TABLESPACE pg_default;

create index IF not exists idx_supplier_ledger_invoice on public.supplier_ledger using btree (invoice_number) TABLESPACE pg_default;

-- ===================== LEVEL 4: Depends on level 3 =====================

create table public.product_variants (
  id uuid not null default gen_random_uuid (),
  product_id uuid null,
  name character varying(255) not null,
  price numeric(10, 2) not null,
  sort_order integer null default 0,
  created_at timestamp with time zone null default now(),
  user_id uuid null,
  constraint product_variants_pkey primary key (id),
  constraint product_variants_product_id_fkey foreign KEY (product_id) references products (id) on delete CASCADE,
  constraint product_variants_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_product_variants_user_id on public.product_variants using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_product_variants_product_id on public.product_variants using btree (product_id) TABLESPACE pg_default;

create table public.loyalty_redemption_options (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  name character varying(255) not null,
  description text null,
  points_required numeric(10, 2) not null,
  redemption_type character varying(50) not null,
  discount_amount numeric(10, 2) null,
  discount_percent numeric(5, 2) null,
  product_id uuid null,
  deal_id uuid null,
  max_redemptions_per_customer integer null,
  min_order_amount numeric(12, 2) null,
  is_active boolean null default true,
  valid_from timestamp with time zone null,
  valid_until timestamp with time zone null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint loyalty_redemption_options_pkey primary key (id),
  constraint loyalty_redemption_options_deal_id_fkey foreign KEY (deal_id) references deals (id) on delete set null,
  constraint loyalty_redemption_options_product_id_fkey foreign KEY (product_id) references products (id) on delete set null,
  constraint loyalty_redemption_options_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_redemption_user_id on public.loyalty_redemption_options using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_redemption_is_active on public.loyalty_redemption_options using btree (is_active) TABLESPACE pg_default;

-- =====================================================================
-- FIXED: orders.amount_due generated column
-- Was:   amount_due numeric GENERATED ALWAYS AS (...) STORED (10, 2) null
-- Fixed: amount_due numeric(10, 2) GENERATED ALWAYS AS (...) STORED
-- =====================================================================

create table public.orders (
  id uuid not null default gen_random_uuid (),
  user_id uuid null,
  cashier_id uuid null,
  customer_id uuid null,
  order_number character varying(50) not null,
  order_type character varying(20) not null,
  subtotal numeric(10, 2) not null default 0,
  discount_amount numeric(10, 2) null default 0,
  discount_percentage numeric(5, 2) null default 0,
  tax_amount numeric(10, 2) null default 0,
  delivery_charges numeric(10, 2) null default 0,
  total_amount numeric(10, 2) not null,
  payment_method character varying(50) not null,
  payment_status character varying(20) null default 'Pending'::character varying,
  order_status character varying(20) null default 'Pending'::character varying,
  order_instructions text null,
  takeaway_time time without time zone null,
  delivery_time timestamp with time zone null,
  order_date date not null default CURRENT_DATE,
  order_time time without time zone not null default CURRENT_TIME,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  cancellation_reason character varying(255) null,
  session_id uuid null,
  modified_by_cashier_id uuid null,
  delivery_boy_id uuid null,
  table_id uuid null,
  amount_paid numeric(10, 2) null default 0,
  amount_due numeric(10, 2) GENERATED ALWAYS AS (
    total_amount - COALESCE(amount_paid, (0)::numeric)
  ) STORED,
  delivery_address text null,
  order_source character varying(20) null default 'POS'::character varying,
  original_order_source character varying(20) not null default 'POS'::character varying,
  is_approved boolean not null default true,
  approved_at timestamp with time zone null,
  approved_by_cashier_id uuid null,
  approval_notes text null,
  loyalty_points_redeemed integer null default 0,
  loyalty_discount_amount numeric(10, 2) null default 0,
  constraint orders_pkey primary key (id),
  constraint orders_order_number_key unique (order_number),
  constraint orders_customer_id_fkey foreign KEY (customer_id) references customers (id),
  constraint orders_delivery_boy_id_fkey foreign KEY (delivery_boy_id) references delivery_boys (id) on delete set null,
  constraint orders_modified_by_cashier_fkey foreign KEY (modified_by_cashier_id) references cashiers (id) on delete set null,
  constraint orders_approved_by_cashier_fkey foreign KEY (approved_by_cashier_id) references cashiers (id) on delete set null,
  constraint orders_cashier_id_fkey foreign KEY (cashier_id) references cashiers (id),
  constraint orders_session_id_fkey foreign KEY (session_id) references cashier_sessions (id) on delete set null,
  constraint orders_table_id_fkey foreign KEY (table_id) references tables (id),
  constraint orders_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint orders_payment_method_check check (
    (
      (payment_method)::text = any (
        (
          array[
            'Cash'::character varying,
            'EasyPaisa'::character varying,
            'JazzCash'::character varying,
            'Bank'::character varying,
            'Unpaid'::character varying,
            'Account'::character varying,
            'Split'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint orders_payment_status_check check (
    (
      (payment_status)::text = any (
        (
          array[
            'Pending'::character varying,
            'Paid'::character varying,
            'Partial'::character varying,
            'Refunded'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint orders_order_source_check check (
    (
      (order_source)::text = any (
        array[
          ('POS'::character varying)::text,
          ('Website'::character varying)::text,
          ('Mobile App'::character varying)::text,
          ('WhatsApp'::character varying)::text,
          ('Phone'::character varying)::text
        ]
      )
    )
  ),
  constraint orders_order_status_check check (
    (
      (order_status)::text = any (
        array[
          ('Pending'::character varying)::text,
          ('Preparing'::character varying)::text,
          ('Ready'::character varying)::text,
          ('Dispatched'::character varying)::text,
          ('Completed'::character varying)::text,
          ('Cancelled'::character varying)::text
        ]
      )
    )
  ),
  constraint orders_order_type_check check (
    (
      (order_type)::text = any (
        (
          array[
            'walkin'::character varying,
            'takeaway'::character varying,
            'delivery'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint orders_original_order_source_check check (
    (
      (original_order_source)::text = any (
        array[
          ('POS'::character varying)::text,
          ('Website'::character varying)::text,
          ('Mobile App'::character varying)::text,
          ('WhatsApp'::character varying)::text,
          ('Phone'::character varying)::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_orders_user_id on public.orders using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_orders_cashier_id on public.orders using btree (cashier_id) TABLESPACE pg_default;

create index IF not exists idx_orders_customer_id on public.orders using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_orders_date on public.orders using btree (order_date) TABLESPACE pg_default;

create index IF not exists idx_orders_table_id on public.orders using btree (table_id) TABLESPACE pg_default;

create index IF not exists idx_orders_order_source on public.orders using btree (order_source) TABLESPACE pg_default;

create index IF not exists idx_orders_delivery_boy_id on public.orders using btree (delivery_boy_id) TABLESPACE pg_default;

create index IF not exists idx_orders_original_order_source on public.orders using btree (original_order_source) TABLESPACE pg_default;

create index IF not exists idx_orders_unapproved on public.orders using btree (user_id, is_approved, created_at) TABLESPACE pg_default
where
  (is_approved = false);

-- ===================== LEVEL 5: Depends on level 4 =====================

create table public.deal_products (
  id uuid not null default gen_random_uuid (),
  deal_id uuid not null,
  name character varying(255) not null,
  description text null,
  quantity integer not null default 1,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  product_id uuid null,
  variant_id uuid null,
  allow_flavor_change boolean null default false,
  constraint deal_products_pkey primary key (id),
  constraint deal_products_deal_id_fkey foreign KEY (deal_id) references deals (id) on delete CASCADE,
  constraint deal_products_product_id_fkey foreign KEY (product_id) references products (id) on delete set null,
  constraint deal_products_variant_id_fkey foreign KEY (variant_id) references product_variants (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_deal_products_deal_id on public.deal_products using btree (deal_id) TABLESPACE pg_default;

create index IF not exists idx_deal_products_product_id on public.deal_products using btree (product_id) TABLESPACE pg_default;

create index IF not exists idx_deal_products_variant_id on public.deal_products using btree (variant_id) TABLESPACE pg_default;

create table public.product_variant_ingredients (
  id uuid not null default gen_random_uuid (),
  product_id uuid not null,
  variant_id uuid null,
  inventory_item_id uuid not null,
  quantity numeric(10, 3) not null,
  unit_id uuid not null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  user_id uuid null,
  constraint product_variant_ingredients_pkey primary key (id),
  constraint product_variant_ingredients_variant_id_inventory_item_id_key unique (variant_id, inventory_item_id),
  constraint product_variant_ingredients_inventory_item_id_fkey foreign KEY (inventory_item_id) references inventory_items (id) on delete CASCADE,
  constraint product_variant_ingredients_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint product_variant_ingredients_variant_id_fkey foreign KEY (variant_id) references product_variants (id) on delete CASCADE,
  constraint product_variant_ingredients_unit_id_fkey foreign KEY (unit_id) references units (id) on delete RESTRICT,
  constraint product_variant_ingredients_product_id_fkey foreign KEY (product_id) references products (id) on delete CASCADE,
  constraint product_variant_ingredients_quantity_check check ((quantity > (0)::numeric))
) TABLESPACE pg_default;

create index IF not exists idx_product_variant_ingredients_user_id on public.product_variant_ingredients using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_variant_ingredients_product on public.product_variant_ingredients using btree (product_id) TABLESPACE pg_default;

create index IF not exists idx_variant_ingredients_variant on public.product_variant_ingredients using btree (variant_id) TABLESPACE pg_default;

create index IF not exists idx_variant_ingredients_inventory on public.product_variant_ingredients using btree (inventory_item_id) TABLESPACE pg_default;

create table public.product_order_inventory (
  id uuid not null default gen_random_uuid (),
  product_id uuid not null,
  variant_id uuid null,
  inventory_item_id uuid not null,
  quantity numeric(10, 3) not null default 1,
  unit_id uuid not null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint product_order_inventory_pkey primary key (id),
  constraint product_order_inventory_inventory_fkey foreign KEY (inventory_item_id) references inventory_items (id) on delete CASCADE,
  constraint product_order_inventory_product_fkey foreign KEY (product_id) references products (id) on delete CASCADE,
  constraint product_order_inventory_unit_fkey foreign KEY (unit_id) references units (id) on delete RESTRICT,
  constraint product_order_inventory_variant_fkey foreign KEY (variant_id) references product_variants (id) on delete CASCADE,
  constraint product_order_inventory_quantity_check check ((quantity > (0)::numeric))
) TABLESPACE pg_default;

create index IF not exists idx_product_order_inventory_product on public.product_order_inventory using btree (product_id) TABLESPACE pg_default;

create index IF not exists idx_product_order_inventory_variant on public.product_order_inventory using btree (variant_id) TABLESPACE pg_default;

create index IF not exists idx_product_order_inventory_inventory on public.product_order_inventory using btree (inventory_item_id) TABLESPACE pg_default;

create table public.product_order_type_ingredients (
  id uuid not null default gen_random_uuid (),
  product_id uuid not null,
  variant_id uuid null,
  order_type_id uuid not null,
  inventory_item_id uuid not null,
  quantity numeric(10, 3) not null,
  unit_id uuid not null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  user_id uuid null,
  constraint product_order_type_ingredients_pkey primary key (id),
  constraint product_order_type_ingredients_unique unique (variant_id, order_type_id, inventory_item_id),
  constraint product_order_type_ingredients_product_id_fkey foreign KEY (product_id) references products (id) on delete CASCADE,
  constraint product_order_type_ingredients_inventory_item_id_fkey foreign KEY (inventory_item_id) references inventory_items (id) on delete CASCADE,
  constraint product_order_type_ingredients_order_type_id_fkey foreign KEY (order_type_id) references order_types (id) on delete RESTRICT,
  constraint product_order_type_ingredients_variant_id_fkey foreign KEY (variant_id) references product_variants (id) on delete CASCADE,
  constraint product_order_type_ingredients_unit_id_fkey foreign KEY (unit_id) references units (id) on delete RESTRICT,
  constraint product_order_type_ingredients_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint product_order_type_ingredients_quantity_check check ((quantity > (0)::numeric))
) TABLESPACE pg_default;

create index IF not exists idx_product_order_type_ingredients_user_id on public.product_order_type_ingredients using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_order_type_ingredients_product on public.product_order_type_ingredients using btree (product_id) TABLESPACE pg_default;

create index IF not exists idx_order_type_ingredients_variant on public.product_order_type_ingredients using btree (variant_id) TABLESPACE pg_default;

create index IF not exists idx_order_type_ingredients_order_type on public.product_order_type_ingredients using btree (order_type_id) TABLESPACE pg_default;

create index IF not exists idx_order_type_ingredients_inventory on public.product_order_type_ingredients using btree (inventory_item_id) TABLESPACE pg_default;

create table public.order_items (
  id uuid not null default gen_random_uuid (),
  order_id uuid null,
  product_id uuid null,
  variant_id uuid null,
  product_name character varying(255) not null,
  variant_name character varying(255) null,
  base_price numeric(10, 2) not null,
  variant_price numeric(10, 2) null default 0,
  final_price numeric(10, 2) not null,
  quantity integer not null default 1,
  total_price numeric(10, 2) not null,
  created_at timestamp with time zone null default now(),
  is_deal boolean null default false,
  deal_id uuid null,
  deal_products text null,
  user_id uuid null,
  item_instructions text null,
  constraint order_items_pkey primary key (id),
  constraint order_items_deal_id_fkey foreign KEY (deal_id) references deals (id) on delete set null,
  constraint order_items_order_id_fkey foreign KEY (order_id) references orders (id) on delete CASCADE,
  constraint order_items_product_id_fkey foreign KEY (product_id) references products (id) on delete set null,
  constraint order_items_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint order_items_variant_id_fkey foreign KEY (variant_id) references product_variants (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_order_items_order_id on public.order_items using btree (order_id) TABLESPACE pg_default;

create index IF not exists idx_order_items_variant on public.order_items using btree (variant_id) TABLESPACE pg_default;

create index IF not exists idx_order_items_deal_id on public.order_items using btree (deal_id) TABLESPACE pg_default;

create index IF not exists idx_order_items_user_id on public.order_items using btree (user_id) TABLESPACE pg_default;

create table public.order_history (
  id uuid not null default gen_random_uuid (),
  order_id uuid not null,
  action_type character varying(50) not null,
  cashier_id uuid null,
  user_id uuid null,
  changes jsonb null,
  notes text null,
  created_at timestamp with time zone null default now(),
  old_subtotal numeric(10, 2) null,
  new_subtotal numeric(10, 2) null,
  old_total numeric(10, 2) null,
  new_total numeric(10, 2) null,
  price_difference numeric(10, 2) null,
  constraint order_history_pkey primary key (id),
  constraint order_history_cashier_id_fkey foreign KEY (cashier_id) references cashiers (id) on delete set null,
  constraint order_history_order_id_fkey foreign KEY (order_id) references orders (id) on delete CASCADE,
  constraint order_history_user_id_fkey foreign KEY (user_id) references users (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_order_history_order on public.order_history using btree (order_id) TABLESPACE pg_default;

create index IF not exists idx_order_history_cashier on public.order_history using btree (cashier_id) TABLESPACE pg_default;

create index IF not exists idx_order_history_action on public.order_history using btree (action_type) TABLESPACE pg_default;

create index IF not exists idx_order_history_created on public.order_history using btree (created_at) TABLESPACE pg_default;

create table public.order_payment_transactions (
  id uuid not null default gen_random_uuid (),
  order_id uuid not null,
  user_id uuid not null,
  payment_method character varying(50) not null,
  amount numeric(10, 2) not null,
  transaction_date date not null default CURRENT_DATE,
  transaction_time time without time zone not null default CURRENT_TIME,
  reference_number character varying(100) null,
  notes text null,
  recorded_by uuid null,
  created_at timestamp with time zone null default now(),
  constraint order_payment_transactions_pkey primary key (id),
  constraint order_payment_transactions_order_id_fkey foreign KEY (order_id) references orders (id) on delete CASCADE,
  constraint order_payment_transactions_recorded_by_fkey foreign KEY (recorded_by) references users (id) on delete set null,
  constraint order_payment_transactions_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint order_payment_transactions_amount_check check ((amount > (0)::numeric)),
  constraint order_payment_transactions_payment_method_check check (
    (
      (payment_method)::text = any (
        (
          array[
            'Cash'::character varying,
            'EasyPaisa'::character varying,
            'JazzCash'::character varying,
            'Bank'::character varying,
            'Account'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_payment_transactions_order_id on public.order_payment_transactions using btree (order_id) TABLESPACE pg_default;

create index IF not exists idx_payment_transactions_user_id on public.order_payment_transactions using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_payment_transactions_date on public.order_payment_transactions using btree (transaction_date desc) TABLESPACE pg_default;

create index IF not exists idx_payment_transactions_method on public.order_payment_transactions using btree (payment_method) TABLESPACE pg_default;

create table public.payment_allocations (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  payment_id uuid not null,
  order_id uuid not null,
  allocated_amount numeric(10, 2) not null,
  allocation_date timestamp with time zone null default now(),
  allocated_by uuid null,
  notes text null,
  constraint payment_allocations_pkey primary key (id),
  constraint unique_payment_order unique (payment_id, order_id),
  constraint payment_allocations_order_id_fkey foreign KEY (order_id) references orders (id) on delete CASCADE,
  constraint payment_allocations_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint payment_allocations_payment_id_fkey foreign KEY (payment_id) references customer_payments (id) on delete CASCADE,
  constraint payment_allocations_allocated_by_fkey foreign KEY (allocated_by) references users (id) on delete set null,
  constraint payment_allocations_allocated_amount_check check ((allocated_amount > (0)::numeric))
) TABLESPACE pg_default;

create index IF not exists idx_allocations_payment on public.payment_allocations using btree (payment_id) TABLESPACE pg_default;

create index IF not exists idx_allocations_order on public.payment_allocations using btree (order_id) TABLESPACE pg_default;

create table public.customer_ledger (
  id uuid not null default gen_random_uuid (),
  user_id uuid not null,
  customer_id uuid not null,
  transaction_type character varying(20) not null,
  transaction_date date not null default CURRENT_DATE,
  transaction_time time without time zone not null default CURRENT_TIME,
  amount numeric(10, 2) not null,
  balance_before numeric(10, 2) not null default 0,
  balance_after numeric(10, 2) not null,
  order_id uuid null,
  payment_id uuid null,
  description text not null,
  notes text null,
  created_by uuid null,
  created_at timestamp with time zone null default now(),
  constraint customer_ledger_pkey primary key (id),
  constraint customer_ledger_created_by_fkey foreign KEY (created_by) references users (id) on delete set null,
  constraint customer_ledger_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE,
  constraint customer_ledger_order_id_fkey foreign KEY (order_id) references orders (id) on delete set null,
  constraint customer_ledger_payment_id_fkey foreign KEY (payment_id) references customer_payments (id) on delete set null,
  constraint customer_ledger_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint customer_ledger_transaction_type_check check (
    (
      (transaction_type)::text = any (
        (
          array[
            'debit'::character varying,
            'credit'::character varying,
            'adjustment'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint customer_ledger_amount_check check ((amount > (0)::numeric))
) TABLESPACE pg_default;

create index IF not exists idx_ledger_customer_date on public.customer_ledger using btree (
  customer_id,
  transaction_date desc,
  transaction_time desc
) TABLESPACE pg_default;

create index IF not exists idx_ledger_user_id on public.customer_ledger using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_ledger_order_id on public.customer_ledger using btree (order_id) TABLESPACE pg_default;

create index IF not exists idx_ledger_payment_id on public.customer_ledger using btree (payment_id) TABLESPACE pg_default;

create table public.loyalty_redemptions (
  id uuid not null default gen_random_uuid (),
  customer_id uuid not null,
  user_id uuid not null,
  order_id text null,
  redemption_option_id uuid null,
  points_used numeric(10, 2) not null,
  discount_applied numeric(10, 2) null,
  cashier_id uuid null,
  created_at timestamp with time zone null default now(),
  constraint loyalty_redemptions_pkey primary key (id),
  constraint loyalty_redemptions_cashier_id_fkey foreign KEY (cashier_id) references cashiers (id) on delete set null,
  constraint loyalty_redemptions_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE,
  constraint loyalty_redemptions_redemption_option_id_fkey foreign KEY (redemption_option_id) references loyalty_redemption_options (id) on delete set null,
  constraint loyalty_redemptions_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_redemptions_order_id on public.loyalty_redemptions using btree (order_id) TABLESPACE pg_default;

create index IF not exists idx_redemptions_customer_id on public.loyalty_redemptions using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_redemptions_user_id on public.loyalty_redemptions using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_redemptions_created_at on public.loyalty_redemptions using btree (created_at desc) TABLESPACE pg_default;

create table public.loyalty_points_log (
  id uuid not null default gen_random_uuid (),
  customer_id uuid not null,
  user_id uuid not null,
  order_id text null,
  transaction_type character varying(20) not null,
  points numeric(10, 2) not null,
  rule_id uuid null,
  rule_name character varying(255) null,
  order_type character varying(50) null,
  order_total numeric(12, 2) null,
  order_date timestamp with time zone null,
  product_id uuid null,
  product_name character varying(255) null,
  category_id uuid null,
  category_name character varying(255) null,
  deal_id uuid null,
  deal_name character varying(255) null,
  balance_before numeric(10, 2) null,
  balance_after numeric(10, 2) null,
  notes text null,
  cashier_id uuid null,
  created_at timestamp with time zone null default now(),
  constraint loyalty_points_log_pkey primary key (id),
  constraint loyalty_points_log_category_id_fkey foreign KEY (category_id) references categories (id) on delete set null,
  constraint loyalty_points_log_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete CASCADE,
  constraint loyalty_points_log_deal_id_fkey foreign KEY (deal_id) references deals (id) on delete set null,
  constraint loyalty_points_log_product_id_fkey foreign KEY (product_id) references products (id) on delete set null,
  constraint loyalty_points_log_rule_id_fkey foreign KEY (rule_id) references loyalty_rules (id) on delete set null,
  constraint loyalty_points_log_cashier_id_fkey foreign KEY (cashier_id) references cashiers (id) on delete set null,
  constraint loyalty_points_log_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_order_id on public.loyalty_points_log using btree (order_id) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_customer_id on public.loyalty_points_log using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_user_id on public.loyalty_points_log using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_rule_id on public.loyalty_points_log using btree (rule_id) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_transaction_type on public.loyalty_points_log using btree (transaction_type) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_created_at on public.loyalty_points_log using btree (created_at desc) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_product_id on public.loyalty_points_log using btree (product_id) TABLESPACE pg_default;

create index IF not exists idx_loyalty_log_deal_id on public.loyalty_points_log using btree (deal_id) TABLESPACE pg_default;

-- ===================== LEVEL 6: Depends on level 5 =====================

create table public.order_item_changes (
  id uuid not null default gen_random_uuid (),
  order_history_id uuid not null,
  change_type character varying(20) not null,
  product_name character varying(255) not null,
  variant_name character varying(255) null,
  old_quantity integer null,
  new_quantity integer null,
  old_price numeric(10, 2) null,
  new_price numeric(10, 2) null,
  old_total numeric(10, 2) null,
  new_total numeric(10, 2) null,
  created_at timestamp with time zone null default now(),
  user_id uuid null,
  constraint order_item_changes_pkey primary key (id),
  constraint order_item_changes_order_history_id_fkey foreign KEY (order_history_id) references order_history (id) on delete CASCADE,
  constraint order_item_changes_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE,
  constraint order_item_changes_change_type_check check (
    (
      (change_type)::text = any (
        (
          array[
            'added'::character varying,
            'removed'::character varying,
            'quantity_changed'::character varying,
            'price_changed'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_order_item_changes_user_id on public.order_item_changes using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_order_item_changes_history on public.order_item_changes using btree (order_history_id) TABLESPACE pg_default;

-- ============================================================
-- REQUIRED FUNCTIONS (must be created before triggers)
-- These functions are referenced by triggers but were not 
-- included in the Supabase schema export. You need to export
-- them separately from your Supabase project.
--
-- Required functions:
-- 1. auto_initialize_user_units()
-- 2. set_user_id()
-- 3. update_updated_at_column()
-- 4. update_tables_updated_at()
-- 5. ensure_single_default_printer()
-- 6. update_cashier_permissions_updated_at()
-- 7. ensure_single_default_address()
-- 8. audit_trigger_func()
-- 9. calculate_total_value()
-- 10. create_low_stock_notification()
-- 11. update_inventory_status()
-- 12. track_price_change()
-- 13. deduct_inventory_on_order_complete()
-- 14. update_order_amount_paid()
-- ============================================================

-- ============================================================
-- TRIGGERS (require functions to be created first)
-- Run these AFTER creating all the trigger functions listed above.
-- ============================================================

