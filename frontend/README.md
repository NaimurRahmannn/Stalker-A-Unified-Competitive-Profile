# Stalker frontend

The Next.js app for [Stalker](../README.md). It needs the [backend](../backend/README.md) to be running.

```powershell
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Open <http://localhost:3000>.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Creates a production build |
| `npm start` | Serves the production build |
| `npm run lint` | Checks the code with ESLint |
| `npm run test:hackathons` | Runs every frontend test, despite its name |
| `npx tsc --noEmit` | Checks the types |

Pages are in `src/app`, and each area has its own folder in `src/features`. The [architecture guide](../docs/architecture.md#frontend) explains the structure.

This project uses Next.js 16, which differs from earlier versions. Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js feature.
