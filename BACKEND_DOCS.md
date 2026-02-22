# 🔷 Al-Atayeb (الأطيب) Backend Specification v1.0

## 1. Project Overview & Architecture
The Al-Atayeb system is a specialized ERP designed for high-volume order management. The architecture follows a standard **Client-Server** model with real-time capabilities.

*   **Frontend:** React (SPA) + Tailwind CSS.
*   **Backend:** Node.js + Express (RESTful API).
*   **Database:** SQLite3 (Local file-based for zero-config deployment).
*   **Real-time:** Socket.io (for instant chat and KPI dashboard updates).
*   **Authentication:** JWT-based stateless authentication.

---

## 2. Backend Stack & Folder Structure
### Recommended Stack
- **Runtime:** Node.js (LTS)
- **Web Framework:** Express.js
- **Database Driver:** `sqlite3` or `better-sqlite3`
- **Real-time:** `socket.io`
- **Utilities:** `cors`, `body-parser`, `dotenv`, `morgan`, `bcryptjs`, `jsonwebtoken`

### Proposed Folder Structure
```text
/backend
├── /src
│   ├── /config         # DB Connection & Env variables
│   ├── /controllers    # Request handlers (Order, Customer, Product)
│   ├── /middleware     # Auth, Error handling, Operational Day logic
│   ├── /models         # Database schemas & queries
│   ├── /routes         # API Route definitions
│   ├── /services       # Socket.io events & Analytics engine
│   └── server.js       # Entry point
├── /data
│   └── database.sqlite # SQLite data file
├── seed.js             # Initial mock data and system definitions
└── package.json
```

---

## 3. Database Schema (SQLite)

### `system_definitions`
Stores dynamic UI configuration.
- `id` (TEXT, PK): e.g., 'cust_tags', 'units'.
- `label` (TEXT): Display name.
- `items` (JSON/TEXT): Array of objects `[{name: 'VIP', active: true}]`.

### `customers`
- `id` (TEXT, PK)
- `customerCode` (INTEGER, UNIQUE): Incremental ID.
- `name` (TEXT)
- `phones` (TEXT): JSON array of phone strings.
- `addresses` (TEXT): JSON array of address strings.
- `tags` (TEXT): JSON array of tag strings.
- `loyaltyPoints` (REAL)
- `notes` (TEXT)

### `orders`
- `id` (TEXT, PK)
- `invoiceNumber` (TEXT, UNIQUE): Format `DDMMYY + 5-digit sequence`.
- `operationalDay` (TEXT): YYYY-MM-DD (Calculated: Day -1 if before 03:00 AM).
- `status` (TEXT): Current workflow state.
- `customer` (TEXT): JSON snapshot of customer data.
- `items` (TEXT): JSON array of `OrderItem`.
- `discount` (TEXT): JSON `{type, value, reason}`.
- `metadata` (TEXT): JSON for source, courier, and timing.
- `evaluation` (TEXT): JSON for quality scores.
- `timestamps` (TEXT): JSON for workflow progression times.

---

## 4. API Endpoints

### 📦 Orders
| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/orders` | Query by `status`, `operationalDay`, or `search`. |
| `POST` | `/api/orders` | Create order. Calculate `invoiceNumber` & `operationalDay`. |
| `PUT` | `/api/orders/:id` | Update status or content. Emit Socket.io event. |

### 👥 Customers
| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/customers` | Search by phone or name. |
| `POST` | `/api/customers` | Upsert customer (check existence by phone). |
| `GET` | `/api/customers/:id/stats` | Aggregate total orders, net value, and loyalty. |

### 🍎 Products & Settings
| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Get current product list. |
| `POST` | `/api/products` | Add/Update product/prices. |
| `GET` | `/api/definitions` | Fetch all dropdown lists. |
| `PUT` | `/api/definitions/:id` | Update active items in a definition list. |

---

## 5. Core Logic Implementation

### The 18-Hour Day Utility
Orders placed between 00:00 and 03:00 must be assigned to the *previous* calendar date.
```javascript
function getOperationalDay(date = new Date()) {
    const hour = date.getHours();
    const d = new Date(date);
    if (hour < 3) d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
}
```

### Real-time Sync
On every order status update:
1. Update Database.
2. `io.emit('order_update', updatedOrder)` to notify all preparation screens.
3. `io.emit('kpi_update', getDailyStats())` to update supervisor dashboards.

---

## 6. Step-by-Step Implementation (Cursor-Friendly)

### Phase 1: Setup
1.  Initialize project: `npm init -y`.
2.  Install: `npm install express sqlite3 cors socket.io jsonwebtoken bcryptjs`.
3.  Setup `server.js` with basic Express listener and Socket.io attach.

### Phase 2: Database Layer
1.  Create `db.js`: Initialize SQLite connection.
2.  Run `CREATE TABLE` scripts for all models.
3.  Create `seed.js`: Import `INITIAL_SYSTEM_DEFINITIONS` from the frontend to populate the `system_definitions` table.

### Phase 3: Order Management
1.  Implement `POST /api/orders`: Logic to find max sequence for today's invoice and insert.
2.  Implement `PUT /api/orders/:id`: Logic to patch fields and emit real-time updates.

### Phase 4: Customer Intelligence
1.  Implement `GET /api/customers`: Fuzzy search by phone/name.
2.  Implement `POST /api/customers`: Logic to update address/tags if phone matches existing.

### Phase 5: Security & Optimization
1.  Add `JWT` middleware to protected routes.
2.  Add indexes on `orders.operationalDay` and `customers.phones` for speed.
```