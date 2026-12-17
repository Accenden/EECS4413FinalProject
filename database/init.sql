-- Bootstrap a local application role without cluster administration privileges.
\getenv app_password DB_PASSWORD
CREATE ROLE ecommerce LOGIN PASSWORD :'app_password';
ALTER DATABASE ecommerce OWNER TO ecommerce;
