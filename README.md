# Spyrosoft frontend

React app for the UK generation mix, the cleanest time to charge, and charger reservations. The API is a separate repository: [spyrosoft-task-backend](https://github.com/AWaligoraa/spyrosoft-task-backend).

## Live

https://energy-task-frontend.onrender.com

The API is https://energy-task.onrender.com. On Render, `VITE_API_URL` is that address and it is baked in when the site is built. The committed `.env` stays `http://localhost:8080` for local development. Changing the public API address needs a new frontend deploy.

## Tech stack

The task allows a React, Angular or Vue frontend, written in TypeScript. This one is React 19 with TypeScript. It is a separate static application, so the database password never reaches the browser.

| Piece | Choice | Why |
| --- | --- | --- |
| UI | React and TypeScript | The task requires TypeScript and one of those three frameworks. React components match the three screens: mix, charging window and reservations. |
| Build | Vite | One dev server and one production build. `VITE_API_URL` is read at build time, so the same code runs locally and on Render. |
| Dates | date-fns | One date library for the whole app. A shown time uses the browser timezone. |
| Charts | Recharts | The donuts and the history line sit in `ResponsiveContainer`, so they shrink on a narrow screen. |
| Tests | Vitest and React Testing Library | A test renders the page and checks what the user sees. |
| Lint | oxlint | The same check runs locally and in GitHub Actions. |

Styles live in `index.css`. There is no component library.

## Run locally

Node.js 22. Start the backend first, then:

```powershell
git clone https://github.com/AWaligoraa/spyrosoft-task-frontend.git
cd spyrosoft-task-frontend
npm install
npm run dev
```

Open http://localhost:5173. The API address is `VITE_API_URL` in `.env`. Use that host, not `127.0.0.1` or another port: the backend allows `http://localhost:5173`.

```powershell
npm test
npm run lint
```

## Decisions

- Dates go through date-fns. A charging window and a reservation are shown in the browser's timezone, so the user sees the same moment on their own clock. The history chart labels each day with the London date. The tooltip uses the browser clock, so midnight in London reads as 1:00 in Poland.
- The API address comes from `import.meta.env.VITE_API_URL`. The same application runs locally and on Render without a code change.
- The screen turns HTTP statuses into sentences. The API does not put the exception text in the response body. A known validation error shows `Charging time must be between 1 and 6 hours`, the same sentence the API returns.
- Charts sit in `ResponsiveContainer`, and the week calendar becomes one column on a narrow screen. Repeated styles live in `index.css`.
- English is the default, so the tests keep stable strings. Polish is a toggle stored in the browser. The API stays in English, and the UI translates the known messages when it draws them.

## Tests

Vitest and React Testing Library render the page against a fake `fetch`. They check what the user sees.

They cover the page rendering, the mix for one, two and three days, a partial day, a failed mix request, the history chart when its own request fails, a missing name, a start in the past, more than six hours, saving a reservation, a charger that is already booked, cancel, and the bookable-window request with and without a city.

## Extras

- Light and dark theme, in addition to the system preference.
- Polish and English.
- Layout that stays usable on a narrow screen.
- Export of the current reservations to an `.ics` file.
- A line of the clean share for the previous seven London days, one point per half hour.
- "Only a time I can book", with an optional city, when searching for the charging window.
- GitHub Actions runs lint, tests and the production build on every push and pull request to `main`.
