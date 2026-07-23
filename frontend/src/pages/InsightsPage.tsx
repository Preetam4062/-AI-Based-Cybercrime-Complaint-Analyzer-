import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Map, Activity, PieChart as PieChartIcon } from 'lucide-react';

const HOTSPOTS = [
  { cx: 350, cy: 250, r: 8,  color: '#ef4444',  city: 'Delhi',     cases: '1,420' }, // red-500
  { cx: 280, cy: 480, r: 12, color: '#ef4444',  city: 'Mumbai',    cases: '2,150' }, // red-500
  { cx: 380, cy: 600, r: 10, color: '#ef4444',  city: 'Bangalore', cases: '1,890' }, // red-500
  { cx: 420, cy: 520, r: 6,  color: '#f97316', city: 'Hyderabad', cases: '1,100' }, // orange-500
  { cx: 450, cy: 350, r: 7,  color: '#f97316', city: 'Kolkata',   cases: '980'   }, // orange-500
];

const LINE_DATA = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${i + 1}`,
  complaints: Math.floor(Math.random() * 50) + 10
}));

const DONUT_DATA = [
  { name: 'Resolved', value: 1204, color: '#22c55e' }, // green-500
  { name: 'Under Review', value: 89, color: '#f97316' }, // orange-500
  { name: 'Investigating', value: 45, color: '#3b82f6' }, // blue-500
];

export default function InsightsPage() {
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Threat Insights</h2>
        <p className="text-gray-400">Global threat intelligence and analytical reports.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-400" /> Daily Complaints (30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={LINE_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                <XAxis dataKey="day" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} minTickGap={30} />
                <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="complaints" 
                  stroke="#3b82f6" 
                  strokeWidth={3} 
                  dot={false}
                  activeDot={{ r: 6, fill: '#3b82f6', stroke: '#fff', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-blue-400" /> Resolution Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={DONUT_DATA}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {DONUT_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Map className="w-5 h-5 text-blue-400" /> Interactive Threat Map (India)
          </CardTitle>
        </CardHeader>
        <CardContent className="relative h-[600px] flex items-center justify-center bg-black/20 rounded-xl m-4 border border-white/5 overflow-hidden">
          <svg viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg" className="w-full h-full max-h-[500px]">
            {/* Simplified India outline */}
            <path d="M300,60 L350,40 L430,60 L500,120 L560,200 L620,320 L640,420 L600,520 L560,600 L500,680 L440,740 L400,760 L360,740 L310,700 L260,640 L220,560 L180,460 L160,380 L180,280 L220,180 L260,110 Z"
              fill="rgba(59,130,246,0.05)" stroke="rgba(59,130,246,0.3)" strokeWidth="2" />
            
            {HOTSPOTS.map((h, i) => (
              <g key={i}
                onMouseEnter={e => setTooltip({ visible: true, text: `${h.city}: ${h.cases} Cases`, x: e.clientX, y: e.clientY })}
                onMouseLeave={() => setTooltip({ visible: false })}
                className="cursor-pointer group"
              >
                <circle cx={h.cx} cy={h.cy} r={h.r * 2.5} fill={h.color} opacity="0.15">
                  <animate attributeName="r" values={`${h.r};${h.r * 3};${h.r}`} dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite" />
                </circle>
                <circle cx={h.cx} cy={h.cy} r={h.r} fill={h.color} className="group-hover:scale-125 transition-transform origin-center" style={{ transformOrigin: `${h.cx}px ${h.cy}px` }} />
              </g>
            ))}
          </svg>

          {tooltip.visible && (
            <div 
              className="fixed z-50 px-3 py-2 bg-black/90 border border-white/10 rounded-lg text-sm text-white shadow-xl pointer-events-none transform -translate-x-1/2 -translate-y-[150%]" 
              style={{ left: tooltip.x, top: tooltip.y }}
            >
              {tooltip.text}
              <div className="absolute w-2 h-2 bg-black/90 border-r border-b border-white/10 rotate-45 left-1/2 -bottom-1 -translate-x-1/2" />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
