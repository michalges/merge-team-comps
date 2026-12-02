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

- Node.js (Latest LTS recommended)
- Docker Desktop or Docker Compose

### Setup Steps

1. **Clone the repository:**

   ```bash
   git clone https://github.com/michalges/merge-team-comps.git
   cd merge-team-comps
   ```

2. **Install dependencies:**

   ```bash
   npm install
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

5. **Sync the Database Schema:**

   Apply the database schema to the newly started database:

   ```bash
   npx drizzle-kit push
   ```

6. **Seed the Database:**

   Populate the database with initial data (troops, traits, and combinations):

   ```bash
   npm run db:seed
   ```

7. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Updating Game Data

Troops and traits are seeded from [`src/db/seeding/seeding-data.json`](src/db/seeding/seeding-data.json), with images in `src/db/seeding/images` (named after each `simplifiedName`). They can also be edited in the `/admin` panel.

- **Traits:** `maxCount` is the highest breakpoint. Breakpoints are every 2 troops up to it (`2` → 2, `4` → 2/4, `6` → 2/4/6). `active` holds one line per breakpoint below the max, and `maxed` the max effect. Both are optional. Without them the trait card shows only the `description`.
- **Troops:** set `"orbOnly": true` for troops that aren't in the normal shop and can only be unlocked with orbs (Ruler Quest rewards). The **Orb troops** filter limits how many of them a comp may contain.

After changing the data, re-sync the schema and re-seed (this regenerates all combinations):

```bash
npx drizzle-kit push
npm run db:seed
```

With 29 troops this generates ~2.18M combinations (~3.8 GB database including indexes), so seeding takes a while.
