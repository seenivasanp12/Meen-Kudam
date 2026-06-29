# Meen Kudam API — Auth Endpoint Testing

Base URL: `http://localhost:5000`

## Dev test credentials

| Field | Value |
|-------|-------|
| Phone | `+919999999999` |
| OTP   | `123456` (always accepted in non-production) |

---

## 1. Health check

```bash
curl -s http://localhost:5000/health | jq
```

Expected:
```json
{ "status": "ok", "env": "development" }
```

---

## 2. Send OTP

```bash
curl -s -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919999999999"}' | jq
```

Expected:
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "expiresIn": 300
}
```

Error — invalid phone:
```bash
curl -s -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "123"}' | jq
```

Expected:
```json
{
  "success": false,
  "errors": [{ "msg": "Invalid phone number", "path": "phone" }]
}
```

---

## 3. Verify OTP (dev bypass)

```bash
curl -s -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919999999999", "otp": "123456"}' | jq
```

Expected:
```json
{
  "success": true,
  "message": "Login successful",
  "token": "<JWT>",
  "user": {
    "id": "...",
    "phone": "+919999999999",
    "role": "customer",
    "isVerified": true
  }
}
```

Error — wrong OTP:
```bash
curl -s -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919999999999", "otp": "000000"}' | jq
```

Error — expired / not found:
```json
{
  "success": false,
  "message": "OTP expired or not found. Please request a new one."
}
```

---

## 4. Get current user (protected)

First capture the token from step 3:

```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919999999999", "otp": "123456"}' | jq -r '.token')

echo "Token: $TOKEN"
```

Then call the protected endpoint:
```bash
curl -s http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer $TOKEN" | jq
```

No token → 401:
```bash
curl -s http://localhost:5000/api/auth/me | jq
# { "success": false, "message": "No token provided" }
```

---

## 5. Full flow — one-liner

```bash
# 1. Send OTP (dev)
curl -s -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919999999999"}' | jq '.message'

# 2. Verify OTP and grab token
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919999999999", "otp": "123456"}' | jq -r '.token')

# 3. Use token
curl -s http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer $TOKEN" | jq '.user | {id, phone, role}'
```

---

## 6. Menu API (public)

```bash
# All items
curl -s "http://localhost:5000/api/menu" | jq '.pagination'

# Filter by meal period
curl -s "http://localhost:5000/api/menu?mealPeriod=breakfast" | jq '.data | length'

# Veg only
curl -s "http://localhost:5000/api/menu?isVeg=true&sortBy=price_asc" | jq '[.data[] | {name, price}]'

# Search
curl -s "http://localhost:5000/api/menu?search=biryani" | jq '[.data[] | .name]'

# Single item by itemCode
curl -s "http://localhost:5000/api/menu/bk-002" | jq '.data | {name, nameInTamil, price, isBestseller}'
```

---

## 7. Rate limits

| Endpoint     | Limit             |
|--------------|-------------------|
| /api/auth/*  | 10 req / 15 min   |
| /api/auth/send-otp | 5 req / hour (per phone) |
| /api/menu/*  | 200 req / 15 min  |
| /api/orders  | 200 req / 15 min  |

Exceeding a limit returns HTTP 429:
```json
{ "success": false, "message": "Too many auth attempts. Please try again in 15 minutes." }
```
