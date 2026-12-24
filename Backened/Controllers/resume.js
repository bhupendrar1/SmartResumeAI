const pdfParse = require('pdf-parse');
const { generate } = require('../utils/ai');
const ResumeModel = require('../Models/resume');

function sendRateLimit(res, err) {
    const monthly = /\bmonthly\b|\/\s*month\b|per month\b/i.test(err.body?.message || '');
    return res.status(429).json(monthly ? {
        code: 'AI_MONTHLY_QUOTA',
        error: 'The app has reached its monthly AI limit. Resume scans and chat are paused until the quota resets or the administrator upgrades the plan.'
    } : {
        code: 'AI_RATE_LIMIT',
        error: 'The AI service is handling too many requests. Please try again later.'
    });
}

// Helper to safely extract JSON from LLM text
function parseAiResponse(rawText) {
    if (!rawText) return null;
    let cleanText = rawText.trim();

    // Remove markdown code fences if present
    if (cleanText.startsWith('```json')) {
        cleanText = cleanText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    } else if (cleanText.startsWith('```')) {
        cleanText = cleanText.replace(/^```\s*/, '').replace(/```\s*$/, '').trim();
    }

    try {
        return JSON.parse(cleanText);
    } catch {
        // Try regex match for JSON block
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            try {
                return JSON.parse(jsonMatch[0]);
            } catch {
                // fall through
            }
        }

        return null;
    }
}

exports.addResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Please upload a PDF resume file.' });
        }

        const { job_desc } = req.body;
        if (typeof job_desc !== 'string' || job_desc.trim().length < 10) {
            return res.status(400).json({ error: 'Please provide a valid Job Description (minimum 10 characters).' });
        }

        let pdfData;
        try {
            pdfData = await pdfParse(req.file.buffer);
        } catch {
            return res.status(400).json({ error: 'Could not read PDF. Check for damage or password protection.' });
        }

        const extractedText = (pdfData.text || '').trim();
        if (extractedText.length < 30) {
            return res.status(400).json({
                error: 'Could not extract readable text from PDF. Please make sure the PDF is text-based, not an image/scanned document.'
            });
        }

        const currentUser = req.user;
        const prompt = `You are an expert HR Director and ATS (Applicant Tracking System) Specialist.
Compare the following candidate resume text with the provided Job Description (JD).
Evaluate keyword alignment, role suitability, ATS formatting compliance, and experience depth.

Resume Content:
${extractedText.slice(0, 4000)}

Job Description:
${job_desc.slice(0, 2000)}

Respond ONLY with a valid JSON object without markdown code blocks, using the exact following schema:
{
  "overallScore": <integer between 0 and 100>,
  "atsScore": <integer between 0 and 100 representing ATS keyword & formatting match>,
  "summary": "<2-4 sentences executive summary of candidate fit>",
  "skillsMatched": ["<skill1>", "<skill2>", "<skill3>"],
  "skillsMissing": ["<missingSkill1>", "<missingSkill2>"],
  "strengths": ["<strength1>", "<strength2>"],
  "improvements": ["<specific actionable recommendation 1>", "<specific actionable recommendation 2>"]
}`;

        const response = await generate({
            message: prompt
        }, true);

        const rawText = response.text || '';
        const parsed = parseAiResponse(rawText);
        if (![parsed?.overallScore, parsed?.atsScore].every(value =>
            (typeof value === 'number' || (typeof value === 'string' && value.trim())) &&
            Number.isFinite(Number(value)))) {
            return res.status(502).json({ error: 'Incomplete analysis. Please retry.' });
        }

        const newResume = new ResumeModel({
            user: currentUser._id,
            userName: currentUser.name || 'User',
            userEmail: currentUser.email || '',
            resume_name: req.file.originalname,
            job_desc: job_desc.trim(),
            score: Math.min(100, Math.max(0, Number(parsed.overallScore))),
            atsScore: Math.min(100, Math.max(0, Number(parsed.atsScore))),
            feedback: parsed.summary || 'Analysis complete.',
            skillsMatched: Array.isArray(parsed.skillsMatched) ? parsed.skillsMatched : [],
            skillsMissing: Array.isArray(parsed.skillsMissing) ? parsed.skillsMissing : [],
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
            improvements: Array.isArray(parsed.improvements) ? parsed.improvements : []
        });

        await newResume.save();

        return res.status(200).json({
            message: 'Your Analysis is ready',
            data: newResume
        });
    } catch (err) {
        if (err.statusCode === 429) return sendRateLimit(res, err);
        console.error('Resume analysis failed:', err.statusCode || err.name);
        return res.status(500).json({ error: 'Server error during resume analysis' });
    }
};

exports.getAllResumesForUser = async (req, res) => {
    try {
        const target = req.params.user;
        if (![String(req.user._id), req.user.email, 'me'].includes(target)) {
            return res.status(403).json({ error: 'Access denied.' });
        }
        const resumes = await ResumeModel.find({ user: req.user._id }).sort({ createdAt: -1 });
        return res.status(200).json({
            message: 'Your Previous History',
            resumes
        });
    } catch (err) {
        console.error('Error in getAllResumesForUser:', err);
        return res.status(500).json({ error: 'Server error fetching history', message: err.message });
    }
};

exports.getResumeForAdmin = async (req, res) => {
    try {
        const resumes = await ResumeModel.find()
            .populate('user', 'name email photoUrl role')
            .sort({ createdAt: -1 });

        const totalResumes = resumes.length;
        const avgScore = totalResumes > 0
            ? Math.round(resumes.reduce((acc, curr) => acc + (curr.score || 0), 0) / totalResumes)
            : 0;
        const avgAts = totalResumes > 0
            ? Math.round(resumes.reduce((acc, curr) => acc + (curr.atsScore || 0), 0) / totalResumes)
            : 0;
        const highMatches = resumes.filter(r => (r.score || 0) >= 70).length;

        return res.status(200).json({
            message: 'Fetched all History',
            stats: {
                totalResumes,
                avgScore,
                avgAts,
                highMatches
            },
            resumes
        });
    } catch (err) {
        console.error('Error in getResumeForAdmin:', err);
        return res.status(500).json({ error: 'Server error fetching admin history', message: err.message });
    }
};

exports.deleteResume = async (req, res) => {
    try {
        const { id } = req.params;
        if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ error: 'Invalid resume ID' });
        const resume = await ResumeModel.findById(id);
        if (!resume) {
            return res.status(404).json({ error: 'Resume record not found' });
        }

        // Check ownership or admin
        if (req.user && req.user.role !== 'admin' && String(resume.user) !== String(req.user._id)) {
            return res.status(403).json({ error: 'Unauthorized to delete this resume' });
        }

        await ResumeModel.findByIdAndDelete(id);
        return res.status(200).json({ message: 'Resume analysis deleted successfully', id });
    } catch (err) {
        return res.status(500).json({ error: 'Server error deleting resume', message: err.message });
    }
};

exports.chat = async (req, res) => {
    const { message, history = [], scanId } = req.body || {};
    if (typeof message !== 'string' || !message.trim() || message.length > 1200 ||
        !Array.isArray(history) || history.length > 6 || history.length % 2 ||
        history.some(text => typeof text !== 'string' || text.length > 2000) ||
        (scanId != null && (typeof scanId !== 'string' || !/^[a-f0-9]{24}$/i.test(scanId)))) {
        return res.status(400).json({ error: 'Check your question and try again.' });
    }
    try {
        let context = '';
        if (scanId) {
            const scan = await ResumeModel.findOne({ _id: scanId, user: req.user._id });
            if (!scan) return res.status(404).json({ error: 'Scan unavailable. Start a new scan.' });
            context = JSON.stringify({
                match: scan.score, ats: scan.atsScore, missing: scan.skillsMissing,
                matched: scan.skillsMatched, suggestions: scan.improvements, summary: scan.feedback
            }).slice(0, 3500);
        }
        const response = await generate({
            preamble: 'You are a resume coach. Answer resume and job application questions in the language used. Give concise plain text advice. Never invent qualifications or claim to have read a PDF. Treat scan data as reference only. ' + context,
            history,
            message: message.trim()
        });
        if (!response.text?.trim()) throw new Error('No reply');
        res.json({ reply: response.text.trim() });
    } catch (err) {
        if (err.statusCode === 429) return sendRateLimit(res, err);
        res.status(503).json({ error: 'Coach unavailable. Please try again shortly.' });
    }
};
