
-- Office Monitoring AI Database Schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE employees (
    employee_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    department TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cameras (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    zone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'offline'
        CHECK (status IN ('online', 'offline', 'interrupted')),
    stream_url TEXT,
    last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE activity_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    person_id TEXT NOT NULL,
    employee_id TEXT REFERENCES employees(employee_id),
    camera_id TEXT NOT NULL REFERENCES cameras(id),
    activity TEXT NOT NULL CHECK (activity IN (
        'Typing', 'Scrolling_Phone', 'Group_Discussion',
        'Sitting', 'Standing', 'Walking',
        'Reading_Documents', 'Writing', 'eating',
        'Phone_Call', 'Presentation', 'unknown'
    )),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confidence REAL CHECK (confidence BETWEEN 0 AND 1),
    review_status TEXT NOT NULL DEFAULT 'unreviewed'
        CHECK (review_status IN ('unreviewed', 'confirmed', 'rejected'))
);

CREATE INDEX idx_activity_timestamp
    ON activity_events (timestamp DESC);

CREATE INDEX idx_activity_employee_timestamp
    ON activity_events (employee_id, timestamp);

CREATE INDEX idx_activity_camera_timestamp
    ON activity_events (camera_id, timestamp);

CREATE TABLE attendance (
    employee_id TEXT NOT NULL REFERENCES employees(employee_id),
    date DATE NOT NULL,
    check_in TIMESTAMPTZ,
    check_out TIMESTAMPTZ,
    presence_minutes INT GENERATED ALWAYS AS
        ((EXTRACT(EPOCH FROM (check_out - check_in)) / 60)::INT) STORED,
    PRIMARY KEY (employee_id, date)
);

CREATE TABLE coverage_gaps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id TEXT REFERENCES employees(employee_id),
    camera_id TEXT REFERENCES cameras(id),
    kind TEXT NOT NULL CHECK (kind IN (
        'missing_coverage', 'tracking_interrupted'
    )),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ,
    note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id TEXT NOT NULL REFERENCES employees(employee_id),
    title TEXT NOT NULL CHECK (CHAR_LENGTH(title) BETWEEN 1 AND 200),
    date DATE NOT NULL,
    done BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_tasks_employee_date
    ON tasks (employee_id, date);

-- Row-level security (Supabase compatibility)
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE cameras ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE coverage_gaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
