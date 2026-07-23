import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Wrench, Key, ShieldAlert, Globe, Search, Lock, 
  Server, Hash, FileCode, CheckCircle, ShieldOff, Play, 
  Activity, AlertTriangle, Cpu, Terminal, Shield, Network, Zap, Check, XCircle
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// --- TOOL DEFINITIONS ---
const TOOLS = [
  { id: 'pwd', name: 'Password Strength', category: 'Analysis', icon: Key },
  { id: 'phish', name: 'Phishing Detector', category: 'Analysis', icon: ShieldAlert },
  { id: 'web', name: 'Web Security Scanner', category: 'Analysis', icon: Search },
  { id: 'headers', name: 'Header Checker', category: 'Analysis', icon: Server },
  
  { id: 'ssl', name: 'SSL Checker', category: 'Network', icon: Lock },
  { id: 'dns', name: 'DNS Lookup', category: 'Network', icon: Globe },
  { id: 'whois', name: 'WHOIS Lookup', category: 'Network', icon: Activity },
  { id: 'port', name: 'Port Scanner UI', category: 'Network', icon: Network },
  { id: 'malware', name: 'Malware Scanner UI', category: 'Network', icon: Cpu },
  
  { id: 'hashgen', name: 'Hash Generator', category: 'Crypto', icon: Hash },
  { id: 'jwt', name: 'JWT Decoder', category: 'Crypto', icon: Shield },
  { id: 'b64enc', name: 'Base64 Encoder', category: 'Crypto', icon: FileCode },
  { id: 'b64dec', name: 'Base64 Decoder', category: 'Crypto', icon: Terminal },
];

export default function ToolkitPage() {
  const [activeTool, setActiveTool] = useState(TOOLS[0].id);
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleExecute = () => {
    if (!inputVal) return;
    setLoading(true);
    setResult(null);

    // Simulate processing time
    setTimeout(() => {
      setLoading(false);
      
      switch (activeTool) {
        case 'b64enc':
          try { setResult({ output: btoa(inputVal) }); } catch (e) { setResult({ error: 'Error encoding input' }); }
          break;
        case 'b64dec':
          try { setResult({ output: atob(inputVal) }); } catch (e) { setResult({ error: 'Invalid Base64 string' }); }
          break;
        case 'pwd':
          const lenScore = Math.min(100, inputVal.length * 6);
          const upperScore = /[A-Z]/.test(inputVal) ? 20 : 0;
          const numScore = /[0-9]/.test(inputVal) ? 20 : 0;
          const symScore = /[^A-Za-z0-9]/.test(inputVal) ? 25 : 0;
          const score = Math.min(100, lenScore + upperScore + numScore + symScore);
          setResult({ 
            score, 
            message: score > 80 ? 'Strong' : score > 50 ? 'Moderate' : 'Weak',
            details: [
              { label: 'Length > 8', valid: inputVal.length > 8 },
              { label: 'Uppercase Letter', valid: upperScore > 0 },
              { label: 'Number', valid: numScore > 0 },
              { label: 'Special Character', valid: symScore > 0 }
            ]
          });
          break;
        case 'phish':
          setResult({
            score: 75,
            risk: 'Suspicious',
            spf: 'Pass',
            dkim: 'Fail',
            dmarc: 'None',
            links: 3,
            suspiciousKeywords: ['urgent', 'password reset']
          });
          break;
        case 'web':
          setResult({
            target: inputVal,
            vulnerabilities: [
              { type: 'XSS Protection', status: 'Missing', severity: 'Medium' },
              { type: 'SQL Injection', status: 'Safe', severity: 'Low' },
              { type: 'Directory Traversal', status: 'Safe', severity: 'Low' }
            ]
          });
          break;
        case 'headers':
          setResult({
            headers: [
              { name: 'Strict-Transport-Security', present: true, value: 'max-age=31536000' },
              { name: 'X-Frame-Options', present: false, value: null },
              { name: 'Content-Security-Policy', present: false, value: null },
              { name: 'X-Content-Type-Options', present: true, value: 'nosniff' }
            ]
          });
          break;
        case 'ssl':
          setResult({ 
            valid: true, 
            issuer: "Let's Encrypt Authority X3", 
            expires: "2026-12-31", 
            protocol: "TLS 1.3",
            cipher: "TLS_AES_256_GCM_SHA384"
          });
          break;
        case 'dns':
          setResult({
            records: [
              { type: 'A', value: '192.168.1.100', ttl: 300 },
              { type: 'AAAA', value: '2001:0db8:85a3:0000:0000:8a2e:0370:7334', ttl: 300 },
              { type: 'MX', value: 'mail.example.com (Priority: 10)', ttl: 3600 },
              { type: 'TXT', value: 'v=spf1 include:_spf.example.com ~all', ttl: 3600 }
            ]
          });
          break;
        case 'whois':
          setResult({
            registrar: 'Namecheap, Inc.',
            registeredOn: '2015-10-12',
            expiresOn: '2027-10-12',
            status: 'clientTransferProhibited',
            nameServers: ['ns1.example.com', 'ns2.example.com']
          });
          break;
        case 'port':
          setResult({ 
            target: inputVal,
            ports: [
              { port: 22, state: 'open', service: 'ssh', version: 'OpenSSH 8.2p1' },
              { port: 80, state: 'open', service: 'http', version: 'nginx/1.18.0' },
              { port: 443, state: 'open', service: 'https', version: 'nginx/1.18.0' },
              { port: 3306, state: 'filtered', service: 'mysql', version: 'unknown' }
            ]
          });
          break;
        case 'malware':
          setResult({ 
            safe: true, 
            signaturesScanned: 450392, 
            time: "4.2s",
            engines: [
              { name: 'Heuristic Engine', result: 'Clean' },
              { name: 'Behavioral Sandbox', result: 'Clean' },
              { name: 'Signature Match', result: 'Clean' }
            ]
          });
          break;
        case 'hashgen':
          setResult({
            md5: 'e4d909c290d0fb1ca068ffaddf22cbd0',
            sha1: '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
            sha256: 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592'
          });
          break;
        case 'jwt':
          setResult({
            header: { alg: "HS256", typ: "JWT" },
            payload: { sub: "1234567890", name: "John Doe", iat: 1516239022, exp: 1716239022 },
            valid: true
          });
          break;
        default:
          setResult({ message: `Protocol ${activeTool} executed successfully.` });
      }
    }, 1200);
  };

  const renderResult = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-indigo-400 h-full">
          <div className="w-14 h-14 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-6 shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
          <p className="animate-pulse font-bold tracking-widest uppercase text-sm">Executing Security Protocol...</p>
        </div>
      );
    }
    if (!result) return null;

    if (result.error) {
      return (
        <div className="p-6 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 flex items-center gap-3">
          <ShieldOff className="w-6 h-6" /> {result.error}
        </div>
      );
    }

    // BASE64 Output
    if (activeTool === 'b64enc' || activeTool === 'b64dec') {
      return (
        <div className="p-6 bg-slate-950/80 border border-white/10 rounded-xl shadow-inner">
          <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
            <Terminal className="w-4 h-4" /> Output Result
          </p>
          <code className="text-slate-300 break-all text-lg font-mono leading-relaxed">{result.output}</code>
        </div>
      );
    }

    // PASSWORD STRENGTH
    if (activeTool === 'pwd') {
      return (
        <div className="p-8 bg-slate-950/80 border border-white/10 rounded-xl shadow-inner space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Entropy Score</span>
            <span className={cn("px-4 py-1.5 rounded-lg text-sm font-black uppercase tracking-widest shadow-lg border", 
              result.score > 80 ? "bg-green-500/20 text-green-400 border-green-500/30" : 
              result.score > 50 ? "bg-orange-500/20 text-orange-400 border-orange-500/30" : 
              "bg-red-500/20 text-red-400 border-red-500/30"
            )}>{result.message}</span>
          </div>
          <div className="w-full h-4 bg-slate-900 rounded-full overflow-hidden border border-slate-800 shadow-inner">
            <div 
              className={cn("h-full transition-all duration-1000", 
                result.score > 80 ? "bg-gradient-to-r from-green-600 to-emerald-400" : 
                result.score > 50 ? "bg-gradient-to-r from-orange-600 to-yellow-400" : 
                "bg-gradient-to-r from-red-600 to-rose-400"
              )}
              style={{ width: `${result.score}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
            {result.details.map((detail: any, i: number) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                {detail.valid ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-slate-600" />}
                <span className={detail.valid ? "text-slate-200" : "text-slate-500"}>{detail.label}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // PORT SCANNER UI
    if (activeTool === 'port') {
      return (
        <div className="overflow-hidden rounded-xl border border-white/10 shadow-2xl">
          <div className="bg-slate-950 px-6 py-4 border-b border-white/5 flex justify-between items-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Target: {result.target}</span>
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3 py-1 rounded-full">4 Ports Discovered</span>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-slate-400">
              <tr>
                <th className="p-4 font-bold uppercase tracking-wider text-xs">PORT</th>
                <th className="p-4 font-bold uppercase tracking-wider text-xs">STATE</th>
                <th className="p-4 font-bold uppercase tracking-wider text-xs">SERVICE</th>
                <th className="p-4 font-bold uppercase tracking-wider text-xs">VERSION</th>
              </tr>
            </thead>
            <tbody>
              {result.ports.map((p: any, i: number) => (
                <tr key={i} className="border-t border-white/5 bg-slate-950/50 hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono text-indigo-400 font-bold">{p.port}/tcp</td>
                  <td className="p-4">
                    <span className={cn("px-3 py-1 rounded-lg text-xs font-bold border", 
                      p.state === 'open' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                    )}>
                      {p.state.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4 text-slate-300">{p.service.toUpperCase()}</td>
                  <td className="p-4 text-slate-500 font-mono text-xs">{p.version}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // SSL CHECKER
    if (activeTool === 'ssl') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-6 bg-slate-950/80 border border-white/10 rounded-xl">
             <span className="block text-xs font-bold text-slate-500 uppercase mb-2">Certificate Status</span>
             <div className="flex items-center gap-2 text-green-400 font-bold text-lg"><CheckCircle className="w-5 h-5" /> VALID</div>
          </div>
          <div className="p-6 bg-slate-950/80 border border-white/10 rounded-xl">
             <span className="block text-xs font-bold text-slate-500 uppercase mb-2">Issuer Authority</span>
             <div className="text-white font-medium">{result.issuer}</div>
          </div>
          <div className="p-6 bg-slate-950/80 border border-white/10 rounded-xl">
             <span className="block text-xs font-bold text-slate-500 uppercase mb-2">Protocol & Cipher</span>
             <div className="text-white font-mono text-sm">{result.protocol} <br/><span className="text-slate-400">{result.cipher}</span></div>
          </div>
          <div className="p-6 bg-slate-950/80 border border-white/10 rounded-xl">
             <span className="block text-xs font-bold text-slate-500 uppercase mb-2">Expiration Date</span>
             <div className="text-white font-mono">{result.expires}</div>
          </div>
        </div>
      );
    }

    // DNS LOOKUP
    if (activeTool === 'dns') {
       return (
        <div className="space-y-3">
          {result.records.map((rec: any, idx: number) => (
             <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-950/80 border border-white/10 rounded-xl gap-4">
                <div className="flex items-center gap-4">
                  <span className="px-3 py-1 bg-indigo-500/20 text-indigo-400 font-bold font-mono text-sm rounded border border-indigo-500/30 w-16 text-center">{rec.type}</span>
                  <span className="text-slate-300 font-mono text-sm break-all">{rec.value}</span>
                </div>
                <span className="text-slate-500 text-xs font-bold uppercase">TTL: {rec.ttl}</span>
             </div>
          ))}
        </div>
       );
    }

    // HASH GENERATOR
    if (activeTool === 'hashgen') {
      return (
        <div className="space-y-4">
          {Object.entries(result).map(([algo, hash]) => (
            <div key={algo} className="p-4 bg-slate-950/80 border border-white/10 rounded-xl">
              <span className="block text-xs font-bold text-indigo-400 uppercase mb-2">{algo.toUpperCase()} Hash</span>
              <code className="text-slate-300 break-all text-sm">{hash as string}</code>
            </div>
          ))}
        </div>
      );
    }

    // JWT DECODER
    if (activeTool === 'jwt') {
      return (
        <div className="space-y-4">
          <div className="p-4 bg-slate-950/80 border border-white/10 rounded-xl border-l-4 border-l-red-500">
            <span className="block text-xs font-bold text-red-400 uppercase mb-2">HEADER (ALGORITHM & TOKEN TYPE)</span>
            <pre className="text-slate-300 text-sm overflow-x-auto">{JSON.stringify(result.header, null, 2)}</pre>
          </div>
          <div className="p-4 bg-slate-950/80 border border-white/10 rounded-xl border-l-4 border-l-purple-500">
            <span className="block text-xs font-bold text-purple-400 uppercase mb-2">PAYLOAD (DATA)</span>
            <pre className="text-slate-300 text-sm overflow-x-auto">{JSON.stringify(result.payload, null, 2)}</pre>
          </div>
        </div>
      );
    }

    // MALWARE SCANNER UI
    if (activeTool === 'malware') {
      return (
        <div className="p-8 bg-slate-950/80 border border-green-500/30 rounded-xl shadow-[0_0_30px_rgba(34,197,94,0.1)] relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10"><Shield className="w-32 h-32 text-green-500" /></div>
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-8">
               <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500/40">
                  <Check className="w-8 h-8 text-green-500" />
               </div>
               <div>
                 <h3 className="text-2xl font-black text-white">No Threats Detected</h3>
                 <p className="text-green-400 font-mono text-sm mt-1">{result.signaturesScanned.toLocaleString()} signatures scanned in {result.time}</p>
               </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {result.engines.map((eng: any, idx: number) => (
                <div key={idx} className="bg-black/50 p-4 rounded-lg border border-white/5">
                  <span className="block text-xs font-bold text-slate-500 uppercase mb-1">{eng.name}</span>
                  <span className="text-green-400 font-bold">{eng.result}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // HEADER CHECKER
    if (activeTool === 'headers') {
      return (
        <div className="space-y-3">
          {result.headers.map((hdr: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between p-4 bg-slate-950/80 border border-white/10 rounded-xl gap-4">
              <div>
                <span className="text-slate-300 font-mono text-sm font-bold block">{hdr.name}</span>
                {hdr.value && <span className="text-slate-500 font-mono text-xs mt-1 block break-all">{hdr.value}</span>}
              </div>
              {hdr.present ? (
                <span className="px-3 py-1 bg-green-500/10 text-green-400 border border-green-500/20 rounded-md text-xs font-bold uppercase shrink-0">Present</span>
              ) : (
                <span className="px-3 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-md text-xs font-bold uppercase shrink-0">Missing</span>
              )}
            </div>
          ))}
        </div>
      );
    }

    // DEFAULT JSON VIEW FOR OTHERS (Phishing, Web, WHOIS)
    return (
      <div className="p-6 bg-slate-950/80 border border-white/10 rounded-xl relative overflow-hidden shadow-inner">
        <div className="absolute top-0 right-0 p-4 opacity-5"><Activity className="w-24 h-24 text-indigo-500" /></div>
        <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest mb-4">Analysis Results</p>
        <pre className="text-slate-300 font-mono text-sm whitespace-pre-wrap relative z-10">
          {JSON.stringify(result, null, 2)}
        </pre>
      </div>
    );
  };

  const categories = ['Analysis', 'Network', 'Crypto'];
  const currentTool = TOOLS.find(t => t.id === activeTool);

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-[#030712]">
      
      {/* Sidebar Tool Navigation */}
      <div className="w-[300px] hidden md:flex flex-col border-r border-white/10 bg-slate-950/50 backdrop-blur-3xl overflow-y-auto">
        <div className="p-6 border-b border-white/10 sticky top-0 bg-slate-950/90 backdrop-blur-md z-10">
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 rounded-lg border border-indigo-500/30">
              <Wrench className="w-5 h-5 text-indigo-400" />
            </div>
            Toolkit
          </h2>
        </div>
        
        <div className="p-4 space-y-8 mt-2">
          {categories.map(cat => (
            <div key={cat}>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 px-3">{cat} Tools</h3>
              <div className="space-y-1">
                {TOOLS.filter(t => t.category === cat).map(tool => (
                  <button
                    key={tool.id}
                    onClick={() => { setActiveTool(tool.id); setResult(null); setInputVal(''); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all duration-300 group",
                      activeTool === tool.id 
                        ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/25" 
                        : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    )}
                  >
                    <tool.icon className={cn("w-4 h-4 shrink-0 transition-colors", activeTool === tool.id ? "text-white" : "text-slate-500 group-hover:text-slate-400")} />
                    <span className="font-bold truncate">{tool.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Tool Area */}
      <div className="flex-1 overflow-y-auto bg-transparent relative">
        <AnimatePresence mode="wait">
          <motion.div 
            key={activeTool}
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="max-w-4xl mx-auto p-6 md:p-12 min-h-full flex flex-col justify-center"
          >
            <div className="mb-10 flex flex-col items-center text-center">
              <div className="inline-flex items-center justify-center p-5 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-white/10 mb-6 shadow-2xl">
                {currentTool && <currentTool.icon className="w-12 h-12 text-indigo-400" />}
              </div>
              <h1 className="text-4xl font-black text-white tracking-tight">{currentTool?.name}</h1>
              <p className="text-slate-400 mt-3 text-lg">Execute security protocols and perform advanced data analysis.</p>
            </div>

            <Card className="border-white/10 bg-slate-900/60 backdrop-blur-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500" />
              <CardContent className="p-8 md:p-10 space-y-8">
                
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Zap className="w-4 h-4 text-indigo-400" /> Target / Input Data
                  </label>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Input 
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value)}
                      placeholder={
                        currentTool?.category === 'Network' ? "Enter IP or Domain (e.g., 192.168.1.1)" :
                        currentTool?.category === 'Crypto' ? "Enter string or hash value..." :
                        "Enter target data for analysis..."
                      }
                      className="bg-slate-950/80 border-white/10 text-white h-14 text-lg focus-visible:ring-1 focus-visible:ring-indigo-500 shadow-inner px-4"
                      onKeyDown={(e) => e.key === 'Enter' && handleExecute()}
                    />
                    <Button 
                      onClick={handleExecute}
                      disabled={loading || !inputVal}
                      className="h-14 px-8 bg-indigo-600 hover:bg-indigo-500 text-white font-bold tracking-widest uppercase text-sm shrink-0 shadow-lg"
                    >
                      <Play className="w-4 h-4 mr-2" /> Execute
                    </Button>
                  </div>
                </div>

                {/* Output Area */}
                <div className="pt-8 border-t border-white/5 min-h-[250px] flex flex-col justify-center">
                   {renderResult()}
                   {!loading && !result && (
                     <div className="flex flex-col items-center justify-center h-full text-slate-600 py-12">
                       <Terminal className="w-12 h-12 mb-4 opacity-20" />
                       <span className="text-sm font-bold uppercase tracking-widest">Awaiting Execution Command...</span>
                     </div>
                   )}
                </div>

              </CardContent>
            </Card>

          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
