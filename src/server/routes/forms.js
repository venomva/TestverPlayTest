const express = require('express');
const router = express.Router();

const countries = {
  'United States': { 'California': ['Los Angeles', 'San Francisco', 'San Diego'], 'New York': ['NYC', 'Buffalo', 'Albany'], 'Texas': ['Austin', 'Houston', 'Dallas'] },
  'India': { 'Karnataka': ['Bangalore', 'Mysore'], 'Maharashtra': ['Mumbai', 'Pune'], 'Delhi': ['New Delhi'] },
  'United Kingdom': { 'England': ['London', 'Manchester'], 'Scotland': ['Edinburgh', 'Glasgow'] },
  'Germany': { 'Bavaria': ['Munich', 'Nuremberg'], 'Berlin': ['Berlin'] }
};

router.get('/', (req, res) => {
  res.renderPage('modules/forms', { title: 'Form Elements', page: 'forms', countries });
});

router.post('/submit', (req, res) => {
  res.json({ ok: true, received: req.body });
});

router.get('/cascade', (req, res) => {
  const country = req.query.country;
  const state = req.query.state;
  if (state && countries[country] && countries[country][state]) {
    return res.json(countries[country][state]);
  }
  if (country && countries[country]) {
    return res.json(Object.keys(countries[country]));
  }
  res.json(Object.keys(countries));
});

module.exports = router;
