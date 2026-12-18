/**
 * Database schemas for the two supported storage engines.
 *
 * SQLite is used for local development and tests. PostgreSQL is used when
 * DATABASE_URL points to a remote PostgreSQL-compatible server. Both schemas
 * describe the same logical tables; PostgreSQL uses BIGINT for millisecond
 * timestamps and BIGSERIAL for auto-increment ids.
 */

export const SQLITE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'student',
    password_hash TEXT NOT NULL,
    created_at    INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS profiles (
    user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    goal           TEXT,
    experience     TEXT,
    device         TEXT,
    connectivity   TEXT,
    minutes_per_day INTEGER DEFAULT 30,
    ui_lang        TEXT NOT NULL DEFAULT 'en',
    content_lang   TEXT NOT NULL DEFAULT 'en',
    ai_lang        TEXT NOT NULL DEFAULT 'en',
    low_bandwidth  INTEGER NOT NULL DEFAULT 0,
    font_scale     TEXT NOT NULL DEFAULT 'md',
    dyslexia       INTEGER NOT NULL DEFAULT 0,
    high_contrast  INTEGER NOT NULL DEFAULT 0,
    reduce_motion  INTEGER NOT NULL DEFAULT 0,
    onboarded      INTEGER NOT NULL DEFAULT 0,
    updated_at     INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS enrollments (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    path_id    TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, path_id)
  );

  CREATE TABLE IF NOT EXISTS milestone_progress (
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    milestone_id     TEXT NOT NULL,
    path_id          TEXT NOT NULL,
    project_id       TEXT NOT NULL,
    status           TEXT NOT NULL DEFAULT 'in_progress',
    score            INTEGER NOT NULL DEFAULT 0,
    evidence         TEXT,
    reflection       TEXT,
    updated_at       INTEGER NOT NULL,
    synced_at        INTEGER,
    PRIMARY KEY (user_id, milestone_id)
  );

  CREATE TABLE IF NOT EXISTS activity (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL,
    path_id    TEXT,
    detail     TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS portfolio (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    path_id    TEXT NOT NULL,
    project_id TEXT NOT NULL,
    title      TEXT NOT NULL,
    summary    TEXT,
    reflection TEXT,
    deliverable TEXT,
    skills     TEXT,
    is_public  INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    educator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    milestone_id TEXT,
    message    TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sync_conflicts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    milestone_id TEXT NOT NULL,
    local_json   TEXT NOT NULL,
    server_json  TEXT NOT NULL,
    created_at   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS diagnostic_attempts (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    path_id              TEXT NOT NULL,
    level                TEXT NOT NULL,
    score                INTEGER NOT NULL DEFAULT 0,
    answers_json         TEXT NOT NULL,
    misconceptions_json  TEXT,
    recommended_milestone TEXT,
    created_at           INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS memory_items (
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id          TEXT NOT NULL,
    path_id          TEXT NOT NULL,
    due_at           INTEGER NOT NULL,
    interval_days    REAL NOT NULL DEFAULT 0,
    ease             REAL NOT NULL DEFAULT 2.3,
    repetitions      INTEGER NOT NULL DEFAULT 0,
    lapses           INTEGER NOT NULL DEFAULT 0,
    last_grade       TEXT,
    last_reviewed_at INTEGER,
    created_at       INTEGER NOT NULL,
    updated_at       INTEGER NOT NULL,
    PRIMARY KEY (user_id, item_id)
  );

  CREATE TABLE IF NOT EXISTS review_logs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id     TEXT NOT NULL,
    grade       TEXT NOT NULL,
    confidence  INTEGER NOT NULL DEFAULT 3,
    correct     INTEGER,
    reviewed_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS project_drafts (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL,
    files_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    synced_at  INTEGER,
    PRIMARY KEY (user_id, project_id)
  );

  CREATE TABLE IF NOT EXISTS project_submissions (
    id           TEXT PRIMARY KEY,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id   TEXT NOT NULL,
    deliverable  TEXT,
    reflection   TEXT,
    rubric_json  TEXT NOT NULL,
    total_score  INTEGER NOT NULL,
    feedback_json TEXT NOT NULL,
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS saved_opportunities (
    user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opportunity_id TEXT NOT NULL,
    created_at     INTEGER NOT NULL,
    PRIMARY KEY (user_id, opportunity_id)
  );

  CREATE TABLE IF NOT EXISTS tutor_messages (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role         TEXT NOT NULL,
    text         TEXT NOT NULL,
    mode         TEXT,
    milestone_id TEXT,
    created_at   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS circles (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    topic       TEXT NOT NULL,
    invite_code TEXT NOT NULL UNIQUE,
    created_by  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    max_members INTEGER NOT NULL DEFAULT 8,
    created_at  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS circle_members (
    circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role      TEXT NOT NULL DEFAULT 'member',
    joined_at INTEGER NOT NULL,
    PRIMARY KEY (circle_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS circle_posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    circle_id  TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL DEFAULT 'checkin',
    body       TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS circle_reports (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    circle_id   TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    post_id     INTEGER,
    reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason      TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS circle_goals (
    id         TEXT PRIMARY KEY,
    circle_id  TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    progress   INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sync_events (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id   TEXT NOT NULL,
    kind       TEXT NOT NULL,
    applied_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, event_id)
  );

  CREATE TABLE IF NOT EXISTS content_reviews (
    content_type TEXT NOT NULL,
    content_id   TEXT NOT NULL,
    version      INTEGER NOT NULL DEFAULT 1,
    status       TEXT NOT NULL DEFAULT 'draft',
    reviewer_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
    review_notes TEXT,
    reviewed_at  INTEGER,
    updated_at   INTEGER NOT NULL,
    PRIMARY KEY (content_type, content_id)
  );

  CREATE TABLE IF NOT EXISTS opportunity_overrides (
    opportunity_id       TEXT PRIMARY KEY,
    status               TEXT NOT NULL DEFAULT 'verified',
    deadline_override_en TEXT,
    deadline_override_es TEXT,
    deadline_iso         TEXT,
    last_verified_at     INTEGER,
    review_notes         TEXT,
    updated_by           TEXT REFERENCES users(id) ON DELETE SET NULL,
    updated_at           INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS opportunity_records (
    id                TEXT PRIMARY KEY,
    name              TEXT NOT NULL,
    organization      TEXT NOT NULL,
    url               TEXT NOT NULL,
    category          TEXT NOT NULL,
    country_en        TEXT NOT NULL,
    country_es        TEXT NOT NULL,
    type_en           TEXT NOT NULL,
    type_es           TEXT NOT NULL,
    eligibility_en    TEXT NOT NULL,
    eligibility_es    TEXT NOT NULL,
    requirements_en   TEXT NOT NULL,
    requirements_es   TEXT NOT NULL,
    deadline_en       TEXT NOT NULL,
    deadline_es       TEXT NOT NULL,
    deadline_iso      TEXT,
    coverage_en       TEXT NOT NULL,
    coverage_es       TEXT NOT NULL,
    verified_at       INTEGER,
    status            TEXT NOT NULL DEFAULT 'unverified',
    meta_json         TEXT NOT NULL DEFAULT '{}',
    created_by        TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at        INTEGER NOT NULL,
    updated_at        INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS community_challenges (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    organization    TEXT NOT NULL,
    description_en  TEXT NOT NULL,
    description_es  TEXT NOT NULL,
    deliverable_en  TEXT NOT NULL,
    deliverable_es  TEXT NOT NULL,
    skills_json     TEXT NOT NULL DEFAULT '[]',
    paths_json      TEXT NOT NULL DEFAULT '[]',
    difficulty      TEXT NOT NULL DEFAULT 'beginner',
    hours_per_week  INTEGER NOT NULL DEFAULT 2,
    location_scope  TEXT NOT NULL DEFAULT 'remote',
    status          TEXT NOT NULL DEFAULT 'draft',
    verified_partner INTEGER NOT NULL DEFAULT 0,
    created_by      TEXT,
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS community_interests (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id TEXT NOT NULL REFERENCES community_challenges(id) ON DELETE CASCADE,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message      TEXT NOT NULL,
    status       TEXT NOT NULL DEFAULT 'submitted',
    org_feedback TEXT,
    verification TEXT NOT NULL DEFAULT 'self_reported',
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL,
    UNIQUE (challenge_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS auth_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at    INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS classes (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    educator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    join_code  TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS class_members (
    class_id  TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at INTEGER NOT NULL,
    PRIMARY KEY (class_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS class_assignments (
    id           TEXT PRIMARY KEY,
    class_id     TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    path_id      TEXT NOT NULL,
    milestone_id TEXT,
    note         TEXT,
    due_at       INTEGER,
    created_at   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rate_limits (
    key      TEXT PRIMARY KEY,
    count    INTEGER NOT NULL,
    reset_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits(reset_at);
  CREATE INDEX IF NOT EXISTS idx_progress_user ON milestone_progress(user_id);
  CREATE INDEX IF NOT EXISTS idx_activity_user ON activity(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_memory_user ON memory_items(user_id, due_at);
  CREATE INDEX IF NOT EXISTS idx_diagnostic_user ON diagnostic_attempts(user_id, path_id);
  CREATE INDEX IF NOT EXISTS idx_submissions_user ON project_submissions(user_id, project_id);
  CREATE INDEX IF NOT EXISTS idx_tutor_user ON tutor_messages(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_community_interests_user ON community_interests(user_id, updated_at);
  CREATE INDEX IF NOT EXISTS idx_auth_tokens_user ON auth_tokens(user_id, kind);
  CREATE INDEX IF NOT EXISTS idx_class_members_user ON class_members(user_id);
  CREATE INDEX IF NOT EXISTS idx_class_assignments_class ON class_assignments(class_id);
`;

/** Columns added after the first SQLite schema version. */
export const COLUMN_MIGRATIONS: [table: string, column: string, definition: string][] = [
  ["profiles", "reading_width", "TEXT NOT NULL DEFAULT 'comfortable'"],
  ["profiles", "reading_mode", "TEXT NOT NULL DEFAULT 'full'"],
  ["profiles", "explanation_style", "TEXT NOT NULL DEFAULT 'simple'"],
  ["circle_reports", "status", "TEXT NOT NULL DEFAULT 'open'"],
  ["circle_reports", "moderator_id", "TEXT"],
  ["circle_reports", "moderator_action", "TEXT"],
  ["circle_reports", "resolution_notes", "TEXT"],
  ["circle_reports", "resolved_at", "INTEGER"],
  ["circle_posts", "hidden", "INTEGER NOT NULL DEFAULT 0"],
  ["content_reviews", "content_quality", "TEXT NOT NULL DEFAULT '{}'"],
  ["users", "email_verified", "INTEGER NOT NULL DEFAULT 1"],
  ["users", "age_group", "TEXT NOT NULL DEFAULT 'adult'"],
  ["users", "guardian_email", "TEXT"],
  ["users", "guardian_consent_at", "INTEGER"],
];

export const POSTGRES_SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'student',
    password_hash TEXT NOT NULL,
    created_at    BIGINT NOT NULL,
    email_verified INTEGER NOT NULL DEFAULT 1,
    age_group     TEXT NOT NULL DEFAULT 'adult',
    guardian_email TEXT,
    guardian_consent_at BIGINT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS profiles (
    user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    goal           TEXT,
    experience     TEXT,
    device         TEXT,
    connectivity   TEXT,
    minutes_per_day INTEGER DEFAULT 30,
    ui_lang        TEXT NOT NULL DEFAULT 'en',
    content_lang   TEXT NOT NULL DEFAULT 'en',
    ai_lang        TEXT NOT NULL DEFAULT 'en',
    low_bandwidth  INTEGER NOT NULL DEFAULT 0,
    font_scale     TEXT NOT NULL DEFAULT 'md',
    dyslexia       INTEGER NOT NULL DEFAULT 0,
    high_contrast  INTEGER NOT NULL DEFAULT 0,
    reduce_motion  INTEGER NOT NULL DEFAULT 0,
    onboarded      INTEGER NOT NULL DEFAULT 0,
    updated_at     BIGINT NOT NULL,
    reading_width  TEXT NOT NULL DEFAULT 'comfortable',
    reading_mode   TEXT NOT NULL DEFAULT 'full',
    explanation_style TEXT NOT NULL DEFAULT 'simple'
  );

  CREATE TABLE IF NOT EXISTS enrollments (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    path_id    TEXT NOT NULL,
    created_at BIGINT NOT NULL,
    PRIMARY KEY (user_id, path_id)
  );

  CREATE TABLE IF NOT EXISTS milestone_progress (
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    milestone_id     TEXT NOT NULL,
    path_id          TEXT NOT NULL,
    project_id       TEXT NOT NULL,
    status           TEXT NOT NULL DEFAULT 'in_progress',
    score            INTEGER NOT NULL DEFAULT 0,
    evidence         TEXT,
    reflection       TEXT,
    updated_at       BIGINT NOT NULL,
    synced_at        BIGINT,
    PRIMARY KEY (user_id, milestone_id)
  );

  CREATE TABLE IF NOT EXISTS activity (
    id         BIGSERIAL PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL,
    path_id    TEXT,
    detail     TEXT,
    created_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS portfolio (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    path_id    TEXT NOT NULL,
    project_id TEXT NOT NULL,
    title      TEXT NOT NULL,
    summary    TEXT,
    reflection TEXT,
    deliverable TEXT,
    skills     TEXT,
    is_public  INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id         BIGSERIAL PRIMARY KEY,
    educator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    milestone_id TEXT,
    message    TEXT NOT NULL,
    created_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sync_conflicts (
    id           BIGSERIAL PRIMARY KEY,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    milestone_id TEXT NOT NULL,
    local_json   TEXT NOT NULL,
    server_json  TEXT NOT NULL,
    created_at   BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS diagnostic_attempts (
    id                   BIGSERIAL PRIMARY KEY,
    user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    path_id              TEXT NOT NULL,
    level                TEXT NOT NULL,
    score                INTEGER NOT NULL DEFAULT 0,
    answers_json         TEXT NOT NULL,
    misconceptions_json  TEXT,
    recommended_milestone TEXT,
    created_at           BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS memory_items (
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id          TEXT NOT NULL,
    path_id          TEXT NOT NULL,
    due_at           BIGINT NOT NULL,
    interval_days    DOUBLE PRECISION NOT NULL DEFAULT 0,
    ease             DOUBLE PRECISION NOT NULL DEFAULT 2.3,
    repetitions      INTEGER NOT NULL DEFAULT 0,
    lapses           INTEGER NOT NULL DEFAULT 0,
    last_grade       TEXT,
    last_reviewed_at BIGINT,
    created_at       BIGINT NOT NULL,
    updated_at       BIGINT NOT NULL,
    PRIMARY KEY (user_id, item_id)
  );

  CREATE TABLE IF NOT EXISTS review_logs (
    id          BIGSERIAL PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id     TEXT NOT NULL,
    grade       TEXT NOT NULL,
    confidence  INTEGER NOT NULL DEFAULT 3,
    correct     INTEGER,
    reviewed_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS project_drafts (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL,
    files_json TEXT NOT NULL,
    updated_at BIGINT NOT NULL,
    synced_at  BIGINT,
    PRIMARY KEY (user_id, project_id)
  );

  CREATE TABLE IF NOT EXISTS project_submissions (
    id           TEXT PRIMARY KEY,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id   TEXT NOT NULL,
    deliverable  TEXT,
    reflection   TEXT,
    rubric_json  TEXT NOT NULL,
    total_score  INTEGER NOT NULL,
    feedback_json TEXT NOT NULL,
    created_at   BIGINT NOT NULL,
    updated_at   BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS saved_opportunities (
    user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opportunity_id TEXT NOT NULL,
    created_at     BIGINT NOT NULL,
    PRIMARY KEY (user_id, opportunity_id)
  );

  CREATE TABLE IF NOT EXISTS tutor_messages (
    id           BIGSERIAL PRIMARY KEY,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role         TEXT NOT NULL,
    text         TEXT NOT NULL,
    mode         TEXT,
    milestone_id TEXT,
    created_at   BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS circles (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    topic       TEXT NOT NULL,
    invite_code TEXT NOT NULL UNIQUE,
    created_by  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    max_members INTEGER NOT NULL DEFAULT 8,
    created_at  BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS circle_members (
    circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role      TEXT NOT NULL DEFAULT 'member',
    joined_at BIGINT NOT NULL,
    PRIMARY KEY (circle_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS circle_posts (
    id         BIGSERIAL PRIMARY KEY,
    circle_id  TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL DEFAULT 'checkin',
    body       TEXT NOT NULL,
    created_at BIGINT NOT NULL,
    hidden     INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS circle_reports (
    id          BIGSERIAL PRIMARY KEY,
    circle_id   TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    post_id     BIGINT,
    reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason      TEXT NOT NULL,
    created_at  BIGINT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'open',
    moderator_id TEXT,
    moderator_action TEXT,
    resolution_notes TEXT,
    resolved_at BIGINT
  );

  CREATE TABLE IF NOT EXISTS circle_goals (
    id         TEXT PRIMARY KEY,
    circle_id  TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    progress   INTEGER NOT NULL DEFAULT 0,
    updated_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sync_events (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id   TEXT NOT NULL,
    kind       TEXT NOT NULL,
    applied_at BIGINT NOT NULL,
    PRIMARY KEY (user_id, event_id)
  );

  CREATE TABLE IF NOT EXISTS content_reviews (
    content_type TEXT NOT NULL,
    content_id   TEXT NOT NULL,
    version      INTEGER NOT NULL DEFAULT 1,
    status       TEXT NOT NULL DEFAULT 'draft',
    reviewer_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
    review_notes TEXT,
    reviewed_at  BIGINT,
    updated_at   BIGINT NOT NULL,
    content_quality TEXT NOT NULL DEFAULT '{}',
    PRIMARY KEY (content_type, content_id)
  );

  CREATE TABLE IF NOT EXISTS opportunity_overrides (
    opportunity_id       TEXT PRIMARY KEY,
    status               TEXT NOT NULL DEFAULT 'verified',
    deadline_override_en TEXT,
    deadline_override_es TEXT,
    deadline_iso         TEXT,
    last_verified_at     BIGINT,
    review_notes         TEXT,
    updated_by           TEXT REFERENCES users(id) ON DELETE SET NULL,
    updated_at           BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS opportunity_records (
    id                TEXT PRIMARY KEY,
    name              TEXT NOT NULL,
    organization      TEXT NOT NULL,
    url               TEXT NOT NULL,
    category          TEXT NOT NULL,
    country_en        TEXT NOT NULL,
    country_es        TEXT NOT NULL,
    type_en           TEXT NOT NULL,
    type_es           TEXT NOT NULL,
    eligibility_en    TEXT NOT NULL,
    eligibility_es    TEXT NOT NULL,
    requirements_en   TEXT NOT NULL,
    requirements_es   TEXT NOT NULL,
    deadline_en       TEXT NOT NULL,
    deadline_es       TEXT NOT NULL,
    deadline_iso      TEXT,
    coverage_en       TEXT NOT NULL,
    coverage_es       TEXT NOT NULL,
    verified_at       BIGINT,
    status            TEXT NOT NULL DEFAULT 'unverified',
    meta_json         TEXT NOT NULL DEFAULT '{}',
    created_by        TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at        BIGINT NOT NULL,
    updated_at        BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS community_challenges (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    organization    TEXT NOT NULL,
    description_en  TEXT NOT NULL,
    description_es  TEXT NOT NULL,
    deliverable_en  TEXT NOT NULL,
    deliverable_es  TEXT NOT NULL,
    skills_json     TEXT NOT NULL DEFAULT '[]',
    paths_json      TEXT NOT NULL DEFAULT '[]',
    difficulty      TEXT NOT NULL DEFAULT 'beginner',
    hours_per_week  INTEGER NOT NULL DEFAULT 2,
    location_scope  TEXT NOT NULL DEFAULT 'remote',
    status          TEXT NOT NULL DEFAULT 'draft',
    verified_partner INTEGER NOT NULL DEFAULT 0,
    created_by      TEXT,
    created_at      BIGINT NOT NULL,
    updated_at      BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS community_interests (
    id           BIGSERIAL PRIMARY KEY,
    challenge_id TEXT NOT NULL REFERENCES community_challenges(id) ON DELETE CASCADE,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message      TEXT NOT NULL,
    status       TEXT NOT NULL DEFAULT 'submitted',
    org_feedback TEXT,
    verification TEXT NOT NULL DEFAULT 'self_reported',
    created_at   BIGINT NOT NULL,
    updated_at   BIGINT NOT NULL,
    UNIQUE (challenge_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS auth_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    used_at    BIGINT,
    created_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS classes (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    educator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    join_code  TEXT NOT NULL UNIQUE,
    created_at BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS class_members (
    class_id  TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at BIGINT NOT NULL,
    PRIMARY KEY (class_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS class_assignments (
    id           TEXT PRIMARY KEY,
    class_id     TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    path_id      TEXT NOT NULL,
    milestone_id TEXT,
    note         TEXT,
    due_at       BIGINT,
    created_at   BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rate_limits (
    key      TEXT PRIMARY KEY,
    count    INTEGER NOT NULL,
    reset_at BIGINT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits(reset_at);
  CREATE INDEX IF NOT EXISTS idx_progress_user ON milestone_progress(user_id);
  CREATE INDEX IF NOT EXISTS idx_activity_user ON activity(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_memory_user ON memory_items(user_id, due_at);
  CREATE INDEX IF NOT EXISTS idx_diagnostic_user ON diagnostic_attempts(user_id, path_id);
  CREATE INDEX IF NOT EXISTS idx_submissions_user ON project_submissions(user_id, project_id);
  CREATE INDEX IF NOT EXISTS idx_tutor_user ON tutor_messages(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_community_interests_user ON community_interests(user_id, updated_at);
  CREATE INDEX IF NOT EXISTS idx_circle_reports_status ON circle_reports(status, created_at);
  CREATE INDEX IF NOT EXISTS idx_auth_tokens_user ON auth_tokens(user_id, kind);
  CREATE INDEX IF NOT EXISTS idx_class_members_user ON class_members(user_id);
  CREATE INDEX IF NOT EXISTS idx_class_assignments_class ON class_assignments(class_id);
`;
