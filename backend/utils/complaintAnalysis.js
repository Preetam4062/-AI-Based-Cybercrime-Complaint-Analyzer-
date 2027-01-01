// Shared keyword assessment. This is separate from the network-flow classifier.
const rules = [
  {
    pattern: /password|\botp\b|verify account|login|phishing/i,
    incidentType: 'Phishing',
    category: 'Phishing / Credential Theft',
    explanation: 'The description mentions account access or credentials.',
    action: 'Avoid suspicious links. Never send a password or verification code.'
  },
  {
    pattern: /virus|malware|ransomware|trojan/i,
    incidentType: 'Malware',
    category: 'Malware',
    explanation: 'The description mentions potentially malicious software.',
    action: 'Preserve relevant details and contact trusted technical support.'
  },
  {
    pattern: /money|payment|bank|transaction|financial fraud|\bupi\b/i,
    incidentType: 'Financial Fraud',
    category: 'Financial / Fraud',
    explanation: 'The description mentions a financial transaction or payment.',
    action: 'Contact your payment provider through its official support channel.'
  }
];

function analyze(description) {
  const matched = rules.find(rule => rule.pattern.test(description));
  if (!matched) {
    return {
      incidentType: 'Other',
      analysis: {
        category: 'Suspicious Activity', risk: 'MEDIUM',
        explanation: 'No specific rule matched. This is a provisional assessment.',
        action: 'Keep the original evidence and wait for case review.'
      }
    };
  }
  const { incidentType, category, explanation, action } = matched;
  return { incidentType, analysis: { category, risk: 'HIGH', explanation, action } };
}

module.exports = analyze;
