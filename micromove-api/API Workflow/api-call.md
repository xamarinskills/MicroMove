# MicroMove REST API Documentation

This document serves as the official API workflow and reference for the **MicroMove** backend services. It covers environment configuration, authentication headers, standard request/response payloads, core resources, code integrations, and a ready-to-import Postman Collection.

---

## 1. Environment Setup

The MicroMove API environment uses a quick-switch configuration based on your target setup.

| Environment | Base URL | Description |
| :--- | :--- | :--- |
| **Local Development** | `http://localhost:5001` | Running locally via `npm run dev` in `micromove-api/` |
| **Production (Dev)** | `https://micromove-api.vercel.app` | Active production deploy on Vercel |

### Configuration Quick-Switch Block

```javascript
// Environment Config Switcher
const ENV = {
  local: "http://localhost:5001",
  dev: "https://micromove-api.vercel.app"
};

// Toggle target here
const CURRENT_ENV = "local"; 
const BASE_URL = ENV[CURRENT_ENV];
```

<details>
<summary><b>Toggle Base URL URLs Map</b></summary>

*   **Local Backend Port**: `5001`
*   **Vercel Production Domain**: `micromove-api.vercel.app`
*   **Protocol**: `http` (local) / `https` (dev/production)

</details>

---

## 2. Authentication

MicroMove utilizes **Bearer JWT Access Tokens** managed through Supabase GoTrue Auth. 

### Flow Overview
1. Client logs in with email and password via `POST /api/auth/signin`.
2. Server validates credentials and returns a JSON payload containing `access_token` and `refresh_token`.
3. Client stores both tokens (typically in secure browser storage).
4. Subsequent authenticated requests must include the access token in the `Authorization` header.

### Headers Format
All authenticated endpoints require the following header:
```http
Authorization: Bearer <access_token>
```

### Token Expiry & Refresh
*   **Access Token TTL**: 1 Hour (3,600 seconds).
*   **Refresh Flow**: When the access token expires, client SDKs automatically invoke Supabase's token refresh routine (or call the `/v1/token?grant_type=refresh_token` Supabase auth endpoint) using the stored `refresh_token` to retrieve a fresh short-lived `access_token`.

### Authentication Initiation curl
```bash
curl -X POST "http://localhost:5001/api/auth/signin" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "sumit.developer@example.com",
    "password": "SecurePassword123!",
    "remember": true
  }'
```

---

## 3. Standard Request/Response Format

Every endpoint in the MicroMove API conforms to a strict, predictable JSON envelope.

### 200/201 Success Payload Wrapper
```json
{
  "success": true,
  "data": {},
  "message": "Action completed successfully",
  "timestamp": "2026-06-18T14:30:00.000Z"
}
```

### Error Payload Wrapper (4xx/5xx)
```json
{
  "success": false,
  "data": null,
  "message": "Human readable error description",
  "error": {
    "code": "ERROR_CODE_IDENTIFIER",
    "details": []
  },
  "timestamp": "2026-06-18T14:30:00.000Z"
}
```

### Common API Error Codes
*   `VALIDATION_ERROR` (400): Request payload fails schema validation tests.
*   `INVALID_CREDENTIALS` (401): Incorrect email or password.
*   `UNAUTHORIZED` (401): Missing or expired token.
*   `FORBIDDEN` (403): User lacks permission (e.g. tier-check gated).
*   `NOT_FOUND` (404): Resource does not exist.
*   `CONFLICT` (409): Resource conflict (e.g. username taken).
*   `RATE_LIMITED` (429): Too many requests from this IP.
*   `INTERNAL_ERROR` (500): Unexpected system crash.

---

## 4. Core API Endpoints

### ── Authentication ──

#### `POST /api/auth/signup`
Creates a new user profile.
*   **Full Local URL**: `http://localhost:5001/api/auth/signup`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/auth/signup`
*   **Headers**: `Content-Type: application/json`
*   **Request Body**:
    ```json
    {
      "email": "user@domain.com",
      "password": "Password123!",
      "display_name": "John Doe"
    }
    ```
*   **Success Response (201)**:
    ```json
    {
      "success": true,
      "data": {
        "user_id": "a57fe565-8c35-4d6f-9f35-25ca3223c555",
        "email": "user@domain.com",
        "display_name": "John Doe"
      },
      "message": "User registered successfully. Please verify your email.",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

#### `POST /api/auth/signin`
Logs in a user and returns JWT tokens.
*   **Full Local URL**: `http://localhost:5001/api/auth/signin`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/auth/signin`
*   **Headers**: `Content-Type: application/json`
*   **Request Body**:
    ```json
    {
      "email": "user@domain.com",
      "password": "Password123!",
      "remember": true
    }
    ```
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "refresh_token": "v1.MZx...",
        "expires_at": 1781878200,
        "token_type": "bearer",
        "user": {
          "id": "a57fe565-8c35-4d6f-9f35-25ca3223c555",
          "email": "user@domain.com",
          "display_name": "John Doe",
          "role": "user",
          "plan": "pro"
        }
      },
      "message": "Signed in successfully.",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

#### `GET /api/auth/me`
Retrieves the logged-in user context.
*   **Full Local URL**: `http://localhost:5001/api/auth/me`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/auth/me`
*   **Headers**: `Authorization: Bearer <access_token>`
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "id": "a57fe565-8c35-4d6f-9f35-25ca3223c555",
        "email": "user@domain.com",
        "display_name": "John Doe",
        "plan": "pro",
        "role": "user"
      },
      "message": "User session fetched successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

---

### ── Dashboard & Sessions ──

#### `GET /api/dashboard`
Fetches all dashboard stats, charts, and today's break schedule in one request.
*   **Full Local URL**: `http://localhost:5001/api/dashboard`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/dashboard`
*   **Headers**: `Authorization: Bearer <access_token>`
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "user": {
          "id": "a57fe565-8c35-4d6f-9f35-25ca3223c555",
          "display_name": "John Doe",
          "plan": "pro",
          "initials": "JD"
        },
        "stats": {
          "breaks_today": 3,
          "breaks_target": 5,
          "streak_days": 14,
          "pain_score": 2,
          "time_moved_minutes": 15
        },
        "next_session": {
          "id": "c10d3ea8-d6f7-40e1-b4fe-762bc2d5c391",
          "title": "Shoulder Decompression",
          "scheduled_at": "2026-06-18T16:00:00.000Z",
          "duration_secs": 180
        },
        "health_score": {
          "score": 85,
          "change_this_week": 5,
          "consistency_pct": 90
        },
        "weekly_progress": [
          { "day": "Mon", "breaks": 5, "target": 5, "is_today": false, "is_future": false },
          { "day": "Tue", "breaks": 4, "target": 5, "is_today": true, "is_future": false }
        ],
        "today_schedule": [
          { "id": "c10d3ea8", "time": "12:00 PM", "exercise": "Shoulder Decompression", "status": "completed" }
        ]
      },
      "message": "Dashboard data retrieved successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

#### `PATCH /api/dashboard/sessions/:id/complete`
Logs completion of a scheduled move session.
*   **Full Local URL**: `http://localhost:5001/api/dashboard/sessions/c10d3ea8-d6f7-40e1-b4fe-762bc2d5c391/complete`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/dashboard/sessions/c10d3ea8-d6f7-40e1-b4fe-762bc2d5c391/complete`
*   **Headers**: `Authorization: Bearer <access_token>`, `Content-Type: application/json`
*   **Request Body**:
    ```json
    {
      "mood_after": 5,
      "completed_at": "2026-06-18T14:30:00.000Z"
    }
    ```
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "id": "c10d3ea8-d6f7-40e1-b4fe-762bc2d5c391",
        "status": "completed",
        "completed_at": "2026-06-18T14:30:00.000Z",
        "mood_after": 5,
        "streak_update_via": "realtime"
      },
      "message": "Session completed successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

---

### ── Pain Conditions ──

#### `GET /api/conditions`
Lists all desk-related pain conditions. Supports optional search and region filters.
*   **Full Local URL**: `http://localhost:5001/api/conditions?body_region=upper&search=anxiety`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/conditions?body_region=upper&search=anxiety`
*   **Headers**: None (Publicly readable)
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "conditions": [
          {
            "id": "5e3e42ba-40d2-4a60-9c26-2c0831c135e8",
            "name": "Anxiety / Stress",
            "slug": "anxiety-stress",
            "description": "Chronic desk-based stress tension",
            "body_region": "mental",
            "icon": "😰",
            "severity": "medium",
            "exercise_count": 4
          }
        ]
      },
      "message": "Conditions retrieved successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

#### `POST /api/conditions/user`
Binds a condition to the user's active tracked conditions list.
*   **Full Local URL**: `http://localhost:5001/api/conditions/user`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/conditions/user`
*   **Headers**: `Authorization: Bearer <access_token>`, `Content-Type: application/json`
*   **Request Body**:
    ```json
    {
      "condition_id": "5e3e42ba-40d2-4a60-9c26-2c0831c135e8",
      "severity": "moderate",
      "onset_date": "2026-06-01",
      "notes": "Feels tight after sitting for 4 hours."
    }
    ```
*   **Success Response (201)**:
    ```json
    {
      "success": true,
      "data": {
        "id": "77f98d9e-1e4a-4dbb-8cd9-183fae3c12f4",
        "user_id": "a57fe565-8c35-4d6f-9f35-25ca3223c555",
        "condition_id": "5e3e42ba-40d2-4a60-9c26-2c0831c135e8",
        "severity": "moderate",
        "is_active": true
      },
      "message": "Condition tracked successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

#### `DELETE /api/conditions/user/:id`
Removes a condition from the user's active tracked list.
*   **Full Local URL**: `http://localhost:5001/api/conditions/user/77f98d9e-1e4a-4dbb-8cd9-183fae3c12f4`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/conditions/user/77f98d9e-1e4a-4dbb-8cd9-183fae3c12f4`
*   **Headers**: `Authorization: Bearer <access_token>`
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": null,
      "message": "Condition removed from profile successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

---

### ── Exercises ──

#### `GET /api/exercises`
Lists all published moves. Results are dynamically filtered by category, search text, or difficulty.
*   **Full Local URL**: `http://localhost:5001/api/exercises?difficulty=beginner&limit=10`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/exercises?difficulty=beginner&limit=10`
*   **Headers**: `Authorization: Bearer <access_token>` (Optional)
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "exercises": [
          {
            "id": "e89133bd-a5b8-4c91-a1de-c4e235e18efc",
            "name": "Neck Extension Stretch",
            "difficulty": "beginner",
            "duration_min": 2,
            "min_plan_required": "free"
          }
        ],
        "total": 45,
        "page": 1,
        "limit": 10,
        "total_pages": 5
      },
      "message": "Exercises retrieved successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

---

### ── Badges ──

#### `GET /api/badges`
Retrieves full catalogue items.
*   **Full Local URL**: `http://localhost:5001/api/badges`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/badges`
*   **Headers**: None
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "badges": [
          {
            "id": "b1111111-2222-3333-4444-555555555555",
            "name": "First Break",
            "emoji": "🥉",
            "category": "milestones",
            "points": 50
          }
        ]
      },
      "message": "Badges retrieved successfully",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

#### `POST /api/badges/user/:badge_id/notify`
Marks a recently unlocked badge as seen to dismiss notification flags.
*   **Full Local URL**: `http://localhost:5001/api/badges/user/b1111111-2222-3333-4444-555555555555/notify`
*   **Full Dev URL**: `https://micromove-api.vercel.app/api/badges/user/b1111111-2222-3333-4444-555555555555/notify`
*   **Headers**: `Authorization: Bearer <access_token>`
*   **Success Response (200)**:
    ```json
    {
      "success": true,
      "data": {
        "notified": true,
        "badge_id": "b1111111-2222-3333-4444-555555555555"
      },
      "message": "Badge marked as notified",
      "timestamp": "2026-06-18T14:30:00.000Z"
    }
    ```

---

### ── File Upload (Profile Avatar) ──

#### `POST /storage/v1/object/avatars/:userId/avatar.png`
Direct upload to Supabase Storage Bucket.
*   **Full Local URL**: `http://localhost:54321/storage/v1/object/avatars/a57fe565-8c35-4d6f-9f35-25ca3223c555/avatar.png`
*   **Full Dev URL**: `https://yibuufuvvxdlltagsaex.supabase.co/storage/v1/object/avatars/a57fe565-8c35-4d6f-9f35-25ca3223c555/avatar.png`
*   **Headers**: `Authorization: Bearer <access_token>`, `Content-Type: image/png`
*   **Request Body**: Raw binary data of the file (PNG format)
*   **Success Response (200)**:
    ```json
    {
      "Key": "avatars/a57fe565-8c35-4d6f-9f35-25ca3223c555/avatar.png"
    }
    ```

---

## 5. Code Snippets

Ready-to-copy code blocks for standard API calls.

### curl (Sign-in & Fetch Dashboard)

```bash
# 1. Authenticaton Sign-in
TOKEN=$(curl -s -X POST "http://localhost:5001/api/auth/signin" \
  -H "Content-Type: application/json" \
  -d '{"email": "sumit.developer@example.com", "password": "SecurePassword123!"}' \
  | jq -r '.data.access_token')

# 2. Get Dashboard Data
curl -s -X GET "http://localhost:5001/api/dashboard" \
  -H "Authorization: Bearer $TOKEN"
```

### JavaScript fetch()

```javascript
async function fetchDashboard(email, password) {
  const apiBase = "http://localhost:5001";
  
  // Sign In
  const authRes = await fetch(`${apiBase}/api/auth/signin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  
  const authData = await authRes.json();
  if (!authData.success) throw new Error(authData.message);
  
  const token = authData.data.access_token;
  
  // Fetch Dashboard
  const dashboardRes = await fetch(`${apiBase}/api/dashboard`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`
    }
  });
  
  return await dashboardRes.json();
}
```

### Python requests

```python
import requests

def get_dashboard(email, password):
    base_url = "http://localhost:5001"
    
    # Authenticate
    auth_payload = {"email": email, "password": password}
    auth_resp = requests.post(f"{base_url}/api/auth/signin", json=auth_payload)
    auth_data = auth_resp.json()
    
    if not auth_data.get("success"):
        raise Exception(auth_data.get("message"))
        
    token = auth_data["data"]["access_token"]
    
    # Fetch data
    headers = {"Authorization": f"Bearer {token}"}
    db_resp = requests.get(f"{base_url}/api/dashboard", headers=headers)
    return db_resp.json()
```

---

## 6. Postman/Thunder Collection

Import the JSON snippet below directly into Postman or Thunder Client.

```json
{
  "info": {
    "_postman_id": "76161405-b131-419b-a010-0ec783fd0191",
    "name": "MicroMove API Collection",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Sign In",
          "event": [
            {
              "listen": "test",
              "script": {
                "exec": [
                  "const response = pm.response.json();",
                  "if (response.success && response.data.access_token) {",
                  "    pm.environment.set(\"accessToken\", response.data.access_token);",
                  "}"
                ],
                "type": "text/javascript"
              }
            }
          ],
          "request": {
            "method": "POST",
            "header": [
              { "key": "Content-Type", "value": "application/json" }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"email\": \"sumit.developer@example.com\",\n  \"password\": \"SecurePassword123!\"\n}"
            },
            "url": {
              "raw": "{{baseUrl}}/api/auth/signin",
              "host": ["{{baseUrl}}"],
              "path": ["api", "auth", "signin"]
            }
          }
        },
        {
          "name": "Get Session context (Me)",
          "request": {
            "method": "GET",
            "header": [
              { "key": "Authorization", "value": "Bearer {{accessToken}}" }
            ],
            "url": {
              "raw": "{{baseUrl}}/api/auth/me",
              "host": ["{{baseUrl}}"],
              "path": ["api", "auth", "me"]
            }
          }
        }
      ]
    },
    {
      "name": "Dashboard",
      "item": [
        {
          "name": "Get Overview Data",
          "request": {
            "method": "GET",
            "header": [
              { "key": "Authorization", "value": "Bearer {{accessToken}}" }
            ],
            "url": {
              "raw": "{{baseUrl}}/api/dashboard",
              "host": ["{{baseUrl}}"],
              "path": ["api", "dashboard"]
            }
          }
        },
        {
          "name": "Complete Scheduled Session",
          "request": {
            "method": "PATCH",
            "header": [
              { "key": "Authorization", "value": "Bearer {{accessToken}}" },
              { "key": "Content-Type", "value": "application/json" }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"mood_after\": 5\n}"
            },
            "url": {
              "raw": "{{baseUrl}}/api/dashboard/sessions/:id/complete",
              "host": ["{{baseUrl}}"],
              "path": ["api", "dashboard", "sessions", ":id", "complete"],
              "variable": [
                { "key": "id", "value": "c10d3ea8-d6f7-40e1-b4fe-762bc2d5c391" }
              ]
            }
          }
        }
      ]
    },
    {
      "name": "Conditions",
      "item": [
        {
          "name": "List Public Conditions",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{baseUrl}}/api/conditions?body_region=upper",
              "host": ["{{baseUrl}}"],
              "path": ["api", "conditions"],
              "query": [
                { "key": "body_region", "value": "upper" }
              ]
            }
          }
        },
        {
          "name": "Track User Condition",
          "request": {
            "method": "POST",
            "header": [
              { "key": "Authorization", "value": "Bearer {{accessToken}}" },
              { "key": "Content-Type", "value": "application/json" }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"condition_id\": \"5e3e42ba-40d2-4a60-9c26-2c0831c135e8\",\n  \"severity\": \"moderate\"\n}"
            },
            "url": {
              "raw": "{{baseUrl}}/api/conditions/user",
              "host": ["{{baseUrl}}"],
              "path": ["api", "conditions", "user"]
            }
          }
        }
      ]
    }
  ],
  "event": [
    {
      "listen": "prerequest",
      "script": {
        "exec": [
          "if (!pm.environment.get(\"baseUrl\")) {",
          "    pm.environment.set(\"baseUrl\", \"http://localhost:5001\");",
          "}"
        ],
        "type": "text/javascript"
      }
    }
  ]
}
```
