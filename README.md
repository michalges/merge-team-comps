# Merge Team Comps

A browser/database of all possible Merge Tactics team compositions.

## Technologies Used

- **Framework:** [Next.js 16](https://nextjs.org/)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS 4](https://tailwindcss.com/), [Shadcn](https://ui.shadcn.com/)
- **Database:** [PostgreSQL](https://www.postgresql.org/) with [Drizzle ORM](https://orm.drizzle.team/)
- **State Management:** [TanStack Query](https://tanstack.com/query/latest) (React Query)

## How to Run

### Prerequisites

- [Bun](https://bun.sh)
- Docker

### Setup Steps

1. **Clone the repository:**

   ```bash
   git clone https://github.com/michalges/merge-team-comps.git
   cd merge-team-comps
   ```

2. **Install dependencies:**

   ```bash
   bun install
   ```

3. **Environment Setup:**

   Copy the example environment file and edit the values if needed. You can omit the analytics variables altogether:

   ```bash
   cp .env.example .env
   ```

4. **Start the Database:**

   Run the database container:

   ```bash
   docker compose up db -d
   ```

5. **Run Database Migrations:**

   Apply the database schema to the newly started database:

   ```bash
   bun run db:migrate
   ```

   After changing `src/db/schema`, create a migration with `bun run db:generate` and commit the files it adds to `drizzle/`. The Docker image runs pending migrations on startup.

6. **Seed the Database:**

   Populate the database with initial data (troops, traits, and combinations):

   ```bash
   bun run db:seed
   ```

7. **Run the development server:**

   ```bash
   bun run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
