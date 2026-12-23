'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const redesign = fs.readFileSync('css/sanrio-redesign.css', 'utf8');
const polish = fs.readFileSync('css/sanrio-life-polish.css', 'utf8');

test('character poster aura from the redesign layer is explicitly disabled by the final polish layer', () => {
  assert.doesNotMatch(redesign, /\.duo:after\s*\{/, 'the legacy circular aura source must be removed, not merely hidden');
  const redesignLink = html.indexOf('css/sanrio-redesign.css');
  const polishLink = html.indexOf('css/sanrio-life-polish.css');
  assert.ok(redesignLink >= 0 && polishLink > redesignLink, 'the override stylesheet must load after the redesign stylesheet');
  assert.match(polish, /#home \.hero #duo\.duo::after[\s\S]*?content:none!important;[\s\S]*?display:none!important;/);
  assert.match(polish, /#home \.hero #duo\.duo::before[\s\S]*?content:none!important;[\s\S]*?display:none!important;/);
  assert.match(polish, /#home \.hero #duo \.friend-aura[\s\S]*?content:none!important;[\s\S]*?display:none!important;/);
});

test('the original character artwork remains visible without cover cropping', () => {
  assert.match(html, /id="duo"[^>]*>[\s\S]*?class="duo-poster"/);
  assert.match(polish, /#home \.hero #duo\.duo img\.duo-poster\s*\{[^}]*object-fit:contain!important/s);
  assert.match(polish, /object-position:center!important/);
});
