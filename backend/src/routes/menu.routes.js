'use strict';
const { Router } = require('express');
const { getAll, getById } = require('../controllers/menu.controller');
const { apiLimiter }      = require('../middleware/rateLimiter');

const router = Router();

router.use(apiLimiter);

router.get('/', getAll);
router.get('/:id', getById);

module.exports = router;
