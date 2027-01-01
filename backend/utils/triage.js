// Experimental priorities assigned to examples. These scores have no probability calibration.
// The network intrusion classifier and research risk-fusion weights are unrelated.
const model = require('./triageModel');
const { prepare } = require('./triageText');
const examples = [
  [98, 'threats of immediate physical harm', 'Someone threatened to hurt me today. They know my home address and are following me.'],
  [96, 'extortion', 'Pay now or I will publish your intimate photos. A blackmailer demanded money and threatened to expose me.'],
  [95, 'ransomware', 'All files on the computer are encrypted and inaccessible. A ransom must be paid to unlock them.'],
  [93, 'ongoing financial theft', 'Multiple unauthorized debits, money is still being stolen from my bank account.'],
  [89, 'unauthorised transfer', 'UPI transaction successful. Payment sent and bank account debited without my permission.'],
  [86, 'account takeover', 'Someone hacked my account and changed my password and recovery phone number. I cannot sign in.'],
  [85, 'private data exposure', 'My private information, identity documents and personal photos were leaked and shared without permission.'],
  [80, 'credential disclosure', 'I shared my password and OTP with a scammer through a fake banking website.'],
  [76, 'active malware', 'I installed a suspicious app. My device is infected with malware and sending messages by itself.'],
  [74, 'identity misuse', 'Someone is impersonating me using my name and profile pictures in a fake account.'],
  [71, 'persistent harassment', 'I keep getting repeated abusive messages from strangers on social media even after blocking them.'],
  [65, 'suspicious login', 'Security alert. A new device signed into your account from an unknown location.'],
  [55, 'phishing request', 'An email or SMS asks me to verify my account, enter a password or send a verification code using a suspicious link.'],
  [45, 'payment request', 'An unknown caller or seller requested a payment, but I have not paid anything.'],
  [27, 'blocked phishing attempt', 'A suspicious link was blocked. I did not click, share any details or lose any money.'],
  [15, 'unsolicited advertising', 'An unwanted marketing message advertising a sale arrived in my spam folder.']
];

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const normalize = v => {
  const norm = Math.sqrt(dot(v, v));
  if (!Number.isFinite(norm) || norm === 0) throw new Error('Invalid embedding');
  return v.map(x => x / norm);
};

async function loadEncoder() {
  const { Tokenizer } = require('@huggingface/tokenizers');
  const ort = require('onnxruntime-web/wasm');
  ort.env.wasm.numThreads = 1;
  const tokenizer = new Tokenizer(JSON.parse(await model.read('tokenizer.json')),
    JSON.parse(await model.read('tokenizer_config.json')));
  const session = await ort.InferenceSession.create(await model.read('onnx/model_quantized.onnx'),
    { executionProviders: ['wasm'] });

  // Mean pool the non-padding tokens, then normalise for cosine similarity.
  async function embed(rows) {
    const width = Math.max(...rows.map(r => r.length));
    const shape = [rows.length, width];
    const ids = new BigInt64Array(rows.length * width);
    const mask = new BigInt64Array(ids.length);
    rows.forEach((tokens, row) => {
      ids.set(tokens.map(BigInt), row * width);
      mask.fill(1n, row * width, row * width + tokens.length);
    });
    const tensor = values => new ort.Tensor('int64', values, shape);
    const output = await session.run({
      input_ids: tensor(ids), attention_mask: tensor(mask),
      token_type_ids: tensor(new BigInt64Array(ids.length))
    });
    const { data, dims } = output.last_hidden_state;
    const dim = dims[2];
    return rows.map((tokens, row) => {
      const vector = new Float32Array(dim);
      for (let i = 0; i < tokens.length; i++) {
        const start = (row * width + i) * dim;
        for (let j = 0; j < dim; j++) vector[j] += data[start + j];
      }
      return normalize(vector);
    });
  }
  const anchors = await embed(examples.map(row => tokenizer.encode(row[2]).ids));
  return async texts => {
    const rows = [];
    const sources = [];
    for (const [index, text] of texts.entries()) {
      const tokens = tokenizer.encode(text).ids.slice(1, -1);
      if (!tokens.length) return null;
      for (let start = 0; start < tokens.length; start += 112) {
        rows.push([101, ...tokens.slice(start, start + 128), 102]);
        sources.push(index);
        if (start + 128 >= tokens.length) break;
      }
    }
    if (rows.length > 32) return null;
    const best = texts.map(() => null);
    for (let offset = 0; offset < rows.length; offset += 6) {
      const vectors = await embed(rows.slice(offset, offset + 6));
      vectors.forEach((v, i) => {
        const which = sources[offset + i];
        const similarities = anchors.map(a => dot(a, v));
        const similarity = Math.max(...similarities);
        const [priority, label] = examples[similarities.indexOf(similarity)];
        if (!best[which] || similarity > best[which].similarity) {
          best[which] = { similarity, priority, label, vector: v };
        }
      });
    }
    return best;
  };
}

function review(reason) {
  return { state: 'review', explanation: reason, action: 'A CyberSense administrator needs to review the case.' };
}

function riskLevel(score) {
  return score >= 80 ? 'Critical' : score >= 60 ? 'High' : score >= 35 ? 'Moderate' : 'Low';
}

function precaution(label) {
  if (/transfer|payment|theft/.test(label)) return 'Check the transaction inside your banking app and contact your bank directly about any unfamiliar payment.';
  if (/login|account|credential/.test(label)) return 'Open the official app directly, review active sessions and change any exposed password.';
  if (/malware|ransomware/.test(label)) return 'Avoid opening the file again and ask a trusted technician to inspect the device.';
  if (/threats|extortion|harassment/.test(label)) return 'Preserve the messages. If you are in immediate danger, contact local emergency services.';
  if (/identity|exposure/.test(label)) return 'Check your account activity and report misuse through the official service.';
  return 'Avoid links in the message. Open the official app directly and never share a verification code.';
}

// These English cues supplement the embedding, never bypass its support threshold.
function contextFor(text, match) {
  const clauses = text.toLowerCase().replace(/\b(?:did not|didn't) authori[sz]e\b/g, 'unauthorised').replace(/’/g, "'").split(/[.!?;\n]|\bbut\b/);
  const signals = new Set();
  let denied = false;
  for (const part of clauses) {
    const transfer = /\b(?:unauthori[sz]ed|fraudulent)\s+(?:upi |bank |card )?(?:transactions?|debits?|payments?|transfers?)\b/.test(part) ||
      /\b(?:debited|transferred|sent|withdrawn)\b.{0,75}\bwithout (?:my )?(?:permission|consent|approval)\b/.test(part);
    const shared = /\b(?:i |we )(?:shared|gave|sent|disclosed|entered)\b.{0,45}\b(?:otp|password|pin|verification code)\b/.test(part) ||
      /\b(?:otp|password|pin)\b.{0,60}\bafter sharing it\b/.test(part);
    const uncertain = /\b(?:no|not|never|if|might|could|prevent|denied|declined|failed|blocked|attempted|avoid|warning|example|would|didn't|wasn't|don't)\b/.test(part);
    if (uncertain && (transfer || shared ||
      (match.label === 'credential disclosure' && /\b(?:otp|password|pin)\b/.test(part)) ||
      (/transfer|theft/.test(match.label) && /\b(?:transaction|payment|transfer|debited)\b/.test(part)))) {
      denied = true;
      continue;
    }
    if (transfer) signals.add('unauthorised transfer');
    if (shared) signals.add('credential disclosure');
  }
  // Resolve a pronoun only across adjacent sentences mentioning the credential.
  if (/\b(?:otp|password|pin)\b[^.!?]{0,55}[.!?]\s*after sharing it\b/i.test(text) &&
      !/\b(?:never|not|didn't|if)\b/i.test(text.split(/after sharing it/i)[0].split(/[.!?]/).slice(-2).join(' '))) {
    signals.add('credential disclosure');
  }
  // A request alone cannot establish that a credential was disclosed.
  if (match.label === 'credential disclosure' && !signals.has(match.label) &&
      /\b(?:asked|requested|asking|requests?|send me|please share)\b/i.test(text) &&
      !/\b(?:shared|gave|sent|disclosed|entered|revealed|provided)\b/i.test(text)) denied = true;
  const labels = [...new Set([match.label, ...signals])];
  const ranked = examples.filter(([, label]) => labels.includes(label)).sort((a,b) => b[0] - a[0]);
  const [priority, label] = ranked[0];
  const explanation = 'MiniLM matched “' + match.label + '”. ' +
    (ranked.length > 1 ? 'The incident checks also flagged ' + ranked.filter(r => r[1] !== match.label)
      .map(r => '“' + r[1] + '”').join(' and ') + '. The highest priority applies once. ' : '') +
    '“' + label + '” contributes ' + priority + ' points. ';
  return { denied, priority, category: ranked.map(r => r[1]).join(' · '), explanation,
    action: [...new Set(ranked.map(r => precaution(r[1])))].join(' ') };
}

let encoder;

// A comparison is a text match only. It cannot verify the uploaded document.
async function compare(description, proofTexts, loss, incomplete = false, quick = false) {
  const reportText = prepare(description);
  const parsed = proofTexts.map(prepare);
  const checks = parsed.map((value, i) => value ? 'unchecked' : proofTexts[i] ? 'limited' : 'unreadable');
  const result = analysis => ({ analysis, checks });
  const defer = message => result(quick ? {
    state: 'review', explanation: message.replace('The description alone', 'The text').replace('The description', 'The text'),
    action: 'Try clearer text or a sharper image. Verify the request with the organisation directly.'
  } : review(message));
  if (!reportText) {
    return defer('The description needs clearer incident details in English or supported Hindi terms.');
  }
  try {
    encoder ||= await loadEncoder();
    const [report] = (await encoder([reportText.text])) || [];
    if (!report || report.similarity < 0.26) {
      return defer('The description did not match a supported incident closely enough.');
    }
    const candidates = parsed.flatMap((text, i) => text ? [i] : []);
    // Keep the original bounded inference workload for all attachments together.
    const matches = candidates.length ? await encoder(candidates.map(i => parsed[i].text)) : [];
    if (!matches) return defer('The evidence is too long for automatic comparison.');
    let strongest;
    for (const [j, match] of matches.entries()) {
      const related = match.similarity >= 0.26 &&
        (match.label === report.label || dot(report.vector, match.vector) >= 0.30);
      checks[candidates[j]] = related ? 'matched' : 'uncertain';
      if (related && (!strongest || match.priority > strongest.priority)) strongest = match;
    }

    // A questionable connection must remain visible, even if a different file matched.
    if (checks.includes('uncertain')) {
      return defer('The connection between the description and at least one file is unclear. A person should check the evidence.');
    }
    if (!strongest && report.similarity < 0.35) {
      return defer('The description alone did not match a supported incident closely enough.');
    }
    const context = contextFor(description, report);
    if (context.denied) return defer('The wording may describe an attempted or disputed event. Clarify what actually happened.');
    if (quick) {
      const score = context.priority;
      return result({
        state: 'scored', score, risk: riskLevel(score), category: context.category,
        explanation: context.explanation + (reportText.hindi ? ' Hindi matching uses a limited glossary.' : ''),
        action: context.action
      });
    }
    const basis = !strongest ? 'description' :
      incomplete || candidates.length < parsed.length ? 'partial' : 'combined';
    const score = strongest
      ? Math.min(100, Math.round((context.priority + strongest.priority) / 2) + (loss > 0 ? 5 : 0))
      : context.priority;
    let explanation = context.explanation;
    if (strongest) {
      explanation += 'The highest-priority file matched “' + strongest.label +
        '” (' + strongest.priority + ' points). Both count equally.' +
        (loss > 0 ? ' Reported loss adds 5 points, capped at 100.' : '');
      if (basis === 'partial') explanation += ' Unreadable pages or files were excluded.';
    } else {
      explanation += 'Only the description contributed. Attachments and the reported loss added no points.';
    }
    if (reportText.hindi || parsed.some(item => item?.hindi)) {
      explanation += ' A limited local glossary mapped Hindi incident terms to English.';
    }
    return result({
      state: 'scored', model: 'MiniLM L6 v2', rubric: 'triage-v3', category: context.category, basis, score,
      risk: riskLevel(score),
      explanation, action: context.action
    });
  } catch {
    return defer(quick ? 'Local AI scoring is unavailable.' : 'Local AI scoring is unavailable. An administrator needs to review the report.');
  }
}

async function assess(description, proofTexts, loss) {
  return (await compare(description, proofTexts, loss)).analysis;
}
module.exports = { assess, compare, review };
