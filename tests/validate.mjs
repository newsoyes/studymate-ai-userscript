import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const scriptPath = path.join(root, 'studymate-ai.user.js');
const htmlPath = path.join(root, 'index.html');

const src = fs.readFileSync(scriptPath, 'utf8');
const html = fs.readFileSync(htmlPath, 'utf8');

// 1. Verify Tampermonkey metadata block
const requiredHeaders = [
  '// ==UserScript==',
  '// ==/UserScript==',
  '@name',
  '@namespace',
  '@version',
  '@description',
  '@author',
  '@match',
  '@grant        GM_xmlhttpRequest',
  '@grant        GM_getValue',
  '@grant        GM_setValue',
  '@connect      generativelanguage.googleapis.com',
  '@connect      api.groq.com',
  '@downloadURL',
  '@updateURL',
];
for (const h of requiredHeaders) {
  assert.ok(src.includes(h), `Missing required Tampermonkey header: ${h}`);
}

// 2. Verify JS compiles cleanly via vm.Script
new vm.Script(src, { filename: 'studymate-ai.user.js' });

// 3. Extract and unit-test pure helpers (extractJsonBlock, escapeHtml, renderSimpleMarkdown)
const helperMatch = src.match(/function extractJsonBlock[\s\S]*?return out\.join\(''\);\s*\}/);
assert.ok(helperMatch, 'Could not locate helper functions for unit testing');
const sandbox = {};
vm.runInNewContext(helperMatch[0], sandbox);

// Test JSON block extraction
assert.deepEqual(
  structuredClone(sandbox.extractJsonBlock('```json\n[{"front":"Q1","back":"A1"}]\n```')),
  [{ front: 'Q1', back: 'A1' }]
);
assert.deepEqual(
  structuredClone(sandbox.extractJsonBlock('นี่คือคำตอบ:\n[{"front":"Q2","back":"A2"}]\nขอบคุณ')),
  [{ front: 'Q2', back: 'A2' }]
);
assert.equal(sandbox.extractJsonBlock('not valid json'), null);

// Test XSS escaping in markdown renderer
const rendered = sandbox.renderSimpleMarkdown('## หัวข้อ\n- **สำคัญ** <script>alert(1)</script>');
assert.ok(rendered.includes('<h3>หัวข้อ</h3>'));
assert.ok(rendered.includes('<strong>สำคัญ</strong>'));
assert.ok(!rendered.includes('<script>'), 'Markdown renderer must escape raw HTML tags');

// 4. Verify index.html contains install link and sandbox articles
assert.ok(html.includes('studymate-ai.user.js'), 'index.html missing userscript install link');
assert.ok(html.includes('<article class="sandbox"'), 'index.html missing sandbox article');

console.log('✅ All StudyMate AI validation tests passed!');
