const test = require('node:test');
// Keep provider selection deterministic even on configured development machines.
delete process.env.GEMINI_API_KEY;
const assert = require('node:assert/strict');
const { verifyIdentity } = require('./middleware/auth');
const Resume = require('./Models/resume');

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
        mockGemini(t, text);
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
    const chat = mockGemini(t, 'Include measurable results.');
    const res = response();
    await controller.chat({ user, body: { message: 'How?', history: ['Help', 'Add impact'] } }, res);
    assert.equal(res.body.reply, 'Include measurable results.');
    assert.equal(JSON.parse(chat.mock.calls[0].arguments[1].body).contents[1].role, 'model');
});

test('coach handles provider failure', async t => {
    mockGemini(t, '', 503);
    const res = response();
    await controller.chat({ user, body: { message: 'Help' } }, res);
    assert.equal(res.code, 503);
});

for (const action of ['addResume', 'chat']) {
    for (const [message, code] of [
        ['Monthly quota exceeded.', 'AI_MONTHLY_QUOTA'],
        ['Too many requests per minute.', 'AI_RATE_LIMIT']
    ]) {
        test(action + ' handles ' + code + ' without retrying or saving', async t => {
            const chat = mockGemini(t, message, 429);
            const save = t.mock.method(Resume.prototype, 'save', async () => {});
            const res = response();
            await controller[action]({ user, file: { originalname: 'cv.pdf' },
                body: { message: 'Help', job_desc: 'React developer' } }, res);
            assert.equal(res.code, 429);
            assert.equal(res.body.code, code);
            assert.doesNotMatch(JSON.stringify(res.body), /internal details/);
            assert.equal(chat.mock.callCount(), 1);
            assert.equal(save.mock.callCount(), 0);
        });
    }
}

function mockGemini(t, text, status = 200) {
    process.env.GEMINI_API_KEY = 'mock-gemini';
    t.after(() => {
        delete process.env.GEMINI_API_KEY;
    });
    return t.mock.method(globalThis, 'fetch', async () => ({
        ok: status === 200, status,
        json: async () => status !== 200 ? { error: { message: text } } : ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] })
    }));
}

test('Structured Gemini analysis saves once', async t => {
    const request = mockGemini(t, '{"overallScore":82,"atsScore":78}');
    const save = t.mock.method(Resume.prototype, 'save', async () => {});
    const res = response();
    await controller.addResume({ user, file: { originalname: 'cv.pdf' }, body: { job_desc: 'React developer' } }, res);
    assert.equal(request.mock.callCount(), 1);
    const [url, init] = request.mock.calls[0].arguments;
    assert.ok(url.endsWith(':generateContent'));
    assert.equal(init.headers['x-goog-api-key'], 'mock-gemini');
    assert.equal(JSON.parse(init.body).generationConfig.responseMimeType, 'application/json');
    assert.equal(res.body.data.score, 82);
    assert.equal(save.mock.callCount(), 1);
});

test('Gemini-only chat preserves turns', async t => {
    const request = mockGemini(t, 'Use action verbs.');
    const res = response();
    await controller.chat({ user, body: { message: 'Example?', history: ['Help', 'Use verbs'] } }, res);
    assert.equal(res.body.reply, 'Use action verbs.');
    const body = JSON.parse(request.mock.calls[0].arguments[1].body);
    assert.deepEqual(body.contents.map(item => item.role), ['user','model','user']);
});
