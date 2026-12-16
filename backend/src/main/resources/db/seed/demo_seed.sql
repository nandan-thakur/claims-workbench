INSERT INTO markets (code, name, currency, fx_rate_to_usd, sla_target_hours) VALUES
    ('UK', 'United Kingdom', 'GBP', 1.270000, 48),
    ('US', 'United States', 'USD', 1.000000, 36),
    ('DE', 'Germany', 'EUR', 1.080000, 48),
    ('SG', 'Singapore', 'SGD', 0.745000, 24),
    ('AU', 'Australia', 'AUD', 0.650000, 48),
    ('JP', 'Japan', 'JPY', 0.006700, 24);

INSERT INTO policies (id, policy_number, market_code, line_of_business, holder_name, holder_email, coverage_limit, deductible, effective_from, effective_to, status) VALUES
    (1, 'PY-UK-MTR-88412', 'UK', 'MOTOR', 'Oliver Bennett', 'oliver.bennett@example.co.uk', 45000.00, 500.00, '2026-01-01', '2026-12-31', 'ACTIVE'),
    (2, 'PY-UK-PRP-31094', 'UK', 'PROPERTY', 'Harriet Vance', 'harriet.vance@example.co.uk', 250000.00, 1000.00, '2026-02-01', '2027-01-31', 'ACTIVE'),
    (3, 'PY-US-MTR-55102', 'US', 'MOTOR', 'Elena Rostova', 'elena.rostova@example.com', 60000.00, 1000.00, '2026-01-15', '2027-01-14', 'ACTIVE'),
    (4, 'PY-US-PRP-90211', 'US', 'PROPERTY', 'Apex Retail LLC', 'claims@apexretail.example.com', 500000.00, 5000.00, '2026-03-01', '2027-02-28', 'ACTIVE'),
    (5, 'PY-DE-MTR-44019', 'DE', 'MOTOR', 'Lukas Weber', 'lukas.weber@example.de', 55000.00, 500.00, '2026-01-01', '2026-12-31', 'ACTIVE'),
    (6, 'PY-DE-PRP-77230', 'DE', 'PROPERTY', 'Klara Hoffmann', 'klara.hoffmann@example.de', 320000.00, 1500.00, '2026-04-01', '2027-03-31', 'ACTIVE'),
    (7, 'PY-SG-MTR-19204', 'SG', 'MOTOR', 'Wei Ming Tan', 'weiming.tan@example.sg', 85000.00, 1000.00, '2026-01-10', '2027-01-09', 'ACTIVE'),
    (8, 'PY-SG-PRP-64310', 'SG', 'PROPERTY', 'Orchard Suites Pte Ltd', 'ops@orchardsuites.example.sg', 400000.00, 2500.00, '2026-02-15', '2027-02-14', 'ACTIVE'),
    (9, 'PY-AU-MTR-20488', 'AU', 'MOTOR', 'Liam Gallagher', 'liam.g@example.com.au', 50000.00, 750.00, '2026-01-01', '2026-12-31', 'ACTIVE'),
    (10, 'PY-AU-PRP-71550', 'AU', 'PROPERTY', 'Chloe Mitchell', 'chloe.mitchell@example.com.au', 350000.00, 2000.00, '2026-03-15', '2027-03-14', 'ACTIVE'),
    (11, 'PY-JP-MTR-33091', 'JP', 'MOTOR', 'Kenji Takahashi', 'k.takahashi@example.jp', 6500000.00, 50000.00, '2026-01-01', '2026-12-31', 'ACTIVE'),
    (12, 'PY-JP-PRP-88402', 'JP', 'PROPERTY', 'Sakura Logistics KK', 'risk@sakuralogistics.example.jp', 45000000.00, 200000.00, '2026-04-01', '2027-03-31', 'ACTIVE');

INSERT INTO claimants (id, full_name, email, phone, preferred_contact) VALUES
    (1, 'Oliver Bennett', 'oliver.bennett@example.co.uk', '+44 20 7946 0921', 'EMAIL'),
    (2, 'Harriet Vance', 'harriet.vance@example.co.uk', '+44 20 7946 0334', 'PHONE'),
    (3, 'Elena Rostova', 'elena.rostova@example.com', '+1 312 555 0148', 'EMAIL'),
    (4, 'David Park (Apex Retail)', 'dpark@apexretail.example.com', '+1 415 555 0199', 'EMAIL'),
    (5, 'Lukas Weber', 'lukas.weber@example.de', '+49 89 1234 5678', 'EMAIL'),
    (6, 'Klara Hoffmann', 'klara.hoffmann@example.de', '+49 30 9876 5432', 'PHONE'),
    (7, 'Wei Ming Tan', 'weiming.tan@example.sg', '+65 6123 4567', 'EMAIL'),
    (8, 'Rachel Lim (Orchard Suites)', 'rlim@orchardsuites.example.sg', '+65 6789 1122', 'EMAIL'),
    (9, 'Liam Gallagher', 'liam.g@example.com.au', '+61 2 9012 3456', 'PHONE'),
    (10, 'Chloe Mitchell', 'chloe.mitchell@example.com.au', '+61 3 9876 1234', 'EMAIL'),
    (11, 'Kenji Takahashi', 'k.takahashi@example.jp', '+81 3 5555 0101', 'EMAIL'),
    (12, 'Yuki Sato (Sakura Logistics)', 'ysato@sakuralogistics.example.jp', '+81 6 5555 0202', 'EMAIL');

INSERT INTO repairers (id, name, market_code, specialty, email, phone, sla_response_hours, rating) VALUES
    (1, 'Thames Prestige Motorworks', 'UK', 'MOTOR', 'dispatch@thamesmotorworks.co.uk', '+44 20 7946 0800', 8, 4.85),
    (2, 'London Structural Restoration', 'UK', 'PROPERTY', 'claims@londonrestoration.co.uk', '+44 20 7946 0811', 12, 4.70),
    (3, 'Midwest Collision & EV Center', 'US', 'MOTOR', 'intake@midwestcollision.com', '+1 312 555 0175', 6, 4.90),
    (4, 'Pacific Commercial Restoration', 'US', 'PROPERTY', 'emergency@pacificrestoration.com', '+1 415 555 0188', 4, 4.75),
    (5, 'Bavaria Auto Technik GmbH', 'DE', 'MOTOR', 'service@bavaria-autotechnik.de', '+49 89 4455 6600', 8, 4.92),
    (6, 'Rhein BauSanierung GmbH', 'DE', 'PROPERTY', 'schaden@rhein-bausanierung.de', '+49 30 3344 5500', 12, 4.65),
    (7, 'Lion City Precision Motors', 'SG', 'MOTOR', 'claims@lioncitymotors.sg', '+65 6555 0190', 4, 4.88),
    (8, 'Marina Facility Builders Pte', 'SG', 'PROPERTY', 'support@marinabuilders.sg', '+65 6555 0195', 6, 4.72),
    (9, 'Harbourside Smash Repairs', 'AU', 'MOTOR', 'bookings@harboursiderepairs.com.au', '+61 2 9555 0140', 8, 4.80),
    (10, 'Southern Cross Property Care', 'AU', 'PROPERTY', 'dispatch@southerncrosspc.com.au', '+61 3 9555 0160', 12, 4.68),
    (11, 'Tokyo Bay Auto Craft', 'JP', 'MOTOR', 'uketsuke@tokyobayauto.jp', '+81 3 5555 0300', 4, 4.95),
    (12, 'Kanto Structural Works KK', 'JP', 'PROPERTY', 'taiou@kantoworks.jp', '+81 6 5555 0400', 6, 4.82);

INSERT INTO claims (
    id, claim_number, policy_id, claimant_id, assigned_repairer_id,
    market_code, line_of_business, status, priority, assigned_adjuster,
    incident_date, reported_at, sla_due_at, incident_location, incident_summary,
    currency, gross_reserve, paid_to_date, deductible_applied, version, created_at, updated_at
) VALUES
    (1, 'CLM-UK-2026-0101', 1, 1, 1, 'UK', 'MOTOR', 'UNDER_REVIEW', 'CRITICAL', 'Sarah Chen',
     '2026-12-12', '2026-12-12 09:30:00+00', '2026-12-14 09:30:00+00', 'M25 Junction 15, London',
     'Multi-vehicle rear-end collision involving insured EV; front radar assembly, bumper, and battery tray inspection required.',
     'GBP', 48500.00, 4200.00, 500.00, 2, '2026-12-12 09:30:00+00', '2026-12-15 16:45:00+00'),

    (2, 'CLM-UK-2026-0102', 2, 2, 2, 'UK', 'PROPERTY', 'IN_REPAIR', 'HIGH', 'Sarah Chen',
     '2026-12-09', '2026-12-10 11:15:00+00', '2026-12-18 11:15:00+00', 'Kensington High St, London',
     'Burst upper-floor water main causing ceiling collapse and hardwood floor damage across two rooms.',
     'GBP', 34000.00, 12500.00, 1000.00, 3, '2026-12-10 11:15:00+00', '2026-12-15 10:20:00+00'),

    (3, 'CLM-US-2026-0201', 3, 3, 3, 'US', 'MOTOR', 'REPAIR_AUTHORIZED', 'HIGH', 'Sarah Chen',
     '2026-12-13', '2026-12-14 14:00:00+00', '2026-12-16 14:00:00+00', 'I-90 Express, Chicago, IL',
     'Side-impact collision at signalized intersection; driver-side doors and curtain airbag deployed.',
     'USD', 26800.00, 0.00, 1000.00, 1, '2026-12-14 14:00:00+00', '2026-12-15 18:10:00+00'),

    (4, 'CLM-US-2026-0202', 4, 4, 4, 'US', 'PROPERTY', 'AWAITING_DOCUMENTS', 'CRITICAL', 'Marcus Vance',
     '2026-12-11', '2026-12-11 20:45:00+00', '2026-12-15 08:45:00+00', 'Market St, San Francisco, CA',
     'Commercial sprinkler discharge in warehouse mezzanine; awaiting fire marshal report and inventory loss schedule.',
     'USD', 142000.00, 15000.00, 5000.00, 2, '2026-12-11 20:45:00+00', '2026-12-15 09:05:00+00'),

    (5, 'CLM-DE-2026-0301', 5, 5, 5, 'DE', 'MOTOR', 'FNOL_RECEIVED', 'MEDIUM', 'Sarah Chen',
     '2026-12-15', '2026-12-15 21:00:00+00', '2026-12-17 21:00:00+00', 'A9 Autobahn near Munich',
     'Hailstorm damage across hood, roof, and windshield while parked at service area.',
     'EUR', 11500.00, 0.00, 500.00, 0, '2026-12-15 21:00:00+00', '2026-12-15 21:00:00+00'),

    (6, 'CLM-DE-2026-0302', 6, 6, 6, 'DE', 'PROPERTY', 'SETTLEMENT_PENDING', 'MEDIUM', 'Marcus Vance',
     '2026-11-28', '2026-11-29 08:20:00+00', '2026-12-20 08:20:00+00', 'Charlottenburg, Berlin',
     'Storm-felled tree damaged tiled roof and conservatory glazing; structural repair completed, final invoice under verification.',
     'EUR', 28400.00, 21000.00, 1500.00, 4, '2026-11-29 08:20:00+00', '2026-12-15 11:30:00+00'),

    (7, 'CLM-SG-2026-0401', 7, 7, 7, 'SG', 'MOTOR', 'UNDER_REVIEW', 'HIGH', 'Sarah Chen',
     '2026-12-14', '2026-12-15 01:10:00+00', '2026-12-16 01:10:00+00', 'CTE Tunnel Exit, Singapore',
     'Rear bumper and exhaust deformation following sudden braking incident; dashcam footage uploaded.',
     'SGD', 14200.00, 0.00, 1000.00, 1, '2026-12-15 01:10:00+00', '2026-12-15 14:00:00+00'),

    (8, 'CLM-SG-2026-0402', 8, 8, 8, 'SG', 'PROPERTY', 'IN_REPAIR', 'HIGH', 'Marcus Vance',
     '2026-12-08', '2026-12-08 16:00:00+00', '2026-12-19 16:00:00+00', 'Orchard Road, Singapore',
     'Chiller pipe condensation leak into hotel lobby electrical ducting; temporary dehumidification active.',
     'SGD', 68000.00, 22000.00, 2500.00, 2, '2026-12-08 16:00:00+00', '2026-12-14 17:40:00+00'),

    (9, 'CLM-AU-2026-0501', 9, 9, NULL, 'AU', 'MOTOR', 'FNOL_RECEIVED', 'LOW', 'Sarah Chen',
     '2026-12-15', '2026-12-16 00:30:00+00', '2026-12-18 00:30:00+00', 'Parramatta Rd, Sydney',
     'Low-speed reversing scrape in retail car park; rear quarter panel dent.',
     'AUD', 4200.00, 0.00, 750.00, 0, '2026-12-16 00:30:00+00', '2026-12-16 00:30:00+00'),

    (10, 'CLM-AU-2026-0502', 10, 10, 10, 'AU', 'PROPERTY', 'AWAITING_DOCUMENTS', 'MEDIUM', 'Marcus Vance',
     '2026-12-05', '2026-12-06 04:20:00+00', '2026-12-17 04:20:00+00', 'Brighton East, Melbourne',
     'Severe wind lifted veranda roofing and damaged solar inverter array; waiting on licensed electrician report.',
     'AUD', 24500.00, 3000.00, 2000.00, 2, '2026-12-06 04:20:00+00', '2026-12-14 08:15:00+00'),

    (11, 'CLM-JP-2026-0601', 11, 11, 11, 'JP', 'MOTOR', 'REPAIR_AUTHORIZED', 'HIGH', 'Sarah Chen',
     '2026-12-14', '2026-12-14 23:40:00+00', '2026-12-16 05:00:00+00', 'Shuto Expressway Route 3, Tokyo',
     'Guardrail contact during heavy rain; front suspension arm and alloy wheel replacement approved.',
     'JPY', 1450000.00, 0.00, 50000.00, 1, '2026-12-14 23:40:00+00', '2026-12-15 12:15:00+00'),

    (12, 'CLM-JP-2026-0602', 12, 12, 12, 'JP', 'PROPERTY', 'SETTLED', 'LOW', 'Marcus Vance',
     '2026-11-18', '2026-11-19 02:00:00+00', '2026-12-10 02:00:00+00', 'Suminoe Ward, Osaka',
     'Loading bay roller shutter impact by third-party carrier; subrogation notice issued and repairs paid.',
     'JPY', 3200000.00, 3000000.00, 200000.00, 5, '2026-11-19 02:00:00+00', '2026-12-13 09:00:00+00'),

    (13, 'CLM-UK-2026-0103', 1, 1, NULL, 'UK', 'MOTOR', 'CLOSED', 'LOW', 'Marcus Vance',
     '2026-10-14', '2026-10-14 15:10:00+00', '2026-10-16 15:10:00+00', 'Reading Services, M4',
     'Windshield stone chip replaced via approved glass partner; claim settled and closed.',
     'GBP', 750.00, 750.00, 0.00, 3, '2026-10-14 15:10:00+00', '2026-10-20 10:00:00+00'),

    (14, 'CLM-US-2026-0203', 3, 3, 3, 'US', 'MOTOR', 'REJECTED', 'LOW', 'Marcus Vance',
     '2026-11-22', '2026-11-24 17:00:00+00', '2026-11-26 17:00:00+00', 'Evanston, IL',
     'Pre-existing mechanical transmission failure outside collision coverage scope.',
     'USD', 0.00, 0.00, 0.00, 2, '2026-11-24 17:00:00+00', '2026-11-28 16:00:00+00');

INSERT INTO claim_events (claim_id, event_type, actor, summary, metadata_json, created_at) VALUES
    (1, 'CLAIM_CREATED', 'FNOL Intake Gateway', 'FNOL registered for M25 Junction 15 multi-vehicle EV collision.', '{"source":"web-fnol"}', '2026-12-12 09:30:00+00'),
    (1, 'STATUS_CHANGED', 'Sarah Chen', 'Transitioned FNOL_RECEIVED -> UNDER_REVIEW; assigned Thames Prestige Motorworks.', '{"from":"FNOL_RECEIVED","to":"UNDER_REVIEW"}', '2026-12-12 13:10:00+00'),
    (1, 'RESERVE_UPDATED', 'Sarah Chen', 'Updated gross reserve to GBP 48,500.00 following EV battery tray diagnostic estimate (exceeds policy limit GBP 45,000.00).', '{"grossReserve":48500.00}', '2026-12-15 16:45:00+00'),
    (2, 'CLAIM_CREATED', 'FNOL Intake Gateway', 'Property water escape claim logged.', NULL, '2026-12-10 11:15:00+00'),
    (2, 'STATUS_CHANGED', 'Sarah Chen', 'Transitioned REPAIR_AUTHORIZED -> IN_REPAIR after strip-out approval.', NULL, '2026-12-15 10:20:00+00'),
    (3, 'CLAIM_CREATED', 'FNOL Intake Gateway', 'Motor intersection collision registered.', NULL, '2026-12-14 14:00:00+00'),
    (3, 'STATUS_CHANGED', 'Sarah Chen', 'Authorized repair up to USD 26,800.00 at Midwest Collision & EV Center.', NULL, '2026-12-15 18:10:00+00'),
    (4, 'CLAIM_CREATED', 'FNOL Intake Gateway', 'Commercial sprinkler discharge FNOL created.', NULL, '2026-12-11 20:45:00+00'),
    (4, 'STATUS_CHANGED', 'Marcus Vance', 'Requested fire marshal clearance and itemized stock loss spreadsheet.', NULL, '2026-12-15 09:05:00+00');

INSERT INTO claim_documents (claim_id, file_name, content_type, file_size_bytes, category, storage_key, scan_status, uploaded_by, uploaded_at) VALUES
    (1, 'ev-battery-tray-estimate.pdf', 'application/pdf', 428190, 'ESTIMATE', 'seed/ev-battery-tray-estimate.pdf', 'VERIFIED', 'Sarah Chen', '2026-12-14 11:20:00+00'),
    (1, 'm25-police-incident-ref.txt', 'text/plain', 2048, 'POLICE_REPORT', 'seed/m25-police-incident-ref.txt', 'VERIFIED', 'Oliver Bennett', '2026-12-12 10:05:00+00'),
    (3, 'chicago-intersection-photos.jpg', 'image/jpeg', 1843200, 'PHOTO_EVIDENCE', 'seed/chicago-intersection-photos.jpg', 'VERIFIED', 'Elena Rostova', '2026-12-14 15:00:00+00'),
    (4, 'warehouse-sprinkler-initial-invoice.pdf', 'application/pdf', 312400, 'INVOICE', 'seed/warehouse-sprinkler-initial-invoice.pdf', 'VERIFIED', 'Marcus Vance', '2026-12-13 12:00:00+00');

INSERT INTO repairer_messages (claim_id, repairer_id, direction, sender_name, subject, body, dispatch_status, attempt_count, last_error, created_at, dispatched_at) VALUES
    (1, 1, 'OUTBOUND', 'Sarah Chen', 'Urgent: EV Battery Tray Inspection & Supplement',
     'Hi Thames Prestige team, please confirm whether the high-voltage tray rails show structural deformation before we approve total-loss review.',
     'DELIVERED', 1, NULL, '2026-12-14 14:15:00+00', '2026-12-14 14:15:03+00'),
    (1, 1, 'INBOUND', 'Thames Prestige Motorworks', 'Re: Urgent: EV Battery Tray Inspection & Supplement',
     'Inspection complete: rear subframe mounts intact, tray housing cracked. Replacement OEM housing estimate uploaded at GBP 48,500 total repair.',
     'DELIVERED', 1, NULL, '2026-12-15 15:40:00+00', '2026-12-15 15:40:00+00'),
    (3, 3, 'OUTBOUND', 'Sarah Chen', 'Repair Authorization — CLM-US-2026-0201',
     'Proceed with OEM door skin and curtain airbag module replacement. Please confirm ETA for calibration.',
     'FAILED', 2, 'Simulated partner gateway timeout (HTTP 504)', '2026-12-15 18:12:00+00', NULL);

ALTER TABLE policies ALTER COLUMN id RESTART WITH 100;
ALTER TABLE claimants ALTER COLUMN id RESTART WITH 100;
ALTER TABLE repairers ALTER COLUMN id RESTART WITH 100;
ALTER TABLE claims ALTER COLUMN id RESTART WITH 100;
ALTER TABLE claim_events ALTER COLUMN id RESTART WITH 1000;
ALTER TABLE claim_documents ALTER COLUMN id RESTART WITH 1000;
ALTER TABLE repairer_messages ALTER COLUMN id RESTART WITH 1000;
