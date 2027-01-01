import React, { createContext, useState } from 'react';

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [theme, setTheme]       = useState('dark');
  const [glassMode, setGlassMode] = useState(false);
  const [activePage, setActivePage] = useState('analyze');
  const [chatOpen, setChatOpen] = useState(false);
  const [stats, setStats] = useState({ today: 342, review: 89, resolved: 1204, accuracy: 98.4 });
  const [reports, setReports] = useState([
    { 
      id: 'REP-2026-081', name: 'Q2 Compliance Audit', date: '2026-07-15', riskScore: 82, riskLevel: 'HIGH', status: 'Requires Action',
      criticalFindings: [
        { id: 'CVE-2019-10149', severity: 'CRITICAL', vendor: 'Exim', description: 'Remote command execution in mail server.', cvss: 9.8, cwe: 'CWE-78', mitre: 'T1190', owasp: 'A06:2021', patch: 'Available' },
        { id: 'MISCONF-3306', severity: 'HIGH', vendor: 'MySQL', description: 'Database exposed to internet.', cvss: 7.5, cwe: 'CWE-16', mitre: 'T1078', owasp: 'A05:2021', patch: 'Config Required' }
      ],
      severityDistribution: { critical: 2, high: 5, medium: 12, low: 18 },
      complianceScore: 78
    },
    { 
      id: 'REP-2026-065', name: 'Pre-Deployment Scan v2', date: '2026-06-10', riskScore: 45, riskLevel: 'LOW', status: 'Passed',
      criticalFindings: [],
      severityDistribution: { critical: 0, high: 1, medium: 8, low: 22 },
      complianceScore: 92
    },
    { 
      id: 'REP-2026-042', name: 'Q1 Compliance Audit', date: '2026-04-05', riskScore: 88, riskLevel: 'CRITICAL', status: 'Failed',
      criticalFindings: [
        { id: 'CVE-2019-10149', severity: 'CRITICAL', vendor: 'Exim', description: 'Remote command execution in mail server.', cvss: 9.8, cwe: 'CWE-78', mitre: 'T1190', owasp: 'A06:2021', patch: 'Available' },
        { id: 'MISCONF-3306', severity: 'HIGH', vendor: 'MySQL', description: 'Database exposed to internet.', cvss: 7.5, cwe: 'CWE-16', mitre: 'T1078', owasp: 'A05:2021', patch: 'Config Required' },
        { id: 'CVE-2021-44228', severity: 'CRITICAL', vendor: 'Apache', description: 'Log4j RCE vulnerability.', cvss: 10.0, cwe: 'CWE-502', mitre: 'T1190', owasp: 'A06:2021', patch: 'Available' }
      ],
      severityDistribution: { critical: 5, high: 12, medium: 20, low: 30 },
      complianceScore: 65
    }
  ]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const toggleGlass = () => setGlassMode(g => !g);

  const deleteReport = (id) => {
    setReports(prev => prev.filter(r => r.id !== id));
  };

  return (
    <AppContext.Provider value={{ theme, toggleTheme, glassMode, toggleGlass, activePage, setActivePage, chatOpen, setChatOpen, stats, setStats, reports, setReports, deleteReport }}>
      {children}
    </AppContext.Provider>
  );
};
