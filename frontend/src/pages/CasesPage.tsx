import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { PageContainer } from '@/components/layout/PageContainer';
import { ToastContext } from '../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FolderOpen, Download, Search, ArrowUpDown, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

const SEV_COLOR: Record<string, string> = { 
  'CRITICAL': 'text-red-400 bg-red-500/10 border-red-500/30', 
  'HIGH RISK': 'text-orange-400 bg-orange-500/10 border-orange-500/30', 
  'MEDIUM': 'text-blue-400 bg-blue-500/10 border-blue-500/30' 
};

export default function CasesPage() {
  const { cases } = useContext(AppContext);
  const { showToast } = useContext(ToastContext);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [sortCol, setSortCol] = useState('date');
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = cases
    .filter((c: any) => {
      const q = search.toLowerCase();
      return (
        (c.id.toLowerCase().includes(q) || c.type.toLowerCase().includes(q)) &&
        (!filterType   || c.type   === filterType) &&
        (!filterStatus || c.status === filterStatus)
      );
    })
    .sort((a: any, b: any) => {
      let va = a[sortCol], vb = b[sortCol];
      if (sortCol === 'loss') { va = Number(va); vb = Number(vb); }
      return sortAsc ? (va < vb ? -1 : 1) : (va > vb ? -1 : 1);
    });

  const handleSort = (col: string) => {
    if (sortCol === col) setSortAsc(a => !a);
    else { setSortCol(col); setSortAsc(true); }
  };

  const exportCSV = () => {
    const header = ['Case ID', 'Type', 'Severity', 'Status', 'Date', 'Loss (₹)'];
    const rows = cases.map((c: any) => [c.id, c.type, c.severity, c.status, c.date, c.loss]);
    const csv = [header, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a = document.createElement('a'); 
    a.href = url; 
    a.download = 'cybersense_cases.csv'; 
    a.click();
    showToast('Export downloaded successfully', 'success');
  };

  const SortIcon = ({ col }: { col: string }) => (
    <ArrowUpDown className={cn("inline w-3 h-3 ml-1", sortCol === col ? "opacity-100 text-blue-400" : "opacity-40")} />
  );

  return (
    <PageContainer>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Case Files Database</h2>
          <p className="text-gray-400">Search, filter, and manage all reported incidents.</p>
        </div>
        <Button variant="outline" onClick={exportCSV} className="shrink-0 w-full md:w-auto text-blue-400 border-blue-500/30 hover:bg-blue-500/10">
          <Download className="w-4 h-4 mr-2" /> Export CSV
        </Button>
      </div>

      <Card className="border-white/10 bg-black/40 backdrop-blur-md">
        <CardContent className="p-4 md:p-6 space-y-6">
          
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input 
                type="text" 
                placeholder="Search by Case ID or keyword..." 
                value={search} 
                onChange={e => setSearch(e.target.value)}
                className="pl-9 bg-black/50 border-white/10"
              />
            </div>
            <select 
              value={filterType} 
              onChange={e => setFilterType(e.target.value)}
              className="h-10 rounded-md border border-white/10 bg-black/50 px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors md:w-48 appearance-none"
            >
              <option value="" className="bg-gray-900">All Crime Types</option>
              {['Phishing','Account Hack','Financial Fraud','Malware','Harassment','Identity Theft'].map(t => (
                <option key={t} value={t} className="bg-gray-900">{t}</option>
              ))}
            </select>
            <select 
              value={filterStatus} 
              onChange={e => setFilterStatus(e.target.value)}
              className="h-10 rounded-md border border-white/10 bg-black/50 px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors md:w-48 appearance-none"
            >
              <option value="" className="bg-gray-900">All Statuses</option>
              {['Under Review','Investigating','Resolved'].map(s => (
                <option key={s} value={s} className="bg-gray-900">{s}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-white/5 text-gray-400">
                <tr>
                  {[
                    ['id','Case ID'],
                    ['type','Type'],
                    ['severity','Severity'],
                    ['status','Status'],
                    ['date','Date Filed'],
                    ['loss','Loss']
                  ].map(([col, label]) => (
                    <th 
                      key={col} 
                      onClick={() => handleSort(col)} 
                      className="px-4 py-3 font-medium cursor-pointer hover:text-gray-200 transition-colors select-none"
                    >
                      {label} <SortIcon col={col} />
                    </th>
                  ))}
                  <th className="px-4 py-3 font-medium text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-gray-300">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FolderOpen className="w-8 h-8 opacity-50" />
                        No cases found matching your criteria.
                      </div>
                    </td>
                  </tr>
                )}
                {filtered.map((c: any) => (
                  <tr key={c.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-4 py-3 font-mono text-blue-400 font-medium">{c.id}</td>
                    <td className="px-4 py-3 font-medium text-white">{c.type}</td>
                    <td className="px-4 py-3">
                      <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold tracking-wider border", SEV_COLOR[c.severity] || 'text-gray-400 bg-gray-500/10 border-gray-500/30')}>
                        {c.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2">
                        <span className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          c.status === 'Resolved' ? "bg-green-500" :
                          c.status === 'Investigating' ? "bg-blue-500" : "bg-orange-500 animate-pulse"
                        )} />
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400">{c.date}</td>
                    <td className="px-4 py-3">₹{Number(c.loss).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-center">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
