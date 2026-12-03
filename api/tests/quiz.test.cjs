const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Load the actual TypeScript service without requiring a separate test runner.
require.extensions['.ts'] = (module, filename) => {
    const source = fs.readFileSync(filename, 'utf8');
    module._compile(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021 } }).outputText, filename);
};
const { generateQuiz } = require('../src/services/Quiz/quiz.service.ts');
const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

const valid = { title: 'Quiz', topic: 'Biology', questions: [
    { id: 1, question: 'What is a cell?', options: ['A', 'B', 'C', 'D'], correctAnswer: 'A' }
] };
const response = (content) => ({ ok: true, json: async () => ({ choices: [{ message: { content } }] }) });

test('accepts valid JSON wrapped in markdown', async () => {
    global.fetch = async () => response('```json\n' + JSON.stringify(valid) + '\n```');
    assert.deepEqual(await generateQuiz('key', 'notes', 1), valid);
});

test('retries malformed JSON and returns a valid result', async () => {
    let calls = 0;
    global.fetch = async () => response(++calls === 1 ? '{broken' : JSON.stringify(valid));
    assert.deepEqual(await generateQuiz('key', 'notes', 1), valid);
    assert.equal(calls, 2);
});

test('rejects invalid answers after three attempts', async () => {
    let calls = 0;
    const invalid = { ...valid, questions: [{ ...valid.questions[0], correctAnswer: 'wrong' }] };
    global.fetch = async () => { calls++; return response(JSON.stringify(invalid)); };
    await assert.rejects(generateQuiz('key', 'notes', 1), /after 3 attempts/);
    assert.equal(calls, 3);
});

test('rejects an incorrect question count', async () => {
    global.fetch = async () => response(JSON.stringify(valid));
    await assert.rejects(generateQuiz('key', 'notes', 2), /Expected 2 questions/);
});

test('does not retry authentication failures', async () => {
    let calls = 0;
    global.fetch = async () => { calls++; return { ok: false, status: 401 }; };
    await assert.rejects(generateQuiz('key', 'notes', 1), /status 401/);
    assert.equal(calls, 1);
});
