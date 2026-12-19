-- PostgreSQL. Run once manually if Hibernate schema generation is disabled.
-- No data is deleted or altered. Do not use spring.jpa.hibernate.ddl-auto=create.
CREATE TABLE IF NOT EXISTS instabox_ssh_workspace_item (
  id varchar(36) PRIMARY KEY,
  owner_id varchar(255) NOT NULL,
  revision bigint NOT NULL,
  kind varchar(16) NOT NULL,
  name varchar(120) NOT NULL,
  category varchar(80) NOT NULL,
  icon varchar(32) NOT NULL,
  description varchar(1000) NOT NULL,
  version varchar(50) NOT NULL,
  mode varchar(16) NOT NULL,
  content text NOT NULL,
  pinned boolean NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ssh_workspace_owner ON instabox_ssh_workspace_item(owner_id);
CREATE TABLE IF NOT EXISTS instabox_ssh_workspace_step (
  item_id varchar(36) NOT NULL REFERENCES instabox_ssh_workspace_item(id) ON DELETE CASCADE,
  step_order integer NOT NULL,
  title varchar(120) NOT NULL,
  script text NOT NULL,
  PRIMARY KEY (item_id,step_order)
);
