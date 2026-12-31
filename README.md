# Mogadishu Beauty

Booking website for henna, makeup, hair and skincare. React (Vite) + Node.js (Express) + MySQL 8.

## Set up (once)

1. `npm install`
2. `npm run db:setup` creates `server/.env`. If MySQL refuses the login, put your MySQL password in `DB_PASSWORD` in that file and run it again. It then creates the `mogadishu_beauty` database and the demo content.

## Run

`npm run dev`, then open http://localhost:5173

| Command | What it does |
| --- | --- |
| `npm test` | API tests, in a separate `mogadishu_beauty_test` database |
| `npm run db:reset` | **Deletes all data** and creates the demo content again |
| `npm run build` then `npm start` | Production: website and API together on port 4000. Set `NODE_ENV=production` and use HTTPS |

## Demo accounts

The password for all of them is `SEED_PASSWORD` in `server/.env`.

| Role | Log in with |
| --- | --- |
| Customer | asma@gmail.com |
| Professional | faiza@gmail.com |
| Admin | admin@mogadishubeauty.com |

Before going live, change the demo passwords or delete the demo accounts.

## Password reset

Set `SMTP_URL` in `server/.env` to send reset emails. Without it, the reset link is printed in the server window.

## Folders

- `client/src/pages` one file per screen, `client/src/styles.css` all styling
- `server/src/routes` the API, `server/db` tables and demo content
- `server/uploads` photos uploaded by professionals
