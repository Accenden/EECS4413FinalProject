-- Local demo only. The salted PBKDF2 hash matches SecurityConfig's password encoder.
INSERT INTO users (id, username, password_hash, role)
SELECT gen_random_uuid(), 'admin',
       '6e3c9cc0918da700774561a3f861eb5887c8add7c5268487713ba8c40af35b560637e4ea74dd568a38e2be195ccdd751',
       'ADMIN'
WHERE '${demoadmin}' = 'true'
  AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'ADMIN')
ON CONFLICT (username) DO NOTHING;
