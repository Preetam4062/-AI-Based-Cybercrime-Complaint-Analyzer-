import MockAdapter from 'axios-mock-adapter';
import api from './services/api';

const mock = new MockAdapter(api, { delayResponse: 500 });

// Mock Database State
const users: any[] = [
  { id: '1', name: 'System Administrator', email: 'admin@cybersense.io', password: 'admin123', role: 'Admin' },
  { id: '2', name: 'Security Analyst', email: 'agent@cybersense.io', password: 'agent123', role: 'Analyst' }
];
const complaints = [
  {
    _id: '1',
    caseId: 'CS-2026-001',
    status: 'investigating',
    incidentType: 'Phishing',
    description: 'Received a fraudulent email claiming to be from my bank.',
    createdAt: new Date().toISOString()
  },
  {
    _id: '2',
    caseId: 'CS-2026-002',
    status: 'resolved',
    incidentType: 'Identity Theft',
    description: 'Someone opened a credit card using my details.',
    createdAt: new Date(Date.now() - 86400000).toISOString()
  }
];

// Auth Endpoints
mock.onPost('/auth/login').reply((config) => {
  const { email, password } = JSON.parse(config.data);
  
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    const userWithoutPassword = { ...user };
    delete userWithoutPassword.password;
    return [200, { success: true, token: `mock-jwt-${user.id}`, user: userWithoutPassword }];
  }

  // Security Fix: Reject random credentials instead of allowing guest access
  return [401, { success: false, error: 'Invalid credentials or unauthorized access.' }];
});

mock.onPost('/auth/register').reply((config) => {
  const { name, email, password } = JSON.parse(config.data);
  const newUser = { id: Date.now().toString(), name, email, password, role: 'Analyst' };
  users.push(newUser);
  
  const userWithoutPassword = { ...newUser };
  delete userWithoutPassword.password;
  
  return [201, { success: true, token: `mock-jwt-${newUser.id}`, user: userWithoutPassword }];
});

mock.onGet('/auth/me').reply((config) => {
  return [200, { success: true, user: users[0] }];
});

// Complaint Endpoints
mock.onGet('/complaints').reply(200, {
  success: true,
  count: complaints.length,
  data: complaints
});

mock.onGet('/complaints/stats').reply(200, {
  success: true,
  data: {
    total: complaints.length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
    pending: complaints.filter(c => c.status !== 'resolved').length
  }
});

mock.onPost('/complaints').reply((config) => {
  const data = JSON.parse(config.data);
  const newComplaint = {
    _id: Date.now().toString(),
    caseId: `CS-${new Date().getFullYear()}-00${complaints.length + 1}`,
    status: 'pending',
    incidentType: data.incidentType || 'Other',
    description: data.description,
    createdAt: new Date().toISOString()
  };
  complaints.unshift(newComplaint);
  return [201, { success: true, data: newComplaint }];
});

// Pass through any other requests
mock.onAny().passThrough();

console.log('Mock API Initialized for Standalone Live Server 🚀');
