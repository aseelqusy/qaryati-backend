# ERD: Auth & Security Module

```mermaid
erDiagram
%%  كل مستخدم بكون عنده عدة token 
users ||--o{ refresh_tokens : has  
%%  كل مستخدم ممكن يكون إله عدة Audit Logs
users ||--o{ audit_logs : performs 

%%  users table
users {
    uuid id PK 
    string email
    text password_hash
    enum role "viewer , editor , verifier , admin"
    boolean is_active
    timestamp created_at
    timestamp updated_at
    uuid created_by
}

%% refresh tokens table
refresh_tokens {
    uuid id PK 
    uuid user_id FK
    text token_hash
    timestamp expires_at
    timestamp revoked_at

}

 %% audit logs table 
 audit_logs {
    uuid id PK 
    uuid user_id FK 
    string action
    string entity
    uuid entity_id
    jsonb before
    jsonb after
    string request_id
    timestamp created_at
 }
 
```



