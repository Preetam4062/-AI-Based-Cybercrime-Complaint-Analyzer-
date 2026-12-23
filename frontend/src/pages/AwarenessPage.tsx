import React, { useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

const FAQS = [
  {
    q: 'How to spot phishing',
    a: "Check the sender's email address carefully. Look for spelling errors, unexpected attachments, and urgent requests for personal information. Hover over links to preview the actual destination URL before clicking.",
  },
  {
    q: 'What to do if hacked',
    a: 'Immediately change your passwords, enable 2FA on critical accounts, contact your bank to freeze accounts if necessary, and report the incident through the official cybercrime portal.',
  },
  {
    q: 'Identifying UPI Fraud',
    a: 'Remember: you only need to enter your UPI PIN to send money, never to receive it. If someone asks you to scan a QR code to receive a payment, it may be a scam. Never share OTPs or UPI PINs.',
  },
  {
    q: 'How to report online harassment',
    a: 'Document the evidence with screenshots, block the harasser, and report the incident through the official cybercrime reporting portal. You can also call the national cybercrime helpline at 1930.',
  },
  {
    q: 'Protecting against malware',
    a: 'Keep your operating system and software updated, use reputable security software, avoid downloading files from unknown sources, keep your firewall active, and back up important data regularly.',
  },
];

const RESOURCES = [
  {
    label: 'Cybercrime Helpline',
    value: '1930',
    description: 'For reporting cybercrime incidents',
    colorClass: 'text-blue-400',
    bgClass: 'bg-blue-500/10',
    borderClass: 'border-blue-500/20',
  },
  {
    label: 'Report Online',
    value: 'cybercrime.gov.in',
    description: 'Official online cybercrime reporting portal',
    colorClass: 'text-teal-400',
    bgClass: 'bg-teal-500/10',
    borderClass: 'border-teal-500/20',
  },
  {
    label: 'CERT-In',
    value: 'cert-in.org.in',
    description: 'Indian Computer Emergency Response Team',
    colorClass: 'text-orange-400',
    bgClass: 'bg-orange-500/10',
    borderClass: 'border-orange-500/20',
  },
];

export default function AwarenessPage() {
  const [open, setOpen] = useState<number>(0);

  return (
    <PageContainer>
      <div className="max-w-4xl mx-auto">

        {/* Page Header */}
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Awareness & Prevention
          </h2>

          <p className="text-gray-400 mt-2 max-w-4xl mx-auto leading-relaxed text-center">
  Essential resources and practical guidance to help you stay protected against common cyber threats.
</p>
        </div>

        {/* Important Resources */}
        <section className="mt-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {RESOURCES.map((item, index) => (
              <Card
                key={index}
                className={cn(
                  'text-center transition-all duration-200',
                  'hover:border-white/20',
                  item.borderClass
                )}
              >
                <CardContent className="py-7">

                  <div
                    className={cn(
                      'w-14 h-14 rounded-full mx-auto',
                      'flex items-center justify-center mb-5',
                      item.bgClass
                    )}
                  >
                    <span
                      className={cn(
                        'text-xl font-bold',
                        item.colorClass
                      )}
                    >
                      {index === 0 ? '1930' : index === 1 ? 'WEB' : 'CERT'}
                    </span>
                  </div>

                  <div className="text-gray-200 font-semibold">
                    {item.label}
                  </div>

                  <div
                    className={cn(
                      'font-semibold mt-2',
                      item.colorClass
                    )}
                  >
                    {item.value}
                  </div>

                  <p className="text-gray-500 text-xs mt-2 leading-relaxed">
                    {item.description}
                  </p>

                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="mt-16">
          <Card>

            <CardHeader className="pb-5">
              <CardTitle className="text-lg">
                Frequently Asked Questions
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">

              {FAQS.map((faq, index) => {
                const isOpen = open === index;

                return (
                  <div
                    key={index}
                    className={cn(
                      'rounded-lg border overflow-hidden',
                      'transition-all duration-200',
                      isOpen
                        ? 'border-blue-500/40 bg-blue-900/10'
                        : 'border-white/10 bg-black/20 hover:border-white/20'
                    )}
                  >

                    <button
                      type="button"
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                      onClick={() =>
                        setOpen(isOpen ? -1 : index)
                      }
                      aria-expanded={isOpen}
                    >

                      <span
                        className={cn(
                          'font-medium',
                          isOpen
                            ? 'text-blue-400'
                            : 'text-gray-200'
                        )}
                      >
                        {faq.q}
                      </span>

                      <span
                        className={cn(
                          'text-gray-500 text-lg',
                          'transition-transform duration-200',
                          isOpen &&
                            'rotate-180 text-blue-400'
                        )}
                      >
                        ↓
                      </span>

                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5">
                        <div className="border-t border-white/5 pt-4">
                          <p className="text-gray-400 text-sm leading-7">
                            {faq.a}
                          </p>
                        </div>
                      </div>
                    )}

                  </div>
                );
              })}

            </CardContent>
          </Card>
        </section>

      </div>
    </PageContainer>
  );
}