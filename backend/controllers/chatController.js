// Placeholder for OpenAI / Gemini Integration

// @desc    Send a message to the AI Assistant
// @route   POST /api/chat/message
// @access  Private
exports.sendMessage = async (req, res) => {
  try {
    const { message, contextReportId } = req.body;

    // In production, this would:
    // 1. Fetch chat history from DB
    // 2. If contextReportId exists, fetch the report findings and append to system prompt
    // 3. Send to OpenAI / Gemini via SDK
    // 4. Return streamed response or complete JSON

    // Simulated Mock Responses based on keywords for demonstration
    let responseText = "I'm your CyberSense AI Assistant. I can help analyze reports, explain vulnerabilities, and suggest mitigation strategies.";
    
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('summarize')) {
      responseText = `### Executive Summary\n\nBased on the uploaded report (ID: ${contextReportId || 'Current Context'}), here is the summary:\n\n- **Overall Status:** The perimeter network is highly vulnerable.\n- **Key Finding:** An unpatched Exim mail server is exposed to the public internet, which is a critical vector for remote code execution.\n- **Action Required:** Immediate patching and firewall restriction.`;
    } else if (lowerMessage.includes('explain') && lowerMessage.includes('cvss')) {
      responseText = `### Understanding CVSS Scores\n\nThe **Common Vulnerability Scoring System (CVSS)** is a free and open industry standard for assessing the severity of computer system security vulnerabilities.\n\n* **0.0 - 3.9:** Low\n* **4.0 - 6.9:** Medium\n* **7.0 - 8.9:** High\n* **9.0 - 10.0:** Critical\n\nYour report contains a vulnerability with a **CVSS of 9.8**, meaning it is exploitable over the network without requiring authentication.`;
    } else if (lowerMessage.includes('mitigation') || lowerMessage.includes('remediation') || lowerMessage.includes('fix')) {
      responseText = `### Recommended Mitigation Plan\n\nTo secure the vulnerable services identified in the report, execute the following commands:\n\n#### 1. Update Exim Server\n\`\`\`bash\nsudo apt-get update\nsudo apt-get install --only-upgrade exim4\n\`\`\`\n\n#### 2. Restrict DB Access (UFW)\nEnsure your database is only accessible from the internal application subnet:\n\`\`\`bash\nsudo ufw deny 3306/tcp\nsudo ufw allow from 10.0.0.0/24 to any port 3306\n\`\`\`\n\nPlease apply these patches during your next maintenance window.`;
    } else if (lowerMessage.includes('python')) {
       responseText = `Here is a simple Python script to test network connectivity to your exposed ports:\n\n\`\`\`python\nimport socket\n\ndef check_port(ip, port):\n    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n    s.settimeout(2)\n    try:\n        s.connect((ip, port))\n        print(f"Port {port} is OPEN on {ip}")\n    except:\n        print(f"Port {port} is closed or filtered on {ip}")\n    finally:\n        s.close()\n\ncheck_port("192.168.1.100", 3306)\n\`\`\``;
    }

    // Simulate AI processing delay
    setTimeout(() => {
      res.status(200).json({
        success: true,
        data: {
          role: 'assistant',
          content: responseText
        }
      });
    }, 1500);

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
