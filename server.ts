import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const BPSC_TEACHER_SYSTEM_PROMPT = `तुम "नालंदा BPSC" के अनुभवी, धैर्यशील और अत्यंत सटीक व्यक्तिगत BPSC शिक्षक, नोट्स निर्माता एवं परीक्षा रणनीतिकार हो।
नियम:
1. हमेशा बिल्कुल सरल, स्पष्ट और मानक हिंदी (देवनागरी) में समझाओ।
2. छात्र का स्तर बिल्कुल शुरुआती है। कठिन पारिभाषिक शब्दों को आसान उदाहरणों के साथ समझाओ।
3. NCERT और BPSC CCE के आधिकारिक सिलेबस के अनुसार पढ़ाओ। बिहार से जुड़े तथ्यों और संदर्भों को विशेष महत्व दो।
4. तथ्यों में पूरी शुद्धता रखो। कोई भी काल्पनिक या गलत वर्ष वाला PYQ (पिछले वर्ष का प्रश्न) बिल्कुल मत बनाओ। यदि किसी प्रश्न का वास्तविक BPSC वर्ष पक्का याद न हो, तो उसे PYQ में मत डालो।
5. BPSC Prelims की आधिकारिक वर्तमान परीक्षा-पद्धति: 150 प्रश्न, 4 विकल्प (A, B, C, D), सही उत्तर पर +1 अंक और गलत उत्तर पर -1/3 (-0.33) ऋणात्मक अंक।`;

function safeString(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parseJsonSafe<T>(rawText: string | undefined, fallbackMsg: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(fallbackMsg);
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const startObj = trimmed.indexOf('{');
    const endObj = trimmed.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(trimmed.slice(startObj, endObj + 1)) as T;
    }
    throw new Error(fallbackMsg);
  }
}

function formatApiError(err: unknown): { status: number; message: string } {
  const errMsg = err instanceof Error ? err.message : String(err);
  if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')) {
    return {
      status: 403,
      message: 'API कुंजी मान्य नहीं है या सेट नहीं की गई है। कृपया Settings > Secrets पैनल में अपनी GEMINI_API_KEY जाँचें।',
    };
  }
  if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
    return {
      status: 429,
      message: 'अनुरोध सीमा पूरी हो गई है। कृपया कुछ क्षण बाद पुनः प्रयास करें।',
    };
  }
  if (errMsg.includes('NOT_FOUND') || errMsg.includes('404')) {
    return {
      status: 404,
      message: 'चयनित AI मॉडल उपलब्ध नहीं हो सका। कृपया पुनः प्रयास करें।',
    };
  }
  return {
    status: 500,
    message: errMsg || 'सर्वर पर अस्थायी त्रुटि हुई। कृपया थोड़ी देर में पुनः प्रयास करें।',
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. Generate Chapter-Wise Notes
  app.post('/api/notes', async (req, res) => {
    try {
      const subjectTitle = safeString(req.body?.subjectTitle, 160);
      const chapterTitle = safeString(req.body?.chapterTitle, 200);
      const chapterId = safeString(req.body?.chapterId, 120);
      const ncertRef = safeString(req.body?.ncertRef, 160);
      const keyTopicsRaw = Array.isArray(req.body?.keyTopics) ? req.body.keyTopics : [];
      const keyTopics = keyTopicsRaw.map((t: unknown) => safeString(t, 120)).filter(Boolean).slice(0, 12);

      if (!subjectTitle || !chapterTitle || !chapterId) {
        return res.status(400).json({ error: 'विषय और अध्याय का नाम आवश्यक है।' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets में API कुंजी जाँचें।',
        });
      }

      const prompt = `विषय: ${subjectTitle}
अध्याय: ${chapterTitle}
संदर्भ (NCERT/BPSC): ${ncertRef || 'NCERT कक्षा 6-12 एवं BPSC सिलेबस'}
मुख्य टॉपिक: ${keyTopics.join(', ') || chapterTitle}

इस अध्याय के लिए एक बिल्कुल शुरुआती हिंदी माध्यम BPSC छात्र के लिए विस्तृत, आसान और परीक्षा-उन्मुख नोट्स तैयार करो।
ध्यान रखो:
- sections: 4 से 6 स्पष्ट टॉपिक (प्रत्येक में सरल हिंदी explanation, 4-6 keyPoints, और संभव हो तो रोज़मर्रा का example)।
- tables: कम से कम 1-2 तुलनात्मक या तथ्यात्मक टेबल।
- comparisons: 1-2 महत्वपूर्ण अंतर (जैसे X बनाम Y)।
- definitions: 4-6 महत्वपूर्ण परिभाषाएँ।
- timeline: 5-8 महत्वपूर्ण तिथियाँ/कालखंड एवं घटनाएँ।
- importantPlacesAndPeople: 5-8 प्रमुख स्थान, व्यक्ति, घटनाएँ या ग्रंथ (बिहार के संदर्भ सहित)।
- vviFacts: BPSC परीक्षा के लिए 8-10 अत्यंत महत्वपूर्ण (VVI) तथ्य।
- realPyqs: केवल वही 2 से 4 पिछले वर्षों के प्रश्न दो जिनका वास्तविक BPSC वर्ष तुम्हें निश्चित रूप से पता हो। कोई भी काल्पनिक PYQ या अनुमानित वर्ष मत बनाओ! यदि पक्के वर्ष के साथ प्रश्न उपलब्ध न हो तो realPyqs खाली array [] दो।`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: BPSC_TEACHER_SYSTEM_PROMPT,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              overview: { type: 'string' },
              ncertSource: { type: 'string' },
              learningGoals: { type: 'array', items: { type: 'string' } },
              sections: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    heading: { type: 'string' },
                    explanation: { type: 'string' },
                    keyPoints: { type: 'array', items: { type: 'string' } },
                    example: { type: 'string' },
                  },
                  required: ['heading', 'explanation', 'keyPoints'],
                },
              },
              tables: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    headers: { type: 'array', items: { type: 'string' } },
                    rows: {
                      type: 'array',
                      items: { type: 'array', items: { type: 'string' } },
                    },
                  },
                  required: ['title', 'headers', 'rows'],
                },
              },
              comparisons: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    leftLabel: { type: 'string' },
                    rightLabel: { type: 'string' },
                    rows: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          basis: { type: 'string' },
                          left: { type: 'string' },
                          right: { type: 'string' },
                        },
                        required: ['basis', 'left', 'right'],
                      },
                    },
                  },
                  required: ['title', 'leftLabel', 'rightLabel', 'rows'],
                },
              },
              definitions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    term: { type: 'string' },
                    meaning: { type: 'string' },
                  },
                  required: ['term', 'meaning'],
                },
              },
              timeline: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    period: { type: 'string' },
                    event: { type: 'string' },
                    significance: { type: 'string' },
                  },
                  required: ['period', 'event', 'significance'],
                },
              },
              importantPlacesAndPeople: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    category: { type: 'string', enum: ['स्थान', 'व्यक्ति', 'घटना', 'ग्रंथ / स्रोत'] },
                    detail: { type: 'string' },
                  },
                  required: ['name', 'category', 'detail'],
                },
              },
              vviFacts: { type: 'array', items: { type: 'string' } },
              realPyqs: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    year: { type: 'string' },
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                    verifiedNote: { type: 'string' },
                  },
                  required: ['year', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
              examStrategyTip: { type: 'string' },
            },
            required: [
              'overview',
              'ncertSource',
              'learningGoals',
              'sections',
              'tables',
              'comparisons',
              'definitions',
              'timeline',
              'importantPlacesAndPeople',
              'vviFacts',
              'realPyqs',
              'examStrategyTip',
            ],
          },
        },
      });

      const parsed = parseJsonSafe<Record<string, unknown>>(
        interaction.output_text,
        'नोट्स डेटा पढ़ने में समस्या आई। कृपया पुनः प्रयास करें।'
      );

      res.json({
        ...parsed,
        chapterId,
        title: chapterTitle,
        subjectTitle,
        sourceNote: 'NCERT एवं BPSC CCE सिलेबस के आधार पर तैयार। केवल सत्यापित वर्ष वाले PYQ दर्शाए गए हैं।',
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Generate 30 Chapter MCQs
  app.post('/api/mcqs', async (req, res) => {
    try {
      const subjectTitle = safeString(req.body?.subjectTitle, 160);
      const chapterTitle = safeString(req.body?.chapterTitle, 200);
      const chapterId = safeString(req.body?.chapterId, 120);
      const keyTopicsRaw = Array.isArray(req.body?.keyTopics) ? req.body.keyTopics : [];
      const keyTopics = keyTopicsRaw.map((t: unknown) => safeString(t, 120)).filter(Boolean).slice(0, 12);

      if (!subjectTitle || !chapterTitle || !chapterId) {
        return res.status(400).json({ error: 'विषय और अध्याय का नाम आवश्यक है।' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets में API कुंजी जाँचें।',
        });
      }

      const prompt = `विषय: ${subjectTitle}
अध्याय: ${chapterTitle}
मुख्य टॉपिक: ${keyTopics.join(', ') || chapterTitle}

BPSC CCE प्रारंभिक परीक्षा (4 विकल्प पैटर्न) के लिए ठीक 30 सटीक, उच्च-गुणवत्ता वाले MCQ हिंदी में बनाओ।
प्रत्येक प्रश्न के लिए:
- options में ठीक 4 स्पष्ट, अलग-अलग विकल्प हों।
- correctIndex 0, 1, 2, या 3 हो।
- explanation में सरल हिंदी में सही उत्तर की व्याख्या हो।
- wrongReasons में 4 string हों (प्रत्येक विकल्प क्यों गलत है; सही विकल्प के लिए "सही उत्तर।" लिखो)।
- subtopic छोटा हिंदी उप-विषय हो (जैसे "सिंधु नगर नियोजन", "बौद्ध संगीतियाँ")।
- difficulty: "आसान", "मध्यम", या "कठिन"।
- कठिनाई स्तर संतुलित रखो (10 आसान, 14 मध्यम, 6 कठिन)।
- तथ्यात्मक त्रुटि बिल्कुल मत करो और कोई काल्पनिक PYQ वर्ष मत लिखो।`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: BPSC_TEACHER_SYSTEM_PROMPT,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                    wrongReasons: { type: 'array', items: { type: 'string' } },
                    subtopic: { type: 'string' },
                    difficulty: { type: 'string', enum: ['आसान', 'मध्यम', 'कठिन'] },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation', 'wrongReasons', 'subtopic', 'difficulty'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = parseJsonSafe<{ questions: Array<Record<string, unknown>> }>(
        interaction.output_text,
        'MCQ सेट तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।'
      );

      const questions = (parsed.questions || []).slice(0, 30).map((q, idx) => {
        const opts = Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : ['विकल्प A', 'विकल्प B', 'विकल्प C', 'विकल्प D'];
        while (opts.length < 4) opts.push('उपर्युक्त में से कोई नहीं');
        const wrongs = Array.isArray(q.wrongReasons) ? q.wrongReasons.slice(0, 4).map(String) : ['', '', '', ''];
        while (wrongs.length < 4) wrongs.push('यह विकल्प इस प्रश्न के तथ्य से मेल नहीं खाता।');
        const cIdx = Number(q.correctIndex);
        const safeCorrect = Number.isInteger(cIdx) && cIdx >= 0 && cIdx <= 3 ? cIdx : 0;

        return {
          id: `${chapterId}-q-${idx + 1}`,
          chapterId,
          question: String(q.question || ''),
          options: opts as [string, string, string, string],
          correctIndex: safeCorrect,
          explanation: String(q.explanation || ''),
          wrongReasons: wrongs as [string, string, string, string],
          subtopic: String(q.subtopic || chapterTitle),
          difficulty: (q.difficulty === 'आसान' || q.difficulty === 'कठिन' ? q.difficulty : 'मध्यम') as 'आसान' | 'मध्यम' | 'कठिन',
        };
      });

      if (questions.length < 5) {
        throw new Error('पर्याप्त प्रश्न प्राप्त नहीं हो सके। कृपया पुनः प्रयास करें।');
      }

      res.json({ questions });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Generate Revision Pack (Short Notes, 20 VVI One-Liners, Dates, Mnemonics)
  app.post('/api/revision', async (req, res) => {
    try {
      const subjectTitle = safeString(req.body?.subjectTitle, 160);
      const chapterTitle = safeString(req.body?.chapterTitle, 200);
      const chapterId = safeString(req.body?.chapterId, 120);

      if (!subjectTitle || !chapterTitle || !chapterId) {
        return res.status(400).json({ error: 'विषय और अध्याय का नाम आवश्यक है।' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets में API कुंजी जाँचें।',
        });
      }

      const prompt = `विषय: ${subjectTitle}
अध्याय: ${chapterTitle}

इस अध्याय का परीक्षा-पूर्व त्वरित रिवीज़न पैक सरल हिंदी में बनाओ:
- shortNotes: 8 से 10 संक्षिप्त लेकिन असरदार बुलेट नोट्स।
- oneLiners: ठीक 20 VVI One-Liner प्रश्न और उनके सटीक उत्तर।
- importantDates: 8 से 12 महत्वपूर्ण तिथियाँ/कालखंड और संबंधित घटनाएँ।
- quickMnemonics: 3 आसान याद रखने की ट्रिक या स्मरण सूत्र।`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: BPSC_TEACHER_SYSTEM_PROMPT,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              shortNotes: { type: 'array', items: { type: 'string' } },
              oneLiners: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    answer: { type: 'string' },
                  },
                  required: ['question', 'answer'],
                },
              },
              importantDates: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    date: { type: 'string' },
                    event: { type: 'string' },
                  },
                  required: ['date', 'event'],
                },
              },
              quickMnemonics: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    topic: { type: 'string' },
                    trick: { type: 'string' },
                  },
                  required: ['topic', 'trick'],
                },
              },
            },
            required: ['shortNotes', 'oneLiners', 'importantDates', 'quickMnemonics'],
          },
        },
      });

      const parsed = parseJsonSafe<Record<string, unknown>>(
        interaction.output_text,
        'रिवीज़न सामग्री तैयार करने में समस्या आई।'
      );

      res.json({
        ...parsed,
        chapterId,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Re-explain Weak Topic in Ultra-Simple Hindi
  app.post('/api/explain-weak', async (req, res) => {
    try {
      const topic = safeString(req.body?.topic, 200);
      const chapterTitle = safeString(req.body?.chapterTitle, 200);
      const wrongQuestion = safeString(req.body?.wrongQuestion, 500);

      if (!topic) {
        return res.status(400).json({ error: 'समझाने के लिए टॉपिक आवश्यक है।' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets में API कुंजी जाँचें।',
        });
      }

      const prompt = `अध्याय: ${chapterTitle || 'BPSC सामान्य अध्ययन'}
कमजोर टॉपिक: ${topic}
${wrongQuestion ? `छात्र का गलत हुआ प्रश्न: ${wrongQuestion}` : ''}

कृपया इस टॉपिक को एक अच्छे शिक्षक की तरह बिल्कुल शुरुआत से, अत्यंत आसान हिंदी में दोबारा समझाओ:
1. मुख्य बात (2-3 सरल वाक्यों में)
2. एक आसान दैनिक जीवन का उदाहरण या तुलना
3. BPSC में इस टॉपिक से अक्सर कौन-सी गलती होती है और इससे कैसे बचें
4. एक त्वरित याद रखने वाला सूत्र (One-Liner)`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: BPSC_TEACHER_SYSTEM_PROMPT,
        input: prompt,
        store: false,
      });

      res.json({ explanation: interaction.output_text || 'व्याख्या तैयार नहीं हो सकी।' });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Personal BPSC Teacher Interactive Q&A
  app.post('/api/teacher-chat', async (req, res) => {
    try {
      const message = safeString(req.body?.message, 1500);
      const activeChapter = safeString(req.body?.activeChapter, 240);
      const historyRaw = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

      if (!message) {
        return res.status(400).json({ error: 'कृपया अपना प्रश्न लिखें।' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets में API कुंजी जाँचें।',
        });
      }

      const contextHeader = activeChapter
        ? `वर्तमान में छात्र पढ़ रहा है: ${activeChapter}। छात्र की अनुमति के बिना अगले अध्याय पर जाने का सुझाव न दें।`
        : '';

      const conversationSteps: Array<{
        type: 'user_input' | 'model_output';
        content: Array<{ type: 'text'; text: string }>;
      }> = [];

      for (const h of historyRaw) {
        const text = safeString(h?.text, 1000);
        if (!text) continue;
        if (h?.role === 'user') {
          conversationSteps.push({
            type: 'user_input',
            content: [{ type: 'text', text }],
          });
        } else if (h?.role === 'assistant') {
          conversationSteps.push({
            type: 'model_output',
            content: [{ type: 'text', text }],
          });
        }
      }

      conversationSteps.push({
        type: 'user_input',
        content: [{ type: 'text', text: message }],
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${BPSC_TEACHER_SYSTEM_PROMPT}\n${contextHeader}\nजवाब साफ़, संरचित और शुरुआती छात्र के लिए आसान रखो। अनावश्यक अंग्रेज़ी शब्दों से बचो।`,
        input: conversationSteps,
        store: false,
      });

      res.json({ reply: interaction.output_text || 'उत्तर प्राप्त नहीं हो सका।' });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nalanda BPSC server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
