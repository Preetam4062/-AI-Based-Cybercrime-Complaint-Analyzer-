// MiniLM here is an English encoder. Translate only recognised Hindi incident terms
// locally and decline ambiguous inputs instead of treating unknown tokens as evidence.
const terms = [
  [/बिना (?:मेरी )?(?:अनुमति|सहमति|इजाजत)|(?:अनुमति|सहमति|इजाजत) के बिना|अनधिकृत|अनाधिकृत/g, 'without permission'],
  [/पैसे कट(?:े| गए)|(?:डेबिट|काट लिए|काटे गए|निकाले गए|निकाल लिए|कट गए|कट गई)/g, 'debited'],
  [/बैंक/g, 'bank'], [/खात[ेा]|अकाउंट/g, 'account'], [/पैसे|रुपये|रुपए|राशि|धनराशि/g, 'money'],
  [/यूपीआई|यू पी आई/g, 'UPI'], [/भुगतान|पेमेंट/g, 'payment'], [/लेनदेन|लेन-देन/g, 'transaction'],
  [/ट्रांसफर|भेजे गए|भेज दिया/g, 'transfer'], [/धोखाधड़ी|ठगी|फ्रॉड/g, 'fraud'],
  [/मांग[ाीे]?|माँग[ाीे]?/g, 'requested'], [/पासवर्ड/g, 'password'], [/हैक/g, 'hacked'],
  [/बदल दिया|बदल गया|बदल कर/g, 'changed'], [/रिकवरी/g, 'recovery'], [/फोन|मोबाइल/g, 'phone'],
  [/नंबर/g, 'number'], [/लॉगिन|लॉग इन/g, 'login'], [/डिवाइस/g, 'device'],
  [/अज्ञात|अनजान/g, 'unknown'], [/ओटीपी/g, 'OTP'], [/साझा किया|बता दिया/g, 'shared'],
  [/नकली|फर्जी|फ़र्ज़ी/g, 'fake'], [/संदिग्ध/g, 'suspicious'], [/लिंक/g, 'link'],
  [/वेबसाइट/g, 'website'], [/धमकी/g, 'threats'], [/गाली|अपशब्द/g, 'abusive'],
  [/संदेश|मैसेज/g, 'messages'], [/बार-बार|लगातार/g, 'repeated'],
  [/प्रोफाइल/g, 'profile'], [/तस्वीरें|फोटो/g, 'photos'], [/पहचान/g, 'identity'],
  [/निजी/g, 'private'], [/जानकारी/g, 'information'], [/लीक/g, 'leaked'],
  [/वायरस|मैलवेयर/g, 'malware'], [/फिरौती/g, 'ransom'], [/एन्क्रिप्ट/g, 'encrypted'],
  [/फाइलें|फ़ाइलें/g, 'files']
];

function prepare(raw) {
  if (!raw || raw.length > 12000) return null;
  const hindi = /[\u0900-\u097f]/u.test(raw);
  let text = raw.normalize('NFC').replace(/\s+/gu, ' ').trim();
  if (/[\u0980-\u0dff\u4e00-\u9fff]/u.test(text)) return null;
  if (hindi) {
    // Unresolved negation can reverse the meaning of a complaint.
    if (/नहीं|नही\s|मत\s|न हुआ|न हुई/u.test(text)) return null;
    const concepts = new Set();
    for (const [pattern, word] of terms) {
      text = text.replace(pattern, () => {
        concepts.add(word);
        return ' ' + word + ' ';
      });
    }
    // Do not infer an incident from bare names, currency amounts or a few generic nouns.
    if ((raw.match(/[\u0900-\u097f]/gu) || []).length > 12 && concepts.size < 3) return null;
    text = text.replace(/[\u0900-\u097f]+/gu, ' ').replace(/\s+/g, ' ').trim();
    if (!/debited|without permission|transaction|pay|transfer|fraud|requested|hacked|changed|login|OTP|shared|fake|suspicious|threats|abusive|leaked|malware|ransom|encrypted/i.test(text)
        && (raw.match(/[a-z]{2,}/gi) || []).length < 3) return null;
  }
  if ((text.match(/[a-z]/gi) || []).length < 12 ||
      new Set(text.toLowerCase().match(/[a-z]{2,}/g)).size < 3) return null;
  return { text, hindi };
}

module.exports = { prepare };
