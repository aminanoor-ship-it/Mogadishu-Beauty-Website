import { app } from './app.js';
import { config } from './config.js';
import { query } from './db.js';

try {
  await query('SELECT 1 FROM users LIMIT 1');
} catch (err) {
  console.error(`Cannot use the MySQL database: ${err.message}\nCheck server/.env, then run "npm run db:setup".`);
  process.exit(1);
}
app.listen(config.port, () => console.log(`API ready on http://localhost:${config.port}`));
