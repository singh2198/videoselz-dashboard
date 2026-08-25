import app from './app.js';
// Importing the db module here guarantees the schema is applied before the
// server starts accepting requests.
import './db/index.js';

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Videoselz API listening on http://localhost:${PORT}`);
});
