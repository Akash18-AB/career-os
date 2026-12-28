CREATE TABLE job_applications (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_name VARCHAR(160) NOT NULL,
    job_title VARCHAR(200) NOT NULL,
    job_description TEXT,
    job_url VARCHAR(2048),
    location VARCHAR(200),
    employment_type VARCHAR(32),
    work_arrangement VARCHAR(32),
    application_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    salary_min NUMERIC(12, 2),
    salary_max NUMERIC(12, 2),
    salary_currency VARCHAR(3),
    interview_date DATE,
    follow_up_date DATE,
    visa_sponsorship_status VARCHAR(32) NOT NULL DEFAULT 'UNKNOWN',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_job_applications_id_user UNIQUE (id, user_id),
    CONSTRAINT chk_job_applications_status CHECK (status IN (
        'WISHLIST', 'APPLIED', 'SCREENING', 'INTERVIEW',
        'OFFER', 'REJECTED', 'WITHDRAWN'
    )),
    CONSTRAINT chk_job_applications_employment_type CHECK (
        employment_type IS NULL OR employment_type IN (
            'FULL_TIME', 'PART_TIME', 'CONTRACT',
            'INTERNSHIP', 'TEMPORARY', 'OTHER'
        )
    ),
    CONSTRAINT chk_job_applications_work_arrangement CHECK (
        work_arrangement IS NULL OR work_arrangement IN (
            'ONSITE', 'HYBRID', 'REMOTE'
        )
    ),
    CONSTRAINT chk_job_applications_sponsorship CHECK (
        visa_sponsorship_status IN (
            'UNKNOWN', 'YES', 'NO', 'NOT_APPLICABLE'
        )
    ),
    CONSTRAINT chk_job_applications_salary CHECK (
        (salary_min IS NULL AND salary_max IS NULL)
        OR (
            salary_min IS NOT NULL AND salary_max IS NOT NULL
            AND salary_min <= salary_max
        )
    ),
    CONSTRAINT chk_job_applications_currency CHECK (
        salary_currency IS NULL OR salary_currency ~ '^[A-Z]{3}$'
    )
);

CREATE INDEX idx_job_applications_user_status
    ON job_applications (user_id, status);
CREATE INDEX idx_job_applications_user_created
    ON job_applications (user_id, created_at DESC);
CREATE INDEX idx_job_applications_user_application_date
    ON job_applications (user_id, application_date DESC);

CREATE TABLE application_status_events (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    previous_status VARCHAR(20),
    new_status VARCHAR(20) NOT NULL,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_status_event_owner_application
        FOREIGN KEY (application_id, user_id)
        REFERENCES job_applications (id, user_id) ON DELETE CASCADE,
    CONSTRAINT chk_status_event_previous CHECK (
        previous_status IS NULL OR previous_status IN (
            'WISHLIST', 'APPLIED', 'SCREENING', 'INTERVIEW',
            'OFFER', 'REJECTED', 'WITHDRAWN'
        )
    ),
    CONSTRAINT chk_status_event_new CHECK (new_status IN (
        'WISHLIST', 'APPLIED', 'SCREENING', 'INTERVIEW',
        'OFFER', 'REJECTED', 'WITHDRAWN'
    ))
);

CREATE INDEX idx_status_events_user_changed
    ON application_status_events (user_id, changed_at DESC);
CREATE INDEX idx_status_events_application_user_changed
    ON application_status_events (application_id, user_id, changed_at);
