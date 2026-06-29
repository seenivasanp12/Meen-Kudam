'use strict';

const COLORS = {
  reset:  '\x1b[0m',
  dim:    '\x1b[2m',
  red:    '\x1b[31m',
  yellow: '\x1b[33m',
  green:  '\x1b[32m',
  cyan:   '\x1b[36m',
  white:  '\x1b[37m',
};

const LEVELS = {
  error: { label: 'ERROR', color: COLORS.red    },
  warn:  { label: 'WARN ', color: COLORS.yellow  },
  info:  { label: 'INFO ', color: COLORS.green   },
  debug: { label: 'DEBUG', color: COLORS.cyan    },
};

function timestamp() {
  return new Date().toISOString();
}

function log(level, message, meta) {
  if (process.env.NODE_ENV === 'test') return;

  const { label, color } = LEVELS[level];
  const ts   = `${COLORS.dim}${timestamp()}${COLORS.reset}`;
  const lvl  = `${color}${label}${COLORS.reset}`;
  const msg  = typeof message === 'object' ? JSON.stringify(message) : message;
  const extra = meta ? ` ${COLORS.dim}${JSON.stringify(meta)}${COLORS.reset}` : '';

  console.log(`${ts} [${lvl}] ${msg}${extra}`);
}

const logger = {
  error: (msg, meta) => log('error', msg, meta),
  warn:  (msg, meta) => log('warn',  msg, meta),
  info:  (msg, meta) => log('info',  msg, meta),
  debug: (msg, meta) => {
    if (process.env.NODE_ENV !== 'production') log('debug', msg, meta);
  },
};

module.exports = logger;
