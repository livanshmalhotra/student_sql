import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Network, Database, Link as LinkIcon, Key, HelpCircle } from 'lucide-react';
import { ThemeContext } from '../App';

export default function SchemaVisualizer() {
  const { theme } = useContext(ThemeContext);
  const [schema, setSchema] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hoveredTable, setHoveredTable] = useState(null);
  const [activeRelation, setActiveRelation] = useState(null);

  useEffect(() => {
    axios.get('/api/sql/schema')
      .then(res => {
        setSchema(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching database schema', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-oracle-brand border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-slate-500 font-semibold tracking-wider uppercase">Compiling ER Diagram Model...</span>
        </div>
      </div>
    );
  }

  if (!schema) return <div className="text-center py-10">Failed to render schema visualizer</div>;

  const getRelationsForTable = (tableName) => {
    return schema.relationships.filter(r => r.from === tableName || r.to === tableName);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <span className="text-oracle-brand font-bold text-xs uppercase tracking-widest">Database Modeling Suite</span>
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
          <Network className="w-8 h-8 text-oracle-brand" />
          Interactive ER Schema Visualizer
        </h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Explore database schemas, table metadata details, primary/foreign constraints and mathematical cardinalities.</p>
      </div>

      {/* Relationship highlight banner */}
      {activeRelation && (
        <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/25 text-orange-400 text-xs font-semibold flex items-center gap-2 animate-pulse">
          <LinkIcon className="w-4.5 h-4.5 flex-shrink-0" />
          <span>Active Constraint Path: <code>{activeRelation.from}.{activeRelation.fromKey}</code> (Foreign Key) references <code>{activeRelation.to}.{activeRelation.toKey}</code> (Primary Key) [1-to-Many Cardinality]</span>
        </div>
      )}

      {/* ER Visual Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 relative items-start">
        {schema.tables.map(table => {
          const tableRelations = getRelationsForTable(table.name);
          const isHighlighted = hoveredTable === table.name;

          return (
            <div
              key={table.name}
              onMouseEnter={() => setHoveredTable(table.name)}
              onMouseLeave={() => { setHoveredTable(null); setActiveRelation(null); }}
              className={`rounded-2xl border transition-all duration-300 transform hover:-translate-y-1 ${
                theme === 'dark' 
                  ? 'bg-[#0f1524] border-oracle-borderDark hover:shadow-2xl hover:shadow-orange-500/5' 
                  : 'bg-white border-slate-200 hover:shadow-2xl hover:shadow-orange-500/5'
              } ${isHighlighted ? 'ring-2 ring-oracle-brand/40 scale-102 border-oracle-brand/40' : ''}`}
            >
              {/* Table header */}
              <div className="px-4 py-3 border-b border-inherit bg-slate-900/10 dark:bg-white/5 rounded-t-2xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-oracle-brand" />
                  <span className="font-extrabold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">{table.name}</span>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-semibold">{table.columns.length} Fields</span>
              </div>

              {/* Column list */}
              <div className="p-3 space-y-1.5 font-mono text-xs text-slate-400">
                {table.columns.map(col => {
                  const isPK = col.key === 'PK';
                  const isFK = col.key === 'FK';
                  const isUK = col.key === 'UK';

                  return (
                    <div 
                      key={col.name} 
                      className={`px-2.5 py-1 rounded-lg flex items-center justify-between cursor-pointer transition-all ${
                        isPK ? 'bg-orange-500/5 text-orange-400 font-bold' : isFK ? 'bg-blue-500/5 text-blue-400 font-semibold' : ''
                      }`}
                      onMouseEnter={() => {
                        if (isFK) {
                          const rel = schema.relationships.find(r => r.from === table.name && r.fromKey === col.name);
                          if (rel) setActiveRelation(rel);
                        } else if (isPK) {
                          const rel = schema.relationships.find(r => r.to === table.name && r.toKey === col.name);
                          if (rel) setActiveRelation(rel);
                        }
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        {isPK && <Key className="w-3.5 h-3.5 text-orange-500" />}
                        {isFK && <LinkIcon className="w-3.5 h-3.5 text-blue-500" />}
                        <span className="text-slate-800 dark:text-slate-200">{col.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-500 dark:text-slate-500">{col.type}</span>
                        {(isPK || isFK || isUK) && (
                          <span className={`px-1 rounded text-[8px] font-bold ${
                            isPK ? 'bg-orange-500/20 text-orange-400' : isFK ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'
                          }`}>
                            {col.key}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Logical ER Map card info */}
      <div className={`p-6 rounded-3xl border transition-all ${
        theme === 'dark' ? 'glass-card' : 'glass-card-light'
      }`}>
        <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-oracle-brand" />
          Cardinality & Relationship Index:
        </h3>
        <ul className="space-y-2 text-xs text-slate-400 leading-relaxed font-mono">
          <li>&bull; <strong className="text-slate-200">DEPARTMENTS (1) &mdash; (&infin;) STUDENTS:</strong> One department houses multiple students via <code>DEPT_ID</code> references.</li>
          <li>&bull; <strong className="text-slate-200">DEPARTMENTS (1) &mdash; (&infin;) TEACHERS:</strong> Faculty members belong to a department via <code>DEPT_ID</code>.</li>
          <li>&bull; <strong className="text-slate-200">DEPARTMENTS (1) &mdash; (&infin;) COURSES:</strong> Syllabi subjects map to academic streams.</li>
          <li>&bull; <strong className="text-slate-200">STUDENTS (1) &mdash; (&infin;) ATTENDANCE:</strong> Daily attendance rosters verify student class status.</li>
          <li>&bull; <strong className="text-slate-200">COURSES (1) &mdash; (&infin;) MARKS / ASSIGNMENTS:</strong> Academic exams and project works are allocated per syllabus course.</li>
        </ul>
      </div>
    </div>
  );
}
