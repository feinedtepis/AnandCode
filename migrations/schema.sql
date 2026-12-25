CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS problems (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    difficulty VARCHAR(20) NOT NULL,
    link TEXT NOT NULL UNIQUE,
    acceptance_rate NUMERIC,
    topics TEXT,
    description TEXT
);

CREATE TABLE IF NOT EXISTS problem_company (
    problem_id INTEGER REFERENCES problems(id),
    company_id INTEGER REFERENCES companies(id),
    frequency NUMERIC,
    PRIMARY KEY (problem_id, company_id)
);
