CREATE TABLE products (
    id             uuid           NOT NULL,
    -- Do módulo auth: outro módulo, então sem REFERENCES.
    seller_id      uuid           NOT NULL,
    sku            varchar(20)    NOT NULL,
    name           varchar(120)   NOT NULL,
    price_in_cents integer        NOT NULL,
    description    varchar(1000),
    created_at     timestamptz(3) NOT NULL,
    updated_at     timestamptz(3) NOT NULL,
    CONSTRAINT products_pkey PRIMARY KEY (id),
    CONSTRAINT products_sku_key UNIQUE (sku)
);

-- A lista começa pelos mais novos, e o id desempata.
CREATE INDEX products_created_at_id_idx ON products (created_at DESC, id);
