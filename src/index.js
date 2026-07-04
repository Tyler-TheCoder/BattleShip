import './style.css';
const DOMController = require('./modules/DOMController');

// Boot the game
document.addEventListener('DOMContentLoaded', () => {
  new DOMController();
});
