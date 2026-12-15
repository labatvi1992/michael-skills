'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { formatLabel } = require('./label');

test('keeps clean labels unchanged', () => {
  assert.equal(formatLabel('ready'), 'ready');
});
