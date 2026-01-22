
# Jaqpot Games - Casino & Provider Integration

This project is a mission-critical simulation of a technical integration between a **Casino Platform** and a **Game Provider**. The core focus is on financial integrity, distributed systems resilience, and secure communication.

---

## Tech Stack

- **Node.js 22 (ESM)**: Utilizing the latest runtime features.
- **Fastify**: Chosen for its high performance and excellent TypeScript support via `fastify-type-provider-zod`.
- **Drizzle ORM + Postgres.js**: A type-safe approach to SQL, ensuring superior performance compared to standard `pg`.
- **Zod**: Single source of truth for schema validation and static typing.
- **Docker & Docker Compose**: For a reproducible and isolated development environment.

---

## Architecture & Engineering Principles

The project follows a **Modular Monolith** architecture. While both services reside in the same repository, there is a strict logical separation between the `Casino` (Wallet/Authoritative) and `Provider` (Game Logic) domains.

### Financial Integrity & Resilience
- **Atomic Transactions**: All wallet operations are wrapped in SQL transactions. We use **Row-Level Locking (`FOR UPDATE`)** to prevent race conditions and "double-spending" under extreme concurrency.
- **Dual-Layer Idempotency**:
  1. **Database Level**: Unique constraints on external transaction IDs.
  2. **Application Level**: **Response Caching**, ensuring that retried requests receive the original successful response without re-processing balances.
- **HMAC-SHA256 Security**: Implementation of digital signatures on headers to ensure data integrity and non-repudiation in bidirectional communication.
- **Tombstone Strategy**: Advanced rollback logic to prevent "Late Debits." If a rollback arrives for a transaction that hasn't reached the system yet, a "Tombstone" record is created to block the delayed debit.

---

## Getting Started

### 1. Environment Setup
```bash
cp .env.example .env
npm install
```

### 2. Infrastructure (Docker)
We use Docker Compose to spin up the database and a management tool:
```bash
docker compose up -d
```

### 3. Database Setup & Seeding
```bash
npm run db:generate
npm run db:migrate
npm run db:seed      # Populates DB with a test User, Wallet, and Game
```

### 4. Running the Server
```bash
npm run dev
```
- **Swagger UI**: Available at [http://localhost:3000/docs](http://localhost:3000/docs)
- **Logs**: Structured logging powered by `pino-pretty`.

---

## Technical Validation (Demo Flows)

To satisfy the requirement of a "single command sequence to run end-to-end," we provide several validation scripts:

### 1. Simple Game Round (E2E)
Orchestrates: **Launch → GetBalance → Debit → Credit**.
```bash
# 1. Get IDs (list script helpers)
npm run list-users
npm run list-games

# 2. Run simulation
npm run test:e2e -- <USER_UUID> <GAME_UUID>
```

### 2. Full System Simulation (Test Driver)
The most complete test-driver: **Casino Handshake → Provider Simulation**.
```bash
npx tsx src/scripts/test-test-driver.ts <USER_UUID> <GAME_UUID>
```

### 3. Advanced Integrity Test
Validates concurrency, strict idempotency, and insufficient balance scenarios:
```bash
npm run test:advanced -- <USER_UUID>
```

### 4. Integrity Stress Test
Exhaustive test for Tombstones, Win-Blocked Rollbacks, and Row-Level Locking:
```bash
npm run test:integrity
```

---

## Project Structure
- `src/core`: Shared utilities (Security/HMAC, Custom Errors).
- `src/infra`: Database connection setup and HTTP server configuration.
- `src/modules/casino`: Authoritative wallet domain and financial transaction logic.
- `src/modules/provider`: Game engine simulation and session management.
- `src/scripts`: Automation tools, seeding, and integration test drivers.

