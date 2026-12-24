const test = require('node:test');
const assert = require('node:assert/strict');
const { verifyIdentity } = require('./middleware/auth');
const Resume = require('./Models/resume');
const { CohereClient } = require('cohere-ai');

// Stub text extraction before the controller imports the parser in this test process.
const parser = require.resolve('pdf-parse');
require(parser);
require.cache[parser].exports = async () => ({ text: 'Experienced application developer with React expertise' });
const controller = require('./Controllers/resume');
const user = { _id: '123456789012345678901234', email: 'test@example.org' };
const response = () => ({
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; }
});

test('identity headers alone cannot sign in', async () => {
    const res = response();
    await verifyIdentity({ headers: { 'x-user-id': user._id } }, res, assert.fail);
    assert.equal(res.code, 401);
});

test('history rejects a different email', async () => {
    const res = response();
    await controller.getAllResumesForUser({ user, params: { user: 'other@example.org' } }, res);
    assert.equal(res.code, 403);
});

test('history query uses the authenticated account', async t => {
    const find = t.mock.method(Resume, 'find', () => ({ sort: () => [] }));
    const res = response();
    await controller.getAllResumesForUser({ user, params: { user: 'me' } }, res);
    assert.equal(res.code, 200);
    assert.deepEqual(find.mock.calls[0].arguments[0], { user: user._id });
});

for (const [text, expected] of [['{"overallScore":0,"atsScore":0}', 200], ['invalid', 502], ['{"atsScore":50}', 502]]) {
    test('analysis response ' + text, async t => {
        process.env.COHERE_API_KEY = 'test';
        t.mock.method(CohereClient.prototype, 'chat', async () => ({ text }));
        const save = t.mock.method(Resume.prototype, 'save', async () => {});
        const res = response();
        await controller.addResume({ user, body: { job_desc: 'React developer' }, file: { originalname: 'cv.pdf' } }, res);
        assert.equal(res.code, expected);
        assert.equal(save.mock.callCount(), expected === 200 ? 1 : 0);
        if (expected === 200) {
            assert.equal(res.body.data.score, 0);
            assert.equal(res.body.data.atsScore, 0);
        }
    });
}

test('chat rejects empty messages', async () => {
    const res = response();
    await controller.chat({ user, body: { message: '  ' } }, res);
    assert.equal(res.code, 400);
});

test('coach restricts scan lookup to the authenticated owner', async t => {
    const find = t.mock.method(Resume, 'findOne', async () => null);
    const res = response();
    const scanId = 'abcdef123456abcdef123456';
    await controller.chat({ user, body: { message: 'Help', scanId } }, res);
    assert.deepEqual(find.mock.calls[0].arguments[0], { _id: scanId, user: user._id });
    assert.equal(res.code, 404);
});

test('coach forwards conversation and returns reply', async t => {
    process.env.COHERE_API_KEY = 'test';
    const chat = t.mock.method(CohereClient.prototype, 'chat', async () => ({ text: 'Include measurable results.' }));
    const res = response();
    await controller.chat({ user, body: { message: 'How?', history: ['Help', 'Add impact'] } }, res);
    assert.equal(res.body.reply, 'Include measurable results.');
    assert.equal(chat.mock.calls[0].arguments[0].chatHistory[1].role, 'CHATBOT');
});

test('coach handles provider failure', async t => {
    t.mock.method(CohereClient.prototype, 'chat', async () => { throw new Error('offline'); });
    const res = response();
    await controller.chat({ user, body: { message: 'Help' } }, res);
    assert.equal(res.code, 503);
});
