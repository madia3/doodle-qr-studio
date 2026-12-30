const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3456;
const INDEX_PATH = path.join(__dirname, 'index.html');

function smartFallbackDesign(url, prompt) {
  const combined = `${url} ${prompt}`.toLowerCase();

  if (combined.includes('trove') || combined.includes('보물') || combined.includes('vox')) {
    return {
      themeName: '보물창고 (로컬 테마)',
      lines: ['안녕! ♥', '여긴 trovevox!', '숨겨진 보물~', '놀러와!'],
      style: 'marker',
      customIcons: [
        {
          name: '보물상자',
          footprint: '2x2',
          strokes: [
            [[0.12, 0.36], [0.88, 0.36], [0.88, 0.88], [0.12, 0.88], [0.12, 0.36]],
            [[0.12, 0.36], [0.24, 0.14], [0.76, 0.14], [0.88, 0.36]],
            [[0.44, 0.36], [0.56, 0.36], [0.56, 0.56], [0.44, 0.56], [0.44, 0.36]]
          ]
        },
        {
          name: '보석',
          footprint: '2x2',
          strokes: [
            [[0.26, 0.18], [0.74, 0.18], [0.92, 0.42], [0.50, 0.90], [0.08, 0.42], [0.26, 0.18]],
            [[0.08, 0.42], [0.92, 0.42]],
            [[0.36, 0.18], [0.50, 0.90], [0.64, 0.18]]
          ]
        }
      ]
    };
  }

  if (combined.includes('cafe') || combined.includes('coffee') || combined.includes('카페') || combined.includes('커피')) {
    return {
      themeName: '감성 카페 (로컬 테마)',
      lines: ['MENU ♥', '향긋한 coffee', '잠깐 쉬어가요~', '주문하기!'],
      style: 'sketch',
      customIcons: [
        {
          name: '커피잔',
          footprint: '2x2',
          strokes: [
            [[0.18, 0.34], [0.72, 0.34], [0.66, 0.86], [0.24, 0.86], [0.18, 0.34]],
            [[0.72, 0.44], [0.90, 0.48], [0.88, 0.70], [0.68, 0.72]],
            [[0.34, 0.12], [0.38, 0.24]],
            [[0.54, 0.10], [0.56, 0.24]]
          ]
        }
      ]
    };
  }

  return {
    themeName: '귀여운 초대장 (로컬 테마)',
    lines: ['Hi! ♥', '여기 눌러봐!', '재밌는 이야기~', '놀러와!'],
    style: 'marker',
    customIcons: [
      {
        name: '반짝별',
        footprint: '2x2',
        strokes: [
          [[0.50, 0.08], [0.62, 0.38], [0.92, 0.50], [0.62, 0.62], [0.50, 0.92], [0.38, 0.62], [0.08, 0.50], [0.38, 0.38], [0.50, 0.08]]
        ]
      }
    ]
  };
}

async function callGeminiDesign(url, prompt, overrideKey = '') {
  const apiKey = (overrideKey && overrideKey.trim()) || process.env.GEMINI_RAW_KEY || process.env.VERTEX_GEMINI_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      source: 'fallback',
      aiError: 'GEMINI_API_KEY가 아직 설정되지 않았습니다.',
      ...smartFallbackDesign(url, prompt)
    };
  }

  const systemPrompt = `You are a cute Korean+English hand-drawn doodle QR designer.
Given a URL and optional user mood/prompt, design:
1. "themeName": short Korean theme name (2-8 chars)
2. "lines": array of EXACTLY 4 short cute lines mixing Korean and English naturally for a 29x29 QR code:
   - line 0 (top between finders, max 6 chars): e.g. "안녕! ♥" or "Hi! :)"
   - line 1 (upper middle, max 12 chars): includes site name or hook, e.g. "여긴 trovevox!"
   - line 2 (lower middle, max 11 chars): playful subtext, e.g. "숨겨진 보물~"
   - line 3 (bottom, max 6 chars): short CTA, e.g. "놀러와!"
   Use only Hangul, Latin letters, digits, spaces, and ! ? . ~ ♥ : ) ( * ^
3. "style": one of "marker", "sketch", "pop", "minimal"
4. "customIcons": array of 2 cute hand-drawn mini vector icons matching the theme.
   Each icon has:
   - "name": short Korean label (e.g. "보물상자", "열쇠", "커피잔")
   - "footprint": "2x2"
   - "strokes": array of 2 to 4 polylines, each polyline is an array of [x, y] pairs in [0.08..0.92] normalized coordinates. Make sure strokes pass near the 4 corners [0.25,0.25], [0.75,0.25], [0.25,0.75], [0.75,0.75] so they integrate cleanly into a 2x2 QR block!
Return ONLY valid JSON matching this schema.`;

  const payload = JSON.stringify({
    contents: [
      {
        parts: [
          {
            text: `${systemPrompt}\n\nURL: ${url}\nUser mood/request: ${prompt || '귀엽고 친근한 한영 혼합 낙서 느낌'}`
          }
        ]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json'
    }
  });

  const endpoints = [
    {
      name: 'AI Studio (gemini-3.5-flash-lite)',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
    },
    {
      name: 'AI Studio (gemini-3.8-flash)',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'
    },
    {
      name: 'Vertex AI Express (gemini-3.5-flash-lite)',
      url: 'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-3.5-flash-lite:generateContent'
    },
    {
      name: 'Vertex AI Express (gemini-3.8-flash)',
      url: 'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-3.8-flash:generateContent'
    }
  ];

  const errors = [];
  for (const ep of endpoints) {
    try {
      const resp = await fetch(ep.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: payload
      });

      const data = await resp.json();
      if (!resp.ok || data.error) {
        errors.push(`${ep.name}: ${data?.error?.message || `HTTP ${resp.status}`}`);
        continue;
      }

      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed.lines) || parsed.lines.length < 2) {
        throw new Error('Invalid JSON structure from Gemini');
      }

      return {
        source: 'gemini',
        provider: ep.name,
        themeName: String(parsed.themeName || 'AI 맞춤 테마'),
        lines: parsed.lines.slice(0, 4).map(String),
        style: ['marker', 'sketch', 'pop', 'minimal'].includes(parsed.style) ? parsed.style : 'marker',
        customIcons: Array.isArray(parsed.customIcons) ? parsed.customIcons.slice(0, 3) : []
      };
    } catch (err) {
      errors.push(`${ep.name}: ${err.message}`);
    }
  }

  return {
    source: 'fallback',
    aiError: `Gemini 호출 실패 — ${errors.join(' / ')}`,
    ...smartFallbackDesign(url, prompt)
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    const html = fs.readFileSync(INDEX_PATH, 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) }));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/ai-design') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { url = 'https://trovevox.com', prompt = '' } = JSON.parse(body || '{}');
        const userKey = req.headers['x-user-gemini-key'] || '';
        const result = await callGeminiDesign(url, prompt, userKey);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(result));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Doodle QR AI Studio running at http://localhost:${PORT}`);
});
