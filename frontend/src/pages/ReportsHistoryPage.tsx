import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { AppContext } from '../context/AppContext';
import { ToastContext } from '../context/ToastContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  FolderOpen, Search, ArrowUpDown, Trash2, GitCompare, ShieldAlert, FileText, CheckCircle 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function ReportsHistoryPage() {
  const { reports, deleteReport } = useContext(AppContext);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [sortCol, setSortCol] = useState('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = reports
    .filter((r: any) => {
      const q = search.toLowerCase();
      return (
        (r.id.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)) &&
        (!filterLevel || r.riskLevel === filterLevel)
      );
    })
    .sort((a: any, b: any) => {
      let va = a[sortCol], vb = b[sortCol];
      if (sortCol === 'riskScore') { va = Number(va); vb = Number(vb); }
      return sortAsc ? (va < vb ? -1 : 1) : (va > vb ? -1 : 1);
    });

  const handleSort = (col: string) => {
    if (sortCol === col) setSortAsc(a => !a);
    else { setSortCol(col); setSortAsc(true); }
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 2) {
        showToast('You can only select up to 2 reports to compare.', 'error');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this report? This action cannot be undone.')) {
      deleteReport(id);
      setSelected(prev => prev.filter(x => x !== id));
      showToast('Report deleted successfully.', 'success');
    }
  };

  const handleCompare = () => {
    if (selected.length !== 2) return;
    navigate(`/compare/${selected[0]}/${selected[1]}`);
  };

  const getRiskColor = (level: string) => {
    if (level === 'CRITICAL') return 'text-red-400 bg-red-500/10 border-red-500/30';
    if (level === 'HIGH') return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
    if (level === 'MEDIUM') return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    return 'text-green-400 bg-green-500/10 border-green-500/30';
  };

  const SortIcon = ({ col }: { col: string }) => (
    <ArrowUpDown className={cn("inline w-3 h-3 ml-1", sortCol === col ? "opacity-100 text-indigo-400" : "opacity-40")} />
  );

  return (
    <PageContainer>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
        <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 mb-2">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-white mb-1 flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 rounded-xl border border-indigo-400/30 shadow-[0_0_15px_rgba(99,102,241,0.3)]">
              <FolderOpen className="w-6 h-6 text-white" />
            </div>
            Report History
          </h2>
          <p className="text-slate-400 mt-2">Manage saved security scans and run historical comparisons.</p>
        </div>
      </div>

      <Card className="border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-2xl relative">
        <CardContent className="p-4 md:p-6 space-y-6">
          
          <div className="flex flex-col md:flex-row gap-4">
             <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <Input 
                type="text" 
                placeholder="Search by Report ID or Name..." 
                value={search} 
                onChange={e => setSearch(e.target.value)}
                className="pl-9 bg-black/40 border-white/10 text-slate-200"
              />
            </div>
            <select 
              value={filterLevel} 
              onChange={e => setFilterLevel(e.target.value)}
              className="h-10 rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 md:w-48 appearance-none"
            >
              <option value="" className="bg-slate-900">All Risk Levels</option>
              {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(l => (
                <option key={l} value={l} className="bg-slate-900">{l}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/20">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-white/5 text-slate-400 border-b border-white/10">
                <tr>
                  <th className="px-4 py-4 w-12 text-center">Compare</th>
                  {[
                    ['id', 'Report ID'],
                    ['name', 'Scan Name'],
                    ['date', 'Date Generated'],
                    ['riskScore', 'Score'],
                    ['riskLevel', 'Severity'],
                    ['status', 'Status']
                  ].map(([col, label]) => (
                    <th 
                      key={col} 
                      onClick={() => handleSort(col)} 
                      className="px-4 py-4 font-bold uppercase tracking-widest text-xs cursor-pointer hover:text-white transition-colors select-none"
                    >
                      {label} <SortIcon col={col} />
                    </th>
                  ))}
                  <th className="px-4 py-4 font-bold uppercase tracking-widest text-xs text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText className="w-8 h-8 opacity-30 mb-2" />
                        No reports found matching your criteria.
                      </div>
                    </td>
                  </tr>
                )}
                {filtered.map((r: any) => {
                  const isSelected = selected.includes(r.id);
                  return (
                    <tr 
                      key={r.id} 
                      className={cn(
                        "hover:bg-white/5 transition-colors cursor-pointer group",
                        isSelected && "bg-indigo-500/10 hover:bg-indigo-500/20"
                      )}
                      onClick={() => toggleSelect(r.id)}
                    >
                      <td className="px-4 py-4 text-center">
                        <div className={cn(
                          "w-5 h-5 rounded flex items-center justify-center border mx-auto transition-colors",
                          isSelected ? "bg-indigo-500 border-indigo-500 text-white" : "border-slate-600 bg-black/40 group-hover:border-indigo-400"
                        )}>
                          {isSelected && <CheckCircle className="w-3 h-3" />}
                        </div>
                      </td>
                      <td className="px-4 py-4 font-mono text-indigo-400 font-bold">{r.id}</td>
                      <td className="px-4 py-4 font-bold text-white">{r.name}</td>
                      <td className="px-4 py-4 text-slate-400">{r.date}</td>
                      <td className="px-4 py-4">
                        <span className={cn(
                          "font-black text-lg",
                          r.riskScore >= 80 ? 'text-red-500' : r.riskScore >= 50 ? 'text-orange-500' : 'text-green-500'
                        )}>{r.riskScore}</span><span className="text-slate-500 text-xs font-bold">/100</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold tracking-wider border uppercase", getRiskColor(r.riskLevel))}>
                          {r.riskLevel}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-300">{r.status}</td>
                      <td className="px-4 py-4 text-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={(e) => handleDelete(r.id, e)}
                          className="h-8 w-8 text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Floating Compare Action Bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 bg-slate-900 border border-white/10 p-4 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] backdrop-blur-xl"
          >
            <div className="flex items-center gap-3 mr-4">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                {selected.length}
              </div>
              <span className="text-slate-200 font-medium">Reports Selected</span>
            </div>
            
            <Button 
              onClick={handleCompare}
              disabled={selected.length !== 2}
              className={cn(
                "font-bold px-6 shadow-lg",
                selected.length === 2 
                  ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/25" 
                  : "bg-slate-800 text-slate-500"
              )}
            >
              <GitCompare className="w-4 h-4 mr-2" /> Compare Analysis
            </Button>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </PageContainer>
  );
}
