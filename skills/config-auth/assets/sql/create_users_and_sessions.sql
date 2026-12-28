CREATE TABLE users (
    id            uuid           NOT NULL,
    name          varchar(100)   NOT NULL,
    email         varchar(254)   NOT NULL,
    password_hash varchar(255)   NOT NULL,
    -- user ou admin. Quem confere é a entidade.
    role          varchar(20)    NOT NULL,
    created_at    timestamptz(3) NOT NULL,
    updated_at    timestamptz(3) NOT NULL,
    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT users_email_key UNIQUE (email)
);

-- Sessões de login. Quem define os campos é o SessionStore do @nestjs/authentication.
CREATE TABLE sessions (
    -- SHA-256 do código do cookie. O código em si nunca é gravado.
    id             varchar(255)   NOT NULL,
    user_id        varchar(255)   NOT NULL,
    created_at     timestamptz(3) NOT NULL,
    expires_at     timestamptz(3) NOT NULL,
    last_active_at timestamptz(3) NOT NULL,
    mfa            varchar(255),
    metadata       jsonb,
    CONSTRAINT sessions_pkey PRIMARY KEY (id)
);

CREATE INDEX sessions_user_id_idx ON sessions (user_id);
CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);
