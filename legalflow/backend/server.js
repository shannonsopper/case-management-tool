require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

// Initialize database (creates tables if needed)
require('./database');

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Start alert service (cron jobs)
const { startAlertService } = require('./services/alertService');
startAlertService();

// Routes
app.use('/api/verfahren', require('./routes/verfahren'));
app.use('/api/instanzen', require('./routes/instanzen'));
app.use('/api/fristen', require('./routes/fristen'));
app.use('/api/termine', require('./routes/termine'));
app.use('/api/aufgaben', require('./routes/aufgaben'));
app.use('/api/dokumente', require('./routes/dokumente'));
app.use('/api/rvg', require('./routes/rvg'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/anwaelte', require('./routes/anwaelte'));
app.use('/api/mandanten', require('./routes/mandanten'));
app.use('/api/gegner', require('./routes/gegner'));
app.use('/api/email', require('./routes/email'));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`LegalFlow Backend running on port ${PORT}`);
});
