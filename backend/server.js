const app = require('./src/app');
const env = require('./src/config/env');

app.listen(env.port, () => {
  console.log(`DeadlineVault API listening on http://localhost:${env.port}`);
});
