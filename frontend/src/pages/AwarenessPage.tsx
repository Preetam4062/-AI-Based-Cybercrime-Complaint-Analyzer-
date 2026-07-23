import React, { useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { BookOpen, Phone, Globe, Shield, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const FAQS = [
  {
    q: 'How to spot phishing',
    a: 'Check the sender\'s email address carefully. Look for spelling errors, unexpected attachments, and urgent requests for personal info. Hover over links to preview the actual destination URL before clicking.',
  },
  {
    q: 'What to do if hacked',
    a: 'Immediately change passwords, enable 2FA on all critical accounts, contact your bank to freeze accounts if necessary, and report the incident on cybercrime.gov.in within 24 hours.',
  },
  {
    q: 'Identifying UPI Fraud',
    a: 'Remember: You only need to enter your UPI PIN to SEND money, never to RECEIVE it. If someone asks you to scan a QR code to receive a payment, it is a scam. Never share OTPs.',
  },
  {
    q: 'How to report online harassment',
    a: 'Document all evidence (screenshots), block the harasser, and file a complaint at cybercrime.gov.in under the "Women/Child Related" category. You can also call the national helpline at 1930.',
  },
  {
    q: 'Protecting against malware',
    a: 'Keep your OS and software updated, use a reputable antivirus, never download files from unknown sources, and ensure your firewall is active. Backup your data regularly.',
  },
];

export default function AwarenessPage() {
  const [open, setOpen] = useState(0);

  return (
    <PageContainer>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Awareness & Prevention</h2>
          <p className="text-gray-400">Essential resources and FAQs to stay protected against cyber threats.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { icon: Phone, label: 'Cybercrime Helpline', value: '1930', colorClass: 'text-blue-400', bgClass: 'bg-blue-500/10', borderClass: 'border-blue-500/20' },
            { icon: Globe, label: 'Report Online', value: 'cybercrime.gov.in', colorClass: 'text-teal-400', bgClass: 'bg-teal-500/10', borderClass: 'border-teal-500/20' },
            { icon: Shield, label: 'CERT-In', value: 'cert-in.org.in', colorClass: 'text-orange-400', bgClass: 'bg-orange-500/10', borderClass: 'border-orange-500/20' },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Card key={idx} className={cn("text-center hover:scale-[1.02] transition-transform cursor-pointer", item.borderClass)}>
                <CardContent className="pt-6">
                  <div className={cn("w-14 h-14 rounded-full mx-auto flex items-center justify-center mb-4", item.bgClass)}>
                    <Icon className={cn("w-7 h-7", item.colorClass)} />
                  </div>
                  <div className="text-sm text-gray-400 font-medium tracking-wide uppercase">{item.label}</div>
                  <div className={cn("font-bold mt-1 text-lg", item.colorClass)}>{item.value}</div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-400" /> Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {FAQS.map((faq, i) => (
              <div 
                key={i} 
                className={cn(
                  "rounded-lg border transition-all duration-300 overflow-hidden",
                  open === i ? "border-blue-500/50 bg-blue-900/10 shadow-[0_0_15px_rgba(59,130,246,0.1)]" : "border-white/10 bg-black/40 hover:bg-white/5 hover:border-white/20"
                )}
              >
                <button 
                  className="w-full flex items-center justify-between p-4 text-left focus:outline-none"
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  <span className={cn("font-medium transition-colors", open === i ? "text-blue-400" : "text-gray-200")}>
                    {faq.q}
                  </span>
                  <ChevronDown className={cn(
                    "w-5 h-5 text-gray-500 transition-transform duration-300",
                    open === i ? "transform rotate-180 text-blue-400" : ""
                  )} />
                </button>
                <div 
                  className={cn(
                    "px-4 overflow-hidden transition-all duration-300 ease-in-out",
                    open === i ? "max-h-40 pb-4 opacity-100" : "max-h-0 opacity-0"
                  )}
                >
                  <p className="text-gray-400 text-sm leading-relaxed border-t border-white/5 pt-3">
                    {faq.a}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
