import { PortalHeader, Overview, PortalFooter, usePortalNav } from './home.jsx';
 const { useState, useMemo, useEffect, useRef, useCallback } = React;
 const DATA_BASE_URL = './data';
 const PUBLIC_OMICS = window.LMDB_OMICS_CATALOG || { datasets: [], files: [], summary: {} };
 const publicOmicsForSpecies = (speciesId, omicsType) => (PUBLIC_OMICS.datasets || []).filter(dataset =>
 dataset.omicsType === omicsType && (dataset.speciesIds || []).includes(speciesId)
 );

 // ==================== Data export utilities ====================
 const downloadCSV = (data, filename) => {
 if (!data || data.length === 0) return;
 const headers = Object.keys(data[0]);
 const csvContent = [
 headers.join(','),...data.map(row => headers.map(h => {
 const val = row[h];
 if (typeof val === 'string' && (val.includes(',') || val.includes('"') || val.includes('\n'))) {
 return `"${val.replace(/"/g, '""')}"`;
 }
 return val?? '';
 }).join(','))
 ].join('\n');
 const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
 const link = document.createElement('a');
 link.href = URL.createObjectURL(blob);
 link.download = filename;
 document.body.appendChild(link);
 link.click();
 document.body.removeChild(link);
 };

 const downloadJSON = (data, filename) => {
 const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
 const link = document.createElement('a');
 link.href = URL.createObjectURL(blob);
 link.download = filename;
 document.body.appendChild(link);
 link.click();
 document.body.removeChild(link);
 };

 const downloadTSV = (data, filename) => {
 if (!data || data.length === 0) return;
 const headers = Object.keys(data[0]);
 const tsvContent = [
 headers.join('\t'),...data.map(row => headers.map(h => row[h]?? '').join('\t'))
 ].join('\n');
 const blob = new Blob([tsvContent], { type: 'text/tab-separated-values' });
 const link = document.createElement('a');
 link.href = URL.createObjectURL(blob);
 link.download = filename;
 document.body.appendChild(link);
 link.click();
 document.body.removeChild(link);
 };

 // ==================== DownloadButton component ====================
 const DownloadButtons = ({ data, filename, formats = ['csv', 'json'] }) => {
 if (!data || data.length === 0) return null;
 if (/^(heterosis_|ploidy_|coexpression_|floral_)/.test(filename)) return <span className="text-xs text-amber-900">Example data · export disabled</span>;
 return (
 <div className="flex items-center gap-2 flex-wrap">
 <span className="text-gray-700 text-xs">Export:</span>
 {formats.includes('csv') && (
 <button onClick={() => downloadCSV(data, `${filename}.csv`)} className="download-btn px-3 py-1.5 rounded-lg bg-white text-gray-800 text-xs hover:bg-white flex items-center gap-1.5">
 <Icon name="file-spreadsheet" size={12} />CSV
 </button>
 )}
 {formats.includes('json') && (
 <button onClick={() => downloadJSON(data, `${filename}.json`)} className="download-btn px-3 py-1.5 rounded-lg bg-white text-gray-800 text-xs hover:bg-white flex items-center gap-1.5">
 <Icon name="file-json" size={12} />JSON
 </button>
 )}
 {formats.includes('tsv') && (
 <button onClick={() => downloadTSV(data, `${filename}.tsv`)} className="download-btn px-3 py-1.5 rounded-lg bg-white text-gray-800 text-xs hover:bg-white flex items-center gap-1.5">
 <Icon name="file-text" size={12} />TSV
 </button>
 )}
 </div>
 );
 };

 // ==================== Bar chart component ====================
 const BarChart = ({ data, labels, title, colors, horizontal = false }) => {
 const chartRef = useRef(null);
 const chartInstance = useRef(null);

 useEffect(() => {
 if (!chartRef.current ||!data || data.length === 0) return;

 if (chartInstance.current) {
 chartInstance.current.destroy();
 }

 const ctx = chartRef.current.getContext('2d');
 chartInstance.current = new Chart(ctx, {
 type: 'bar',
 data: {
 labels: labels,
 datasets: Array.isArray(data[0])? data.map((d, i) => ({
 label: d.label || `Dataset ${i+1}`,
 data: d.values || d,
 backgroundColor: colors?.[i] || `rgba(52, 211, 153, ${0.6 - i * 0.15})`,
 borderColor: colors?.[i]?.replace('0.6', '1') || 'rgba(52, 211, 153, 1)',
 borderWidth: 1,
 borderRadius: 4,
 })): [{
 label: title || 'Values',
 data: data,
 backgroundColor: colors || 'rgba(52, 211, 153, 0.6)',
 borderColor: 'rgba(52, 211, 153, 1)',
 borderWidth: 1,
 borderRadius: 4,
 }]
 },
 options: {
 indexAxis: horizontal? 'y': 'x',
 responsive: true,
 maintainAspectRatio: false,
 plugins: {
 legend: { display: Array.isArray(data[0]), labels: { color: '#374151' } },
 title: { display:!!title, text: title, color: '#1f2937', font: { size: 14 } }
 },
 scales: {
 x: { grid: { color: 'rgba(52, 211, 153, 0.1)' }, ticks: { color: '#374151' } },
 y: { grid: { color: 'rgba(52, 211, 153, 0.1)' }, ticks: { color: '#374151' } }
 }
 }
 });

 return () => { if (chartInstance.current) chartInstance.current.destroy(); };
 }, [data, labels, title, colors, horizontal]);

 return <canvas ref={chartRef} className="w-full h-full" />;
 };

 // ==================== Pie chart component ====================
 const PieChart = ({ data, labels, title, colors }) => {
 const chartRef = useRef(null);
 const chartInstance = useRef(null);

 useEffect(() => {
 if (!chartRef.current ||!data || data.length === 0) return;

 if (chartInstance.current) chartInstance.current.destroy();

 const defaultColors = ['rgba(52, 211, 153, 0.8)', 'rgba(234, 179, 8, 0.8)', 'rgba(249, 115, 22, 0.8)', 'rgba(168, 85, 247, 0.8)', 'rgba(59, 130, 246, 0.8)', 'rgba(239, 68, 68, 0.8)'];

 const ctx = chartRef.current.getContext('2d');
 chartInstance.current = new Chart(ctx, {
 type: 'doughnut',
 data: {
 labels: labels,
 datasets: [{
 data: data,
 backgroundColor: colors || defaultColors.slice(0, data.length),
 borderColor: 'rgba(6, 35, 28, 0.8)',
 borderWidth: 2
 }]
 },
 options: {
 responsive: true,
 maintainAspectRatio: false,
 plugins: {
 legend: { position: 'right', labels: { color: '#374151', padding: 15 } },
 title: { display:!!title, text: title, color: '#1f2937', font: { size: 14 } }
 }
 }
 });

 return () => { if (chartInstance.current) chartInstance.current.destroy(); };
 }, [data, labels, title, colors]);

 return <canvas ref={chartRef} className="w-full h-full" />;
 };

 // ==================== Line chart component ====================
 const LineChart = ({ datasets, labels, title }) => {
 const chartRef = useRef(null);
 const chartInstance = useRef(null);

 useEffect(() => {
 if (!chartRef.current ||!datasets || datasets.length === 0) return;

 if (chartInstance.current) chartInstance.current.destroy();

 const colors = ['#34d399', '#fbbf24', '#f97316', '#a855f7', '#3b82f6', '#ef4444'];

 const ctx = chartRef.current.getContext('2d');
 chartInstance.current = new Chart(ctx, {
 type: 'line',
 data: {
 labels: labels,
 datasets: datasets.map((ds, i) => ({
 label: ds.label,
 data: ds.data,
 borderColor: colors[i % colors.length],
 backgroundColor: colors[i % colors.length] + '20',
 fill: true,
 tension: 0.3,
 pointRadius: 4,
 pointHoverRadius: 6
 }))
 },
 options: {
 responsive: true,
 maintainAspectRatio: false,
 plugins: {
 legend: { labels: { color: '#374151' } },
 title: { display:!!title, text: title, color: '#1f2937', font: { size: 14 } }
 },
 scales: {
 x: { grid: { color: 'rgba(52, 211, 153, 0.1)' }, ticks: { color: '#374151' } },
 y: { grid: { color: 'rgba(52, 211, 153, 0.1)' }, ticks: { color: '#374151' } }
 }
 }
 });

 return () => { if (chartInstance.current) chartInstance.current.destroy(); };
 }, [datasets, labels, title]);

 return <canvas ref={chartRef} className="w-full h-full" />;
 };

 // ==================== Data storage path configuration ====================
 const DATA_STORAGE_PATHS = {
 genome: {
 path: './data/genome/',
 files: ['{species}_genome.fasta.gz', '{species}_annotation.gff3.gz', '{species}_cds.fasta.gz', '{species}_protein.fasta.gz'],
 description: 'Genome sequences, annotations, CDS, and protein sequences'
 },
 expression: {
 path: './data/expression/',
 files: ['{species}_tpm_matrix.csv', '{species}_fpkm_matrix.csv', '{species}_counts.csv'],
 description: 'Gene expression matrices (TPM/FPKM/Counts)'
 },
 variation: {
 path: './data/variation/',
 files: ['{species}_snps.vcf.gz', '{species}_indels.vcf.gz', '{species}_sv.vcf.gz'],
 description: 'SNP, InDel, and structural-variant data'
 },
 functional: {
 path: './data/functional/',
 files: ['go_annotation.json', 'kegg_annotation.json', 'interpro_annotation.json'],
 description: 'GO, KEGG, and InterPro functional annotations'
 },
 comparative: {
 path: './data/comparative/',
 files: ['ortholog_groups.json', 'synteny_blocks.json', 'collinearity.txt'],
 description: 'Ortholog and synteny analysis results'
 }
 };

 // Icon components using Lucide
 const iconIndex = new Map(Object.entries(lucide.icons).map(([name, value]) => [name.toLowerCase(), value]));
 const Icon = ({ name, className = "", size = 20, style }) => {
   const icon = iconIndex.get(String(name).replace(/-/g, '').toLowerCase()) || lucide.icons.Box;
   const [,attrs,children] = icon;
   return <svg aria-hidden="true" viewBox={attrs.viewBox} width={size} height={size}
     fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
     style={style} className={'lm-icon ' + className}>
     {children.map(([tag, props], key) => React.createElement(tag, {...props,key}))}
   </svg>;
 };

 // ==================== Species configuration ====================
 const speciesConfig = {
 chinense: { id: 'chinense', name: 'L. chinense', fullName: 'Liriodendron chinense', commonName: 'Liriodendron chinense', prefix: 'Lchi', color: '#22C55E', bgColor: 'bg-green-500', textColor: 'text-gray-800' },
 tulipifera: { id: 'tulipifera', name: 'L. tulipifera', fullName: 'Liriodendron tulipifera', commonName: 'Liriodendron tulipifera', prefix: 'Ltul', color: '#EAB308', bgColor: 'bg-yellow-500', textColor: 'text-gray-800' },
 hybrid_2x: { id: 'hybrid_2x', name: 'L. × sino. (2x)', fullName: 'Liriodendron × sinoamericanum (2x)', commonName: 'Hybrid Liriodendron(diploid)', prefix: 'Lhyb2', color: '#F97316', bgColor: 'bg-orange-500', textColor: 'text-gray-800' },
 hybrid_4x: { id: 'hybrid_4x', name: 'L. × sino. (4x)', fullName: 'Liriodendron × sinoamericanum (4x)', commonName: 'Hybrid Liriodendron(tetraploid)', prefix: 'Lhyb4', color: '#A855F7', bgColor: 'bg-purple-500', textColor: 'text-gray-800' }
 };

 // ==================== Species selector component ====================
 function SpeciesSelector({ selectedSpecies, onSelect, label = "Select Species" }) {
 return (
 <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-white border border-emerald-700/30 rounded-xl">
 <span className="text-gray-800 text-sm">{label}:</span>
 <div className="flex flex-wrap gap-1">
 {Object.values(speciesConfig).map(species => (
 <button
 key={species.id}
 onClick={() => onSelect(species.id)}
 className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
 selectedSpecies === species.id? `${species.bgColor} text-gray-800 shadow-lg`: 'bg-white text-gray-800 hover:bg-emerald-700/50'
 }`}
 >
 {species.name}
 </button>
 ))}
 </div>
 </div>
 );
 }

 // ==================== Analysis tool data (replaceable with real data files) ====================

 // Gene expression data - four species
 const geneExpressionDataBySpecies = {
 chinense: {
 genes: [
 { id: 'Lchi00001', name: 'Lchi00001', annotation: 'AP2/ERFtranscription factors', family: 'AP2/ERF' },
 { id: 'Lchi00025', name: 'Lchi00025', annotation: 'TPSterpene synthases', family: 'TPS' },
 { id: 'Lchi00089', name: 'Lchi00089', annotation: 'MYBtranscription factors', family: 'R2R3-MYB' },
 { id: 'Lchi00156', name: 'Lchi00156', annotation: 'NACtranscription factors', family: 'NAC' },
 { id: 'Lchi00234', name: 'Lchi00234', annotation: 'MADS-boxtranscription factors', family: 'MADS-box' },
 { id: 'Lchi00312', name: 'Lchi00312', annotation: 'cytokinin oxidase', family: 'CKX' },
 { id: 'Lchi00456', name: 'Lchi00456', annotation: 'TPSterpene synthases', family: 'TPS' },
 { id: 'Lchi00567', name: 'Lchi00567', annotation: 'Heat shock protein HSP70', family: 'HSP' },
 { id: 'Lchi00678', name: 'Lchi00678', annotation: 'Peroxidase POD', family: 'POD' },
 { id: 'Lchi00789', name: 'Lchi00789', annotation: 'Superoxide dismutase SOD', family: 'SOD' },
 { id: 'Lchi00890', name: 'Lchi00890', annotation: 'WRKYtranscription factors', family: 'WRKY' },
 { id: 'Lchi00912', name: 'Lchi00912', annotation: 'bHLHtranscription factors', family: 'bHLH' },
 ],
 tissues: ['Leaf', 'Stem', 'Root', 'Flower', 'Bud', 'Xylem', 'Phloem', 'Bark'],
 expression: {
 'Lchi00001': [45.2, 23.1, 12.4, 89.3, 67.2, 15.6, 18.9, 21.3],
 'Lchi00025': [78.5, 12.3, 5.6, 156.7, 34.2, 8.9, 10.2, 7.8],
 'Lchi00089': [123.4, 45.6, 23.1, 234.5, 156.7, 34.5, 45.6, 56.7],
 'Lchi00156': [34.5, 67.8, 89.2, 12.3, 45.6, 78.9, 56.7, 67.8],
 'Lchi00234': [12.3, 8.9, 5.6, 345.6, 23.4, 6.7, 7.8, 9.0],
 'Lchi00312': [56.7, 78.9, 123.4, 34.5, 89.0, 45.6, 67.8, 78.9],
 'Lchi00456': [89.0, 23.4, 12.3, 178.9, 56.7, 15.6, 18.9, 14.5],
 'Lchi00567': [145.6, 167.8, 134.5, 89.0, 178.9, 156.7, 145.6, 167.8],
 'Lchi00678': [67.8, 89.0, 156.7, 45.6, 78.9, 123.4, 134.5, 145.6],
 'Lchi00789': [89.0, 78.9, 167.8, 56.7, 67.8, 145.6, 156.7, 134.5],
 'Lchi00890': [34.5, 45.6, 56.7, 23.4, 67.8, 78.9, 45.6, 56.7],
 'Lchi00912': [78.9, 56.7, 45.6, 167.8, 89.0, 34.5, 45.6, 67.8],
 }
 },
 tulipifera: {
 genes: [
 { id: 'Ltul00001', name: 'Ltul00001', annotation: 'AP2/ERFtranscription factors', family: 'AP2/ERF' },
 { id: 'Ltul00028', name: 'Ltul00028', annotation: 'TPSterpene synthases', family: 'TPS' },
 { id: 'Ltul00092', name: 'Ltul00092', annotation: 'MYBtranscription factors', family: 'R2R3-MYB' },
 { id: 'Ltul00159', name: 'Ltul00159', annotation: 'NACtranscription factors', family: 'NAC' },
 { id: 'Ltul00238', name: 'Ltul00238', annotation: 'MADS-boxtranscription factors', family: 'MADS-box' },
 { id: 'Ltul00315', name: 'Ltul00315', annotation: 'cytokinin oxidase', family: 'CKX' },
 ],
 tissues: ['Leaf', 'Stem', 'Root', 'Flower', 'Bud', 'Xylem', 'Phloem', 'Bark'],
 expression: {
 'Ltul00001': [52.3, 28.4, 15.6, 95.2, 72.1, 18.9, 22.3, 25.6],
 'Ltul00028': [85.2, 15.6, 8.9, 168.4, 38.9, 12.3, 14.5, 10.2],
 'Ltul00092': [134.5, 52.3, 28.9, 245.6, 168.9, 39.8, 52.1, 63.4],
 'Ltul00159': [39.8, 72.3, 95.6, 15.6, 52.3, 85.2, 63.4, 74.5],
 'Ltul00238': [15.6, 12.3, 8.9, 358.9, 28.7, 9.8, 10.2, 12.3],
 'Ltul00315': [63.4, 85.2, 134.5, 39.8, 95.6, 52.3, 74.5, 85.6],
 }
 },
 hybrid_2x: {
 genes: [
 { id: 'Lhyb2_00001', name: 'Lhyb2_00001', annotation: 'AP2/ERFtranscription factors', family: 'AP2/ERF' },
 { id: 'Lhyb2_00025', name: 'Lhyb2_00025', annotation: 'TPSterpene synthases', family: 'TPS' },
 { id: 'Lhyb2_00089', name: 'Lhyb2_00089', annotation: 'MYBtranscription factors', family: 'R2R3-MYB' },
 { id: 'Lhyb2_00156', name: 'Lhyb2_00156', annotation: 'NACtranscription factors', family: 'NAC' },
 { id: 'Lhyb2_00234', name: 'Lhyb2_00234', annotation: 'MADS-boxtranscription factors', family: 'MADS-box' },
 { id: 'Lhyb2_00312', name: 'Lhyb2_00312', annotation: 'cytokinin oxidase', family: 'CKX' },
 ],
 tissues: ['Leaf', 'Stem', 'Root', 'Flower', 'Bud', 'Xylem', 'Phloem', 'Bark'],
 expression: {
 'Lhyb2_00001': [58.9, 32.5, 18.9, 112.4, 85.6, 22.3, 26.7, 29.8],
 'Lhyb2_00025': [98.7, 19.8, 12.3, 198.5, 45.6, 15.6, 18.2, 13.5],
 'Lhyb2_00089': [156.8, 62.3, 35.6, 289.4, 198.5, 47.8, 62.5, 75.6],
 'Lhyb2_00156': [47.8, 85.6, 112.4, 19.8, 62.3, 98.7, 75.6, 88.9],
 'Lhyb2_00234': [19.8, 15.6, 12.3, 423.5, 35.6, 12.5, 14.5, 16.8],
 'Lhyb2_00312': [75.6, 98.7, 156.8, 47.8, 112.4, 62.3, 88.9, 102.3],
 }
 },
 hybrid_4x: {
 genes: [
 { id: 'Lhyb4_00001', name: 'Lhyb4_00001', annotation: 'AP2/ERFtranscription factors', family: 'AP2/ERF' },
 { id: 'Lhyb4_00025', name: 'Lhyb4_00025', annotation: 'TPSterpene synthases', family: 'TPS' },
 { id: 'Lhyb4_00089', name: 'Lhyb4_00089', annotation: 'MYBtranscription factors', family: 'R2R3-MYB' },
 { id: 'Lhyb4_00156', name: 'Lhyb4_00156', annotation: 'NACtranscription factors', family: 'NAC' },
 { id: 'Lhyb4_00234', name: 'Lhyb4_00234', annotation: 'MADS-boxtranscription factors', family: 'MADS-box' },
 { id: 'Lhyb4_00312', name: 'Lhyb4_00312', annotation: 'cytokinin oxidase', family: 'CKX' },
 ],
 tissues: ['Leaf', 'Stem', 'Root', 'Flower', 'Bud', 'Xylem', 'Phloem', 'Bark'],
 expression: {
 'Lhyb4_00001': [72.5, 42.3, 25.6, 145.6, 105.8, 28.9, 34.5, 38.9],
 'Lhyb4_00025': [125.6, 26.7, 16.8, 258.9, 58.9, 21.2, 24.5, 18.9],
 'Lhyb4_00089': [198.5, 78.9, 45.6, 365.8, 258.9, 62.3, 81.5, 98.7],
 'Lhyb4_00156': [62.3, 105.8, 145.6, 26.7, 78.9, 125.6, 98.7, 115.6],
 'Lhyb4_00234': [26.7, 21.2, 16.8, 545.6, 45.6, 16.5, 19.2, 22.5],
 'Lhyb4_00312': [98.7, 125.6, 198.5, 62.3, 145.6, 78.9, 115.6, 132.5],
 }
 }
 };

 // SNP data - four species
 const snpDataBySpecies = {
 chinense: [
 { id: 'SNP_Chr01_1234567', chr: 'Chr01', pos: 1234567, ref: 'A', alt: 'G', gene: 'Lchi00001', effect: 'missense', maf: 0.23, annotation: 'AP2/ERFtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr01_2345678', chr: 'Chr01', pos: 2345678, ref: 'C', alt: 'T', gene: 'Lchi00025', effect: 'synonymous', maf: 0.15, annotation: 'TPSsynonymous gene variants' },
 { id: 'SNP_Chr02_3456789', chr: 'Chr02', pos: 3456789, ref: 'G', alt: 'A', gene: 'Lchi00089', effect: 'intron', maf: 0.34, annotation: 'MYBtranscription factor intron variants' },
 { id: 'SNP_Chr02_4567890', chr: 'Chr02', pos: 4567890, ref: 'T', alt: 'C', gene: 'Lchi00156', effect: 'missense', maf: 0.08, annotation: 'NACtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr03_5678901', chr: 'Chr03', pos: 5678901, ref: 'A', alt: 'T', gene: 'Lchi00234', effect: 'upstream', maf: 0.45, annotation: 'MADS-boxpromoter-region variants' },
 { id: 'SNP_Chr03_6789012', chr: 'Chr03', pos: 6789012, ref: 'C', alt: 'G', gene: 'Lchi00312', effect: 'missense', maf: 0.12, annotation: 'CKX nonsynonymous variant' },
 { id: 'SNP_Chr04_7890123', chr: 'Chr04', pos: 7890123, ref: 'G', alt: 'T', gene: 'Lchi00456', effect: 'synonymous', maf: 0.28, annotation: 'TPS synonymous variant' },
 { id: 'SNP_Chr04_8901234', chr: 'Chr04', pos: 8901234, ref: 'T', alt: 'A', gene: 'Lchi00567', effect: 'downstream', maf: 0.19, annotation: 'HSP70 downstream-region variant' },
 { id: 'SNP_Chr05_9012345', chr: 'Chr05', pos: 9012345, ref: 'A', alt: 'C', gene: 'Lchi00678', effect: 'missense', maf: 0.31, annotation: 'POD nonsynonymous variant' },
 { id: 'SNP_Chr05_1012345', chr: 'Chr05', pos: 10123456, ref: 'G', alt: 'A', gene: 'Lchi00789', effect: 'intron', maf: 0.22, annotation: 'SOD intron variant' },
 ],
 tulipifera: [
 { id: 'SNP_Chr01_1134567', chr: 'Chr01', pos: 1134567, ref: 'G', alt: 'A', gene: 'Ltul00001', effect: 'missense', maf: 0.28, annotation: 'AP2/ERFtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr01_2245678', chr: 'Chr01', pos: 2245678, ref: 'T', alt: 'C', gene: 'Ltul00028', effect: 'synonymous', maf: 0.18, annotation: 'TPSsynonymous gene variants' },
 { id: 'SNP_Chr02_3356789', chr: 'Chr02', pos: 3356789, ref: 'A', alt: 'G', gene: 'Ltul00092', effect: 'intron', maf: 0.38, annotation: 'MYBtranscription factor intron variants' },
 { id: 'SNP_Chr02_4467890', chr: 'Chr02', pos: 4467890, ref: 'C', alt: 'T', gene: 'Ltul00159', effect: 'missense', maf: 0.11, annotation: 'NACtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr03_5578901', chr: 'Chr03', pos: 5578901, ref: 'T', alt: 'A', gene: 'Ltul00238', effect: 'upstream', maf: 0.42, annotation: 'MADS-boxpromoter-region variants' },
 ],
 hybrid_2x: [
 { id: 'SNP_Chr01_1334567', chr: 'Chr01', pos: 1334567, ref: 'A', alt: 'C', gene: 'Lhyb2_00001', effect: 'missense', maf: 0.31, annotation: 'AP2/ERFtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr01_2445678', chr: 'Chr01', pos: 2445678, ref: 'G', alt: 'A', gene: 'Lhyb2_00025', effect: 'synonymous', maf: 0.21, annotation: 'TPSsynonymous gene variants' },
 { id: 'SNP_Chr02_3556789', chr: 'Chr02', pos: 3556789, ref: 'C', alt: 'T', gene: 'Lhyb2_00089', effect: 'intron', maf: 0.41, annotation: 'MYBtranscription factor intron variants' },
 { id: 'SNP_Chr02_4667890', chr: 'Chr02', pos: 4667890, ref: 'A', alt: 'G', gene: 'Lhyb2_00156', effect: 'missense', maf: 0.14, annotation: 'NACtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr03_5778901', chr: 'Chr03', pos: 5778901, ref: 'G', alt: 'C', gene: 'Lhyb2_00234', effect: 'upstream', maf: 0.48, annotation: 'MADS-boxpromoter-region variants' },
 ],
 hybrid_4x: [
 { id: 'SNP_Chr01_1434567', chr: 'Chr01', pos: 1434567, ref: 'T', alt: 'C', gene: 'Lhyb4_00001', effect: 'missense', maf: 0.35, annotation: 'AP2/ERFtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr01_2545678', chr: 'Chr01', pos: 2545678, ref: 'A', alt: 'G', gene: 'Lhyb4_00025', effect: 'synonymous', maf: 0.24, annotation: 'TPSsynonymous gene variants' },
 { id: 'SNP_Chr02_3656789', chr: 'Chr02', pos: 3656789, ref: 'G', alt: 'A', gene: 'Lhyb4_00089', effect: 'intron', maf: 0.45, annotation: 'MYBtranscription factor intron variants' },
 { id: 'SNP_Chr02_4767890', chr: 'Chr02', pos: 4767890, ref: 'C', alt: 'T', gene: 'Lhyb4_00156', effect: 'missense', maf: 0.17, annotation: 'NACtranscription factor nonsynonymous variants' },
 { id: 'SNP_Chr03_5878901', chr: 'Chr03', pos: 5878901, ref: 'A', alt: 'G', gene: 'Lhyb4_00234', effect: 'upstream', maf: 0.52, annotation: 'MADS-boxpromoter-region variants' },
 ]
 };

 // miRNA data - four species
 const mirnaDataBySpecies = {
 chinense: [
 { id: 'lch-miR156a', sequence: 'UGACAGAAGAGAGUGAGCAC', family: 'miR156', targets: ['Lchi00234', 'Lchi00312', 'Lchi00456'], targetGenes: ['SPL2', 'SPL6', 'SPL9'], function: 'regulates developmental transitions and floral development', expression: { leaf: 156.7, stem: 89.0, root: 45.6, flower: 234.5 } },
 { id: 'lch-miR159a', sequence: 'UUUGGAUUGAAGGGAGCUCUA', family: 'miR159', targets: ['Lchi00089', 'Lchi00890'], targetGenes: ['MYB33', 'MYB65'], function: 'regulates stamen development and seed germination', expression: { leaf: 78.9, stem: 123.4, root: 67.8, flower: 345.6 } },
 { id: 'lch-miR160a', sequence: 'UGCCUGGCUCCCUGUAUGCCA', family: 'miR160', targets: ['Lchi00001', 'Lchi00156'], targetGenes: ['ARF10', 'ARF16', 'ARF17'], function: 'regulates auxin signaling and root development', expression: { leaf: 45.6, stem: 56.7, root: 267.8, flower: 34.5 } },
 { id: 'lch-miR164a', sequence: 'UGGAGAAGCAGGGCACGUGCA', family: 'miR164', targets: ['Lchi00156', 'Lchi00890'], targetGenes: ['NAC1', 'CUC1', 'CUC2'], function: 'regulates boundary formation and leaf development', expression: { leaf: 189.0, stem: 78.9, root: 56.7, flower: 145.6 } },
 { id: 'lch-miR166a', sequence: 'UCGGACCAGGCUUCAUUCCCC', family: 'miR166', targets: ['Lchi00912'], targetGenes: ['HD-ZIP III'], function: 'regulates shoot apical meristem and vascular development', expression: { leaf: 234.5, stem: 345.6, root: 123.4, flower: 89.0 } },
 { id: 'lch-miR167a', sequence: 'UGAAGCUGCCAGCAUGAUCUA', family: 'miR167', targets: ['Lchi00001'], targetGenes: ['ARF6', 'ARF8'], function: 'regulates flower development and fertility', expression: { leaf: 67.8, stem: 89.0, root: 45.6, flower: 456.7 } },
 { id: 'lch-miR172a', sequence: 'AGAAUCUUGAUGAUGCUGCAU', family: 'miR172', targets: ['Lchi00001', 'Lchi00234'], targetGenes: ['AP2', 'TOE1'], function: 'regulates flowering time and floral organ development', expression: { leaf: 123.4, stem: 56.7, root: 23.4, flower: 567.8 } },
 { id: 'lch-miR319a', sequence: 'UUGGACUGAAGGGAGCUCCCU', family: 'miR319', targets: ['Lchi00089'], targetGenes: ['TCP2', 'TCP4'], function: 'regulates leaf morphology and senescence', expression: { leaf: 278.9, stem: 145.6, root: 34.5, flower: 89.0 } },
 { id: 'lch-miR396a', sequence: 'UUCCACAGCUUUCUUGAACUG', family: 'miR396', targets: ['Lchi00912'], targetGenes: ['GRF1', 'GRF3'], function: 'regulates cell proliferation and leaf development', expression: { leaf: 345.6, stem: 167.8, root: 78.9, flower: 123.4 } },
 { id: 'lch-miR408', sequence: 'AUGCACUGCCUCUUCCCUGGC', family: 'miR408', targets: ['Lchi00678', 'Lchi00789'], targetGenes: ['Plantacyanin', 'LAC'], function: 'regulates copper homeostasis and stress responses', expression: { leaf: 89.0, stem: 234.5, root: 156.7, flower: 67.8 } },
 ],
 tulipifera: [
 { id: 'ltu-miR156a', sequence: 'UGACAGAAGAGAGUGAGCAC', family: 'miR156', targets: ['Ltul00238', 'Ltul00315'], targetGenes: ['SPL2', 'SPL6'], function: 'regulates developmental transitions and floral development', expression: { leaf: 168.5, stem: 95.2, root: 52.3, flower: 248.9 } },
 { id: 'ltu-miR159a', sequence: 'UUUGGAUUGAAGGGAGCUCUA', family: 'miR159', targets: ['Ltul00092'], targetGenes: ['MYB33'], function: 'regulates stamen development and seed germination', expression: { leaf: 85.6, stem: 134.5, root: 74.5, flower: 365.8 } },
 { id: 'ltu-miR160a', sequence: 'UGCCUGGCUCCCUGUAUGCCA', family: 'miR160', targets: ['Ltul00001', 'Ltul00159'], targetGenes: ['ARF10', 'ARF16'], function: 'regulates auxin signaling and root development', expression: { leaf: 52.3, stem: 63.4, root: 285.6, flower: 39.8 } },
 { id: 'ltu-miR172a', sequence: 'AGAAUCUUGAUGAUGCUGCAU', family: 'miR172', targets: ['Ltul00001', 'Ltul00238'], targetGenes: ['AP2', 'TOE1'], function: 'regulates flowering time and floral organ development', expression: { leaf: 134.5, stem: 63.4, root: 28.7, flower: 589.5 } },
 ],
 hybrid_2x: [
 { id: 'lhy2-miR156a', sequence: 'UGACAGAAGAGAGUGAGCAC', family: 'miR156', targets: ['Lhyb2_00234', 'Lhyb2_00312'], targetGenes: ['SPL2', 'SPL6'], function: 'regulates developmental transitions and floral development', expression: { leaf: 185.6, stem: 105.8, root: 58.9, flower: 275.6 } },
 { id: 'lhy2-miR159a', sequence: 'UUUGGAUUGAAGGGAGCUCUA', family: 'miR159', targets: ['Lhyb2_00089'], targetGenes: ['MYB33'], function: 'regulates stamen development and seed germination', expression: { leaf: 95.6, stem: 148.9, root: 82.3, flower: 398.5 } },
 { id: 'lhy2-miR160a', sequence: 'UGCCUGGCUCCCUGUAUGCCA', family: 'miR160', targets: ['Lhyb2_00001', 'Lhyb2_00156'], targetGenes: ['ARF10', 'ARF16'], function: 'regulates auxin signaling and root development', expression: { leaf: 58.9, stem: 72.5, root: 312.3, flower: 45.6 } },
 { id: 'lhy2-miR172a', sequence: 'AGAAUCUUGAUGAUGCUGCAU', family: 'miR172', targets: ['Lhyb2_00001', 'Lhyb2_00234'], targetGenes: ['AP2', 'TOE1'], function: 'regulates flowering time and floral organ development', expression: { leaf: 148.9, stem: 72.5, root: 32.5, flower: 628.9 } },
 ],
 hybrid_4x: [
 { id: 'lhy4-miR156a', sequence: 'UGACAGAAGAGAGUGAGCAC', family: 'miR156', targets: ['Lhyb4_00234', 'Lhyb4_00312'], targetGenes: ['SPL2', 'SPL6'], function: 'regulates developmental transitions and floral development', expression: { leaf: 215.6, stem: 125.6, root: 72.5, flower: 325.6 } },
 { id: 'lhy4-miR159a', sequence: 'UUUGGAUUGAAGGGAGCUCUA', family: 'miR159', targets: ['Lhyb4_00089'], targetGenes: ['MYB33'], function: 'regulates stamen development and seed germination', expression: { leaf: 115.6, stem: 175.6, root: 98.7, flower: 465.8 } },
 { id: 'lhy4-miR160a', sequence: 'UGCCUGGCUCCCUGUAUGCCA', family: 'miR160', targets: ['Lhyb4_00001', 'Lhyb4_00156'], targetGenes: ['ARF10', 'ARF16'], function: 'regulates auxin signaling and root development', expression: { leaf: 72.5, stem: 88.9, root: 375.6, flower: 58.9 } },
 { id: 'lhy4-miR172a', sequence: 'AGAAUCUUGAUGAUGCUGCAU', family: 'miR172', targets: ['Lhyb4_00001', 'Lhyb4_00234'], targetGenes: ['AP2', 'TOE1'], function: 'regulates flowering time and floral organ development', expression: { leaf: 175.6, stem: 88.9, root: 42.3, flower: 725.6 } },
 ]
 };

 // Ortholog data - updated for four species
 const orthologData = [
 { lchiGene: 'Lchi00001', ltulGene: 'Ltul00001', lhyb2Gene: 'Lhyb2_00001', lhyb4Gene: 'Lhyb4_00001', annotation: 'AP2/ERFtranscription factors', identity: 95.6, evalue: '1e-180', alignLength: 456 },
 { lchiGene: 'Lchi00025', ltulGene: 'Ltul00028', lhyb2Gene: 'Lhyb2_00025', lhyb4Gene: 'Lhyb4_00025', annotation: 'TPSterpene synthases', identity: 92.3, evalue: '1e-165', alignLength: 523 },
 { lchiGene: 'Lchi00089', ltulGene: 'Ltul00092', lhyb2Gene: 'Lhyb2_00089', lhyb4Gene: 'Lhyb4_00089', annotation: 'MYBtranscription factors', identity: 89.7, evalue: '1e-142', alignLength: 312 },
 { lchiGene: 'Lchi00156', ltulGene: 'Ltul00159', lhyb2Gene: 'Lhyb2_00156', lhyb4Gene: 'Lhyb4_00156', annotation: 'NACtranscription factors', identity: 94.2, evalue: '1e-178', alignLength: 478 },
 { lchiGene: 'Lchi00234', ltulGene: 'Ltul00238', lhyb2Gene: 'Lhyb2_00234', lhyb4Gene: 'Lhyb4_00234', annotation: 'MADS-boxtranscription factors', identity: 97.1, evalue: '1e-195', alignLength: 389 },
 { lchiGene: 'Lchi00312', ltulGene: 'Ltul00315', lhyb2Gene: 'Lhyb2_00312', lhyb4Gene: 'Lhyb4_00312', annotation: 'cytokinin oxidase', identity: 88.5, evalue: '1e-134', alignLength: 445 },
 { lchiGene: 'Lchi00456', ltulGene: 'Ltul00462', lhyb2Gene: 'Lhyb2_00456', lhyb4Gene: 'Lhyb4_00456', annotation: 'TPSterpene synthases', identity: 91.8, evalue: '1e-158', alignLength: 512 },
 { lchiGene: 'Lchi00567', ltulGene: 'Ltul00571', lhyb2Gene: 'Lhyb2_00567', lhyb4Gene: 'Lhyb4_00567', annotation: 'Heat shock protein HSP70', identity: 96.8, evalue: '1e-198', alignLength: 634 },
 { lchiGene: 'Lchi00678', ltulGene: 'Ltul00682', lhyb2Gene: 'Lhyb2_00678', lhyb4Gene: 'Lhyb4_00678', annotation: 'Peroxidase POD', identity: 87.9, evalue: '1e-128', alignLength: 298 },
 { lchiGene: 'Lchi00789', ltulGene: 'Ltul00794', lhyb2Gene: 'Lhyb2_00789', lhyb4Gene: 'Lhyb4_00789', annotation: 'Superoxide dismutase SOD', identity: 93.5, evalue: '1e-156', alignLength: 267 },
 ];

 // genomic region data - Four Species
 const genomeRegionsBySpecies = {
 chinense: {
 'Chr01': { length: 45000000, genes: [
 { id: 'Lchi00001', start: 1200000, end: 1205000, strand: '+', name: 'AP2/ERF TF' },
 { id: 'Lchi00002', start: 1250000, end: 1258000, strand: '-', name: 'Unknown' },
 { id: 'Lchi00025', start: 2300000, end: 2312000, strand: '+', name: 'TPS' },
 { id: 'Lchi00026', start: 2400000, end: 2406000, strand: '+', name: 'CYP450' },
 { id: 'Lchi00089', start: 5600000, end: 5608000, strand: '-', name: 'MYB TF' },
 ]},
 'Chr02': { length: 42000000, genes: [
 { id: 'Lchi00156', start: 3400000, end: 3408000, strand: '+', name: 'NAC TF' },
 { id: 'Lchi00157', start: 3500000, end: 3506000, strand: '-', name: 'bZIP TF' },
 { id: 'Lchi00234', start: 8900000, end: 8912000, strand: '+', name: 'MADS-box' },
 ]},
 'Chr03': { length: 38000000, genes: [
 { id: 'Lchi00312', start: 2100000, end: 2108000, strand: '+', name: 'CKX' },
 { id: 'Lchi00456', start: 12500000, end: 12515000, strand: '-', name: 'TPS' },
 ]},
 'Chr04': { length: 35000000, genes: [
 { id: 'Lchi00567', start: 4500000, end: 4512000, strand: '+', name: 'HSP70' },
 { id: 'Lchi00678', start: 15600000, end: 15608000, strand: '-', name: 'POD' },
 ]},
 'Chr05': { length: 32000000, genes: [
 { id: 'Lchi00789', start: 8900000, end: 8906000, strand: '+', name: 'SOD' },
 { id: 'Lchi00890', start: 18500000, end: 18512000, strand: '-', name: 'WRKY TF' },
 { id: 'Lchi00912', start: 22000000, end: 22008000, strand: '+', name: 'bHLH TF' },
 ]}
 },
 tulipifera: {
 'Chr01': { length: 48000000, genes: [
 { id: 'Ltul00001', start: 1350000, end: 1356000, strand: '+', name: 'AP2/ERF TF' },
 { id: 'Ltul00028', start: 2580000, end: 2595000, strand: '+', name: 'TPS' },
 { id: 'Ltul00092', start: 6200000, end: 6210000, strand: '-', name: 'MYB TF' },
 ]},
 'Chr02': { length: 44000000, genes: [
 { id: 'Ltul00159', start: 3750000, end: 3760000, strand: '+', name: 'NAC TF' },
 { id: 'Ltul00238', start: 9500000, end: 9514000, strand: '+', name: 'MADS-box' },
 ]},
 'Chr03': { length: 40000000, genes: [
 { id: 'Ltul00315', start: 2350000, end: 2360000, strand: '+', name: 'CKX' },
 { id: 'Ltul00462', start: 13200000, end: 13218000, strand: '-', name: 'TPS' },
 ]}
 },
 hybrid_2x: {
 'Chr01': { length: 46000000, genes: [
 { id: 'Lhyb2_00001', start: 1280000, end: 1286000, strand: '+', name: 'AP2/ERF TF' },
 { id: 'Lhyb2_00025', start: 2450000, end: 2465000, strand: '+', name: 'TPS' },
 { id: 'Lhyb2_00089', start: 5900000, end: 5910000, strand: '-', name: 'MYB TF' },
 ]},
 'Chr02': { length: 43000000, genes: [
 { id: 'Lhyb2_00156', start: 3580000, end: 3590000, strand: '+', name: 'NAC TF' },
 { id: 'Lhyb2_00234', start: 9200000, end: 9215000, strand: '+', name: 'MADS-box' },
 ]},
 'Chr03': { length: 39000000, genes: [
 { id: 'Lhyb2_00312', start: 2220000, end: 2230000, strand: '+', name: 'CKX' },
 ]}
 },
 hybrid_4x: {
 'Chr01': { length: 92000000, genes: [
 { id: 'Lhyb4_00001', start: 2560000, end: 2572000, strand: '+', name: 'AP2/ERF TF' },
 { id: 'Lhyb4_00025', start: 4900000, end: 4930000, strand: '+', name: 'TPS' },
 { id: 'Lhyb4_00089', start: 11800000, end: 11820000, strand: '-', name: 'MYB TF' },
 ]},
 'Chr02': { length: 86000000, genes: [
 { id: 'Lhyb4_00156', start: 7160000, end: 7180000, strand: '+', name: 'NAC TF' },
 { id: 'Lhyb4_00234', start: 18400000, end: 18430000, strand: '+', name: 'MADS-box' },
 ]},
 'Chr03': { length: 78000000, genes: [
 { id: 'Lhyb4_00312', start: 4440000, end: 4460000, strand: '+', name: 'CKX' },
 ]}
 }
 };

 // ==================== sequence database configuration ====================
 // data file base path uses the defined DATA_BASE_URL

 // sequence database path configuration
 const sequenceDbPaths = {
 chinense: {
 cds: DATA_BASE_URL + '/blast_db/Lchi_cds_all.json',
 protein: DATA_BASE_URL + '/blast_db/Lchi_protein_all.json'
 },
 tulipifera: {
 cds: DATA_BASE_URL + '/blast_db/Ltul_cds_all.json',
 protein: DATA_BASE_URL + '/blast_db/Ltul_protein_all.json'
 },
 hybrid_2x: {
 cds: DATA_BASE_URL + '/blast_db/Lhyb2_cds_all.json',
 protein: DATA_BASE_URL + '/blast_db/Lhyb2_protein_all.json'
 },
 hybrid_4x: {
 cds: DATA_BASE_URL + '/blast_db/Lhyb4_cds_all.json',
 protein: DATA_BASE_URL + '/blast_db/Lhyb4_protein_all.json'
 }
 };

 // sequence database statistics
 const sequenceDbStats = {
 chinense: { cdsCount: 35751, proteinCount: 35751 },
 tulipifera: { cdsCount: 38562, proteinCount: 38562 },
 hybrid_2x: { cdsCount: 36890, proteinCount: 36890 },
 hybrid_4x: { cdsCount: 72580, proteinCount: 72580 }
 };

 // cache loaded sequence data
 const loadedSequenceDb = {};

 // reference sequence database - Four Species of genesequence(demodata)
 const referenceSequences = {
 chinense: {
 'Lchi00001': {
 name: 'AP2/ERF transcription factor',
 sequence: 'ATGGCTAGCTCAGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Lchi00025': {
 name: 'Terpene synthase',
 sequence: 'ATGGGCAAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Lchi00089': {
 name: 'MYB transcription factor',
 sequence: 'ATGAAGCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Lchi00156': {
 name: 'NAC transcription factor',
 sequence: 'ATGTCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Lchi00234': {
 name: 'MADS-box protein',
 sequence: 'ATGCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 }
 },
 tulipifera: {
 'Ltul00001': {
 name: 'AP2/ERF transcription factor',
 sequence: 'ATGGCTAGCTCAGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Ltul00028': {
 name: 'Terpene synthase',
 sequence: 'ATGGGCAAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Ltul00092': {
 name: 'MYB transcription factor',
 sequence: 'ATGAAGCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 }
 },
 hybrid_2x: {
 'Lhyb2_00001': {
 name: 'AP2/ERF transcription factor',
 sequence: 'ATGGCTAGCTCAGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Lhyb2_00025': {
 name: 'Terpene synthase',
 sequence: 'ATGGGCAAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 }
 },
 hybrid_4x: {
 'Lhyb4_00001': {
 name: 'AP2/ERF transcription factor',
 sequence: 'ATGGCTAGCTCAGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 },
 'Lhyb4_00025': {
 name: 'Terpene synthase',
 sequence: 'ATGGGCAAATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG'
 }
 }
 };

 // simple sequence alignment algorithm
 const performAlignment = (query, subject) => {
 // clean sequence(remove spaces, line breaks, etc.)
 const cleanQuery = query.toUpperCase().replace(/[^ATCGN]/g, '');
 const cleanSubject = subject.toUpperCase().replace(/[^ATCGN]/g, '');

 // Foundbest alignment position(simple sliding window)
 let bestScore = 0;
 let bestPos = 0;
 const queryLen = cleanQuery.length;
 const subjectLen = cleanSubject.length;

 for (let i = 0; i <= subjectLen - queryLen; i++) {
 let score = 0;
 for (let j = 0; j < queryLen; j++) {
 if (cleanQuery[j] === cleanSubject[i + j]) {
 score++;
 }
 }
 if (score > bestScore) {
 bestScore = score;
 bestPos = i;
 }
 }

 // generate alignment results
 const alignedSubject = cleanSubject.slice(bestPos, bestPos + queryLen);
 let matchLine = '';
 let matches = 0;

 for (let i = 0; i < queryLen; i++) {
 if (cleanQuery[i] === alignedSubject[i]) {
 matchLine += '|';
 matches++;
 } else {
 matchLine += ' ';
 }
 }

 const identity = (matches / queryLen * 100).toFixed(1);
 const score = matches * 2; // simple scoring
 const evalue = Math.pow(10, -Math.floor(score / 5)).toExponential(0);

 return {
 query: cleanQuery,
 match: matchLine,
 subject: alignedSubject,
 queryStart: 1,
 queryEnd: queryLen,
 subjectStart: bestPos + 1,
 subjectEnd: bestPos + queryLen,
 identity: parseFloat(identity),
 score: score,
 evalue: evalue,
 alignLength: queryLen,
 matches: matches
 };
 };

 // protein sequence alignment algorithm
 const performProteinAlignment = (query, subject) => {
 const cleanQuery = query.toUpperCase().replace(/[^ACDEFGHIKLMNPQRSTVWY]/g, '');
 const cleanSubject = subject.toUpperCase().replace(/[^ACDEFGHIKLMNPQRSTVWY]/g, '');

 const getScore = (a, b) => {
 if (a === b) return 4;
 const similar = [['D', 'E'], ['K', 'R'], ['N', 'Q'], ['S', 'T'], ['F', 'Y', 'W'], ['I', 'L', 'V', 'M'], ['A', 'G']];
 for (var i = 0; i < similar.length; i++) {
 if (similar[i].includes(a) && similar[i].includes(b)) return 2;
 }
 return -1;
 };

 let bestScore = 0, bestPos = 0;
 const queryLen = cleanQuery.length, subjectLen = cleanSubject.length;

 for (let i = 0; i <= subjectLen - queryLen && i < subjectLen; i++) {
 let score = 0;
 for (let j = 0; j < queryLen && i + j < subjectLen; j++) {
 score += getScore(cleanQuery[j], cleanSubject[i + j]);
 }
 if (score > bestScore) { bestScore = score; bestPos = i; }
 }

 const alignLen = Math.min(queryLen, subjectLen - bestPos);
 const alignedSubject = cleanSubject.slice(bestPos, bestPos + alignLen);
 let matchLine = '', matches = 0, positives = 0;

 for (let i = 0; i < alignLen; i++) {
 if (cleanQuery[i] === alignedSubject[i]) { matchLine += cleanQuery[i]; matches++; positives++; }
 else if (getScore(cleanQuery[i], alignedSubject[i]) > 0) { matchLine += '+'; positives++; }
 else { matchLine += ' '; }
 }

 return {
 query: cleanQuery.slice(0, alignLen), match: matchLine, subject: alignedSubject,
 queryStart: 1, queryEnd: alignLen, subjectStart: bestPos + 1, subjectEnd: bestPos + alignLen,
 identity: parseFloat((matches / alignLen * 100).toFixed(1)),
 positive: parseFloat((positives / alignLen * 100).toFixed(1)),
 score: bestScore, evalue: Math.pow(10, -Math.floor(bestScore / 10)).toExponential(0),
 alignLength: alignLen, matches: matches, isProtein: true
 };
 };

 // run BLAST search - return Promise
 const runBlastSearch = (querySeq, species, evalueThreshold, blastType, maxHits, onProgress) => {
 blastType = blastType || 'blastn';
 maxHits = maxHits || 50;

 return new Promise(function(resolve, reject) {
 const isProteinQuery = blastType === 'blastp' || blastType === 'tblastn';
 const isProteinDb = blastType === 'blastp' || blastType === 'blastx';
 const dbType = isProteinDb? 'protein': 'cds';

 // get database path
 const dbPath = sequenceDbPaths[species] && sequenceDbPaths[species][dbType];
 const cacheKey = species + '_' + dbType;

 // try loading external database
 const doSearch = function(refs) {
 if (!refs || Object.keys(refs).length === 0) {
 refs = referenceSequences[species];
 }
 if (!refs) { resolve([]); return; }

 // clean query sequence
 const lines = querySeq.split('\n');
 let cleanQuery = '';
 for (var i = 0; i < lines.length; i++) {
 if (!lines[i].startsWith('>')) cleanQuery += lines[i].trim();
 }
 cleanQuery = isProteinQuery? cleanQuery.toUpperCase().replace(/[^ACDEFGHIKLMNPQRSTVWY]/g, ''): cleanQuery.toUpperCase().replace(/[^ATCGN]/g, '');

 if (cleanQuery.length < 10) { resolve([]); return; }

 const results = [];
 const cfg = speciesConfig[species];
 const entries = Object.entries(refs);
 const totalGenes = entries.length;

 for (var i = 0; i < entries.length; i++) {
 const geneId = entries[i][0];
 const geneData = entries[i][1];

 if (onProgress && i % 500 === 0) {
 onProgress('Aligning... ' + i + '/' + totalGenes);
 }

 const alignment = (isProteinQuery || isProteinDb)? performProteinAlignment(cleanQuery, geneData.sequence): performAlignment(cleanQuery, geneData.sequence);

 const evalueNum = parseFloat(alignment.evalue);
 const thresholdNum = parseFloat(evalueThreshold);

 if (alignment.identity >= 30 && evalueNum <= thresholdNum) {
 results.push(Object.assign({
 hit: geneId,
 annotation: geneData.name + ' (' + cfg.fullName + ')'
 }, alignment));
 }

 if (results.length >= maxHits * 2) break;
 }

 results.sort(function(a, b) { return b.identity - a.identity; });
 resolve(results.slice(0, maxHits));
 };

 // check cache
 if (loadedSequenceDb[cacheKey]) {
 doSearch(loadedSequenceDb[cacheKey]);
 return;
 }

 // try loading external data
 if (dbPath) {
 if (onProgress) onProgress('Loading sequence database...');
 fetch(dbPath).then(function(response) {
 if (!response.ok) throw new Error('HTTP ' + response.status);
 return response.json();
 }).then(function(data) {
 loadedSequenceDb[cacheKey] = data;
 doSearch(data);
 }).catch(function(error) {
 console.warn('Failed to load external database; using demo data:', error);
 doSearch(referenceSequences[species]);
 });
 } else {
 doSearch(referenceSequences[species]);
 }
 });
 };

 // GOannotation data - Four Species (Real Datareplace with data/tools/go_annotation.json)
 const goAnnotationBySpecies = {
 chinense: {
 'Lchi00001': [
 { goId: 'GO:0003700', term: 'DNA-binding transcription factor activity', category: 'MF', level: 5 },
 { goId: 'GO:0006355', term: 'regulation of transcription, DNA-templated', category: 'BP', level: 4 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ],
 'Lchi00025': [
 { goId: 'GO:0016829', term: 'lyase activity', category: 'MF', level: 3 },
 { goId: 'GO:0008152', term: 'metabolic process', category: 'BP', level: 2 },
 { goId: 'GO:0016020', term: 'membrane', category: 'CC', level: 2 }
 ],
 'Lchi00089': [
 { goId: 'GO:0003677', term: 'DNA binding', category: 'MF', level: 3 },
 { goId: 'GO:0009733', term: 'response to auxin', category: 'BP', level: 5 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ],
 'Lchi00156': [
 { goId: 'GO:0003700', term: 'DNA-binding transcription factor activity', category: 'MF', level: 5 },
 { goId: 'GO:0006952', term: 'defense response', category: 'BP', level: 4 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ],
 'Lchi00234': [
 { goId: 'GO:0003700', term: 'DNA-binding transcription factor activity', category: 'MF', level: 5 },
 { goId: 'GO:0009908', term: 'flower development', category: 'BP', level: 5 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ],
 'Lchi00312': [
 { goId: 'GO:0019139', term: 'cytokinin dehydrogenase activity', category: 'MF', level: 6 },
 { goId: 'GO:0009690', term: 'cytokinin metabolic process', category: 'BP', level: 6 },
 { goId: 'GO:0005737', term: 'cytoplasm', category: 'CC', level: 2 }
 ]
 },
 tulipifera: {
 'Ltul00001': [
 { goId: 'GO:0003700', term: 'DNA-binding transcription factor activity', category: 'MF', level: 5 },
 { goId: 'GO:0006355', term: 'regulation of transcription, DNA-templated', category: 'BP', level: 4 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ],
 'Ltul00028': [
 { goId: 'GO:0016829', term: 'lyase activity', category: 'MF', level: 3 },
 { goId: 'GO:0008152', term: 'metabolic process', category: 'BP', level: 2 },
 { goId: 'GO:0016020', term: 'membrane', category: 'CC', level: 2 }
 ],
 'Ltul00092': [
 { goId: 'GO:0003677', term: 'DNA binding', category: 'MF', level: 3 },
 { goId: 'GO:0009733', term: 'response to auxin', category: 'BP', level: 5 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ]
 },
 hybrid_2x: {
 'Lhyb2_00001': [
 { goId: 'GO:0003700', term: 'DNA-binding transcription factor activity', category: 'MF', level: 5 },
 { goId: 'GO:0006355', term: 'regulation of transcription, DNA-templated', category: 'BP', level: 4 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ],
 'Lhyb2_00025': [
 { goId: 'GO:0016829', term: 'lyase activity', category: 'MF', level: 3 },
 { goId: 'GO:0008152', term: 'metabolic process', category: 'BP', level: 2 },
 { goId: 'GO:0016020', term: 'membrane', category: 'CC', level: 2 }
 ]
 },
 hybrid_4x: {
 'Lhyb4_00001': [
 { goId: 'GO:0003700', term: 'DNA-binding transcription factor activity', category: 'MF', level: 5 },
 { goId: 'GO:0006355', term: 'regulation of transcription, DNA-templated', category: 'BP', level: 4 },
 { goId: 'GO:0005634', term: 'nucleus', category: 'CC', level: 3 }
 ],
 'Lhyb4_00025': [
 { goId: 'GO:0016829', term: 'lyase activity', category: 'MF', level: 3 },
 { goId: 'GO:0008152', term: 'metabolic process', category: 'BP', level: 2 },
 { goId: 'GO:0016020', term: 'membrane', category: 'CC', level: 2 }
 ]
 }
 };

 // GOenrichment background data (used for enrichment calculation)
 const goBackgroundBySpecies = {
 chinense: { totalGenes: 42831, goTermCounts: { 'GO:0003700': 1256, 'GO:0006355': 2134, 'GO:0005634': 8956, 'GO:0016829': 456, 'GO:0008152': 12345, 'GO:0016020': 6789, 'GO:0003677': 2345, 'GO:0009733': 234, 'GO:0006952': 567, 'GO:0009908': 123, 'GO:0019139': 45, 'GO:0009690': 89, 'GO:0005737': 5678 } },
 tulipifera: { totalGenes: 41256, goTermCounts: { 'GO:0003700': 1198, 'GO:0006355': 2056, 'GO:0005634': 8623, 'GO:0016829': 423, 'GO:0008152': 11987, 'GO:0016020': 6542, 'GO:0003677': 2256, 'GO:0009733': 212 } },
 hybrid_2x: { totalGenes: 43567, goTermCounts: { 'GO:0003700': 1312, 'GO:0006355': 2198, 'GO:0005634': 9123, 'GO:0016829': 478, 'GO:0008152': 12678, 'GO:0016020': 6923 } },
 hybrid_4x: { totalGenes: 85234, goTermCounts: { 'GO:0003700': 2534, 'GO:0006355': 4256, 'GO:0005634': 17856, 'GO:0016829': 912, 'GO:0008152': 24567, 'GO:0016020': 13456 } }
 };

 // KEGGannotation data - Four Species (Real Datareplace with data/tools/kegg_annotation.json)
 const keggAnnotationBySpecies = {
 chinense: {
 'Lchi00001': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09286', koName: 'ERF' }],
 'Lchi00025': [{ pathwayId: 'ko00902', pathway: 'Monoterpenoid biosynthesis', ko: 'K21926', koName: 'TPS' }, { pathwayId: 'ko00909', pathway: 'Sesquiterpenoid and triterpenoid biosynthesis', ko: 'K21926', koName: 'TPS' }],
 'Lchi00089': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09422', koName: 'MYB' }],
 'Lchi00156': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K14486', koName: 'NAC' }],
 'Lchi00234': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09264', koName: 'MADS' }],
 'Lchi00312': [{ pathwayId: 'ko00908', pathway: 'Zeatin biosynthesis', ko: 'K00279', koName: 'CKX' }],
 'Lchi00456': [{ pathwayId: 'ko00902', pathway: 'Monoterpenoid biosynthesis', ko: 'K21926', koName: 'TPS' }],
 'Lchi00567': [{ pathwayId: 'ko04141', pathway: 'Protein processing in endoplasmic reticulum', ko: 'K03283', koName: 'HSP70' }],
 'Lchi00678': [{ pathwayId: 'ko00940', pathway: 'Phenylpropanoid biosynthesis', ko: 'K00430', koName: 'POD' }],
 'Lchi00789': [{ pathwayId: 'ko04146', pathway: 'Peroxisome', ko: 'K04565', koName: 'SOD' }]
 },
 tulipifera: {
 'Ltul00001': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09286', koName: 'ERF' }],
 'Ltul00028': [{ pathwayId: 'ko00902', pathway: 'Monoterpenoid biosynthesis', ko: 'K21926', koName: 'TPS' }],
 'Ltul00092': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09422', koName: 'MYB' }],
 'Ltul00159': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K14486', koName: 'NAC' }],
 'Ltul00238': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09264', koName: 'MADS' }],
 'Ltul00315': [{ pathwayId: 'ko00908', pathway: 'Zeatin biosynthesis', ko: 'K00279', koName: 'CKX' }]
 },
 hybrid_2x: {
 'Lhyb2_00001': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09286', koName: 'ERF' }],
 'Lhyb2_00025': [{ pathwayId: 'ko00902', pathway: 'Monoterpenoid biosynthesis', ko: 'K21926', koName: 'TPS' }],
 'Lhyb2_00089': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09422', koName: 'MYB' }],
 'Lhyb2_00156': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K14486', koName: 'NAC' }]
 },
 hybrid_4x: {
 'Lhyb4_00001': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09286', koName: 'ERF' }],
 'Lhyb4_00025': [{ pathwayId: 'ko00902', pathway: 'Monoterpenoid biosynthesis', ko: 'K21926', koName: 'TPS' }],
 'Lhyb4_00089': [{ pathwayId: 'ko04075', pathway: 'Plant hormone signal transduction', ko: 'K09422', koName: 'MYB' }]
 }
 };

 // KEGGenrichment background data
 const keggBackgroundBySpecies = {
 chinense: { totalGenes: 42831, pathwayCounts: { 'ko04075': 1567, 'ko00902': 89, 'ko00909': 45, 'ko00908': 123, 'ko04141': 456, 'ko00940': 234, 'ko04146': 178 } },
 tulipifera: { totalGenes: 41256, pathwayCounts: { 'ko04075': 1489, 'ko00902': 78, 'ko00909': 42, 'ko00908': 115, 'ko04141': 423, 'ko00940': 212 } },
 hybrid_2x: { totalGenes: 43567, pathwayCounts: { 'ko04075': 1623, 'ko00902': 95, 'ko00909': 48, 'ko00908': 128, 'ko04141': 478 } },
 hybrid_4x: { totalGenes: 85234, pathwayCounts: { 'ko04075': 3156, 'ko00902': 178, 'ko00909': 92, 'ko00908': 245, 'ko04141': 912 } }
 };

 // metabolic pathway data - Four Species (Real Datareplace with data/tools/pathway_data.json)
 const pathwayDataBySpecies = {
 chinense: [
 { id: 'ko00940', name: 'phenylpropanoid biosynthesis', nameEn: 'Phenylpropanoid biosynthesis', category: 'secondary metabolism', geneCount: 234, enzymes: ['PAL', 'C4H', '4CL', 'CAD', 'POD'], description: 'lignin, flavonoid, and other secondary metabolite biosynthesis' },
 { id: 'ko00902', name: 'monoterpene biosynthesis', nameEn: 'Monoterpenoid biosynthesis', category: 'terpene metabolism', geneCount: 89, enzymes: ['TPS', 'CYP'], description: 'volatile monoterpene biosynthesis associated with floral scent' },
 { id: 'ko00909', name: 'sesquiterpene and triterpene biosynthesis', nameEn: 'Sesqui/triterpenoid biosynthesis', category: 'terpene metabolism', geneCount: 45, enzymes: ['TPS', 'CYP', 'OSC'], description: 'sesquiterpene and triterpene compound biosynthesis' },
 { id: 'ko04075', name: 'plant hormone signal transduction', nameEn: 'Plant hormone signal transduction', category: 'signal transduction', geneCount: 1567, enzymes: ['AUX/IAA', 'ARF', 'GH3'], description: 'auxin, cytokinin, and other hormone signaling' },
 { id: 'ko00908', name: 'zeatin biosynthesis', nameEn: 'Zeatin biosynthesis', category: 'hormone metabolism', geneCount: 123, enzymes: ['IPT', 'CYP735A', 'LOG', 'CKX'], description: 'cytokinin biosynthesis and metabolism' },
 { id: 'ko04141', name: 'protein processing in the endoplasmic reticulum', nameEn: 'Protein processing in ER', category: 'protein metabolism', geneCount: 456, enzymes: ['HSP70', 'HSP90', 'GRP78'], description: 'protein folding and quality control' },
 { id: 'ko00941', name: 'flavonoid biosynthesis', nameEn: 'Flavonoid biosynthesis', category: 'secondary metabolism', geneCount: 156, enzymes: ['CHS', 'CHI', 'F3H', 'DFR', 'ANS'], description: 'anthocyanin and flavonoid biosynthesis' },
 { id: 'ko00500', name: 'starch and sucrose metabolism', nameEn: 'Starch and sucrose metabolism', category: 'carbohydrate', geneCount: 345, enzymes: ['SUS', 'INV', 'SPS', 'AGPase'], description: 'carbohydrate biosynthesis and catabolism' }
 ],
 tulipifera: [
 { id: 'ko00940', name: 'phenylpropanoid biosynthesis', nameEn: 'Phenylpropanoid biosynthesis', category: 'secondary metabolism', geneCount: 212, enzymes: ['PAL', 'C4H', '4CL', 'CAD', 'POD'], description: 'lignin, flavonoid, and other secondary metabolite biosynthesis' },
 { id: 'ko00902', name: 'monoterpene biosynthesis', nameEn: 'Monoterpenoid biosynthesis', category: 'terpene metabolism', geneCount: 78, enzymes: ['TPS', 'CYP'], description: 'volatile monoterpene biosynthesis' },
 { id: 'ko04075', name: 'plant hormone signal transduction', nameEn: 'Plant hormone signal transduction', category: 'signal transduction', geneCount: 1489, enzymes: ['AUX/IAA', 'ARF', 'GH3'], description: 'auxin, cytokinin, and other hormone signaling' },
 { id: 'ko00908', name: 'zeatin biosynthesis', nameEn: 'Zeatin biosynthesis', category: 'hormone metabolism', geneCount: 115, enzymes: ['IPT', 'CYP735A', 'LOG', 'CKX'], description: 'cytokinin biosynthesis and metabolism' },
 { id: 'ko00941', name: 'flavonoid biosynthesis', nameEn: 'Flavonoid biosynthesis', category: 'secondary metabolism', geneCount: 145, enzymes: ['CHS', 'CHI', 'F3H', 'DFR', 'ANS'], description: 'anthocyanin and flavonoid biosynthesis' }
 ],
 hybrid_2x: [
 { id: 'ko00940', name: 'phenylpropanoid biosynthesis', nameEn: 'Phenylpropanoid biosynthesis', category: 'secondary metabolism', geneCount: 256, enzymes: ['PAL', 'C4H', '4CL', 'CAD', 'POD'], description: 'lignin, flavonoid, and other secondary metabolite biosynthesis' },
 { id: 'ko00902', name: 'monoterpene biosynthesis', nameEn: 'Monoterpenoid biosynthesis', category: 'terpene metabolism', geneCount: 95, enzymes: ['TPS', 'CYP'], description: 'volatile monoterpene biosynthesis' },
 { id: 'ko04075', name: 'plant hormone signal transduction', nameEn: 'Plant hormone signal transduction', category: 'signal transduction', geneCount: 1623, enzymes: ['AUX/IAA', 'ARF', 'GH3'], description: 'auxin, cytokinin, and other hormone signaling' },
 { id: 'ko00941', name: 'flavonoid biosynthesis', nameEn: 'Flavonoid biosynthesis', category: 'secondary metabolism', geneCount: 178, enzymes: ['CHS', 'CHI', 'F3H', 'DFR', 'ANS'], description: 'anthocyanin and flavonoid biosynthesis' }
 ],
 hybrid_4x: [
 { id: 'ko00940', name: 'phenylpropanoid biosynthesis', nameEn: 'Phenylpropanoid biosynthesis', category: 'secondary metabolism', geneCount: 498, enzymes: ['PAL', 'C4H', '4CL', 'CAD', 'POD'], description: 'lignin, flavonoid, and other secondary metabolite biosynthesis' },
 { id: 'ko00902', name: 'monoterpene biosynthesis', nameEn: 'Monoterpenoid biosynthesis', category: 'terpene metabolism', geneCount: 178, enzymes: ['TPS', 'CYP'], description: 'volatile monoterpene biosynthesis' },
 { id: 'ko04075', name: 'plant hormone signal transduction', nameEn: 'Plant hormone signal transduction', category: 'signal transduction', geneCount: 3156, enzymes: ['AUX/IAA', 'ARF', 'GH3'], description: 'auxin, cytokinin, and other hormone signaling' },
 { id: 'ko00941', name: 'flavonoid biosynthesis', nameEn: 'Flavonoid biosynthesis', category: 'secondary metabolism', geneCount: 312, enzymes: ['CHS', 'CHI', 'F3H', 'DFR', 'ANS'], description: 'anthocyanin and flavonoid biosynthesis' }
 ]
 };

 // pathway-gene mapping (Real Datareplace with data/tools/pathway_genes.json)
 const pathwayGenesBySpecies = {
 chinense: {
 'ko00940': ['Lchi00678', 'Lchi00679', 'Lchi00680', 'Lchi00681', 'Lchi00682'],
 'ko00902': ['Lchi00025', 'Lchi00456', 'Lchi00457'],
 'ko04075': ['Lchi00001', 'Lchi00089', 'Lchi00156', 'Lchi00234'],
 'ko00908': ['Lchi00312', 'Lchi00313'],
 'ko00941': ['Lchi00700', 'Lchi00701', 'Lchi00702']
 },
 tulipifera: {
 'ko00940': ['Ltul00678', 'Ltul00679', 'Ltul00680'],
 'ko00902': ['Ltul00028', 'Ltul00029'],
 'ko04075': ['Ltul00001', 'Ltul00092', 'Ltul00159', 'Ltul00238']
 },
 hybrid_2x: {
 'ko00940': ['Lhyb2_00678', 'Lhyb2_00679'],
 'ko00902': ['Lhyb2_00025', 'Lhyb2_00026'],
 'ko04075': ['Lhyb2_00001', 'Lhyb2_00089', 'Lhyb2_00156']
 },
 hybrid_4x: {
 'ko00940': ['Lhyb4_00678', 'Lhyb4_00679', 'Lhyb4_00680', 'Lhyb4_00681'],
 'ko00902': ['Lhyb4_00025', 'Lhyb4_00026', 'Lhyb4_00027'],
 'ko04075': ['Lhyb4_00001', 'Lhyb4_00089', 'Lhyb4_00156', 'Lhyb4_00234']
 }
 };

 // ==================== innovative tool data ====================

 // heterosisdata - compare parents and hybridsExpression (Real Data: data/tools/heterosis_data.json)
 const heterosisData = {
 // gene expression values across species/ploidy levels
 genes: [
 { id: 'Lchi00001', name: 'AP2/ERF TF', chinense: 45.6, tulipifera: 52.3, hybrid_2x: 68.9, hybrid_4x: 95.2, category: 'transcription factors' },
 { id: 'Lchi00025', name: 'TPS', chinense: 78.9, tulipifera: 85.2, hybrid_2x: 125.6, hybrid_4x: 198.5, category: 'terpene synthesis' },
 { id: 'Lchi00089', name: 'MYB TF', chinense: 123.4, tulipifera: 134.5, hybrid_2x: 189.5, hybrid_4x: 278.9, category: 'transcription factors' },
 { id: 'Lchi00156', name: 'NAC TF', chinense: 34.5, tulipifera: 39.8, hybrid_2x: 52.3, hybrid_4x: 78.9, category: 'transcription factors' },
 { id: 'Lchi00234', name: 'MADS-box', chinense: 12.3, tulipifera: 15.6, hybrid_2x: 28.9, hybrid_4x: 45.6, category: 'flower development' },
 { id: 'Lchi00312', name: 'CKX', chinense: 56.7, tulipifera: 63.4, hybrid_2x: 85.2, hybrid_4x: 125.6, category: 'hormone metabolism' },
 { id: 'Lchi00456', name: 'TPS-b', chinense: 145.6, tulipifera: 156.8, hybrid_2x: 234.5, hybrid_4x: 389.5, category: 'terpene synthesis' },
 { id: 'Lchi00567', name: 'HSP70', chinense: 89.0, tulipifera: 95.6, hybrid_2x: 112.3, hybrid_4x: 156.8, category: 'stress response' },
 { id: 'Lchi00678', name: 'POD', chinense: 234.5, tulipifera: 245.6, hybrid_2x: 312.5, hybrid_4x: 456.8, category: 'antioxidant response' },
 { id: 'Lchi00789', name: 'SOD', chinense: 167.8, tulipifera: 178.9, hybrid_2x: 225.6, hybrid_4x: 312.5, category: 'antioxidant response' },
 ],
 // heterosis category definitions
 categories: ['better-parent heterosis', 'mid-parent heterosis', 'negative heterosis', 'additive effect']
 };

 // ploidy dosage-effect data (Real Data: data/tools/ploidy_dosage.json)
 const ploidyDosageData = {
 genes: [
 { id: 'Lchi00001', name: 'AP2/ERF', expr_2x: 68.9, expr_4x: 95.2, dosageRatio: 1.38, effect: 'over-dosage', function: 'transcriptional regulation' },
 { id: 'Lchi00025', name: 'TPS', expr_2x: 125.6, expr_4x: 198.5, dosageRatio: 1.58, effect: 'over-dosage', function: 'terpene synthesis' },
 { id: 'Lchi00089', name: 'MYB', expr_2x: 189.5, expr_4x: 278.9, dosageRatio: 1.47, effect: 'over-dosage', function: 'transcriptional regulation' },
 { id: 'Lchi00156', name: 'NAC', expr_2x: 52.3, expr_4x: 78.9, dosageRatio: 1.51, effect: 'over-dosage', function: 'stress response' },
 { id: 'Lchi00234', name: 'MADS', expr_2x: 28.9, expr_4x: 45.6, dosageRatio: 1.58, effect: 'over-dosage', function: 'flower development' },
 { id: 'Lchi00312', name: 'CKX', expr_2x: 85.2, expr_4x: 125.6, dosageRatio: 1.47, effect: 'over-dosage', function: 'hormone metabolism' },
 { id: 'Lchi00567', name: 'HSP70', expr_2x: 112.3, expr_4x: 156.8, dosageRatio: 1.40, effect: 'over-dosage', function: 'protein folding' },
 { id: 'Lchi00678', name: 'POD', expr_2x: 312.5, expr_4x: 456.8, dosageRatio: 1.46, effect: 'over-dosage', function: 'antioxidant response' },
 { id: 'Lchi00800', name: 'RuBisCO', expr_2x: 456.8, expr_4x: 678.9, dosageRatio: 1.49, effect: 'over-dosage', function: 'photosynthesis' },
 { id: 'Lchi00900', name: 'CAB', expr_2x: 345.6, expr_4x: 512.3, dosageRatio: 1.48, effect: 'over-dosage', function: 'photosynthesis' },
 ],
 // dosage-effect categories: <0.9 dosage compensation, 0.9-1.1 normal dosage, 1.1-1.5 mild over-dosage, >1.5 strong over-dosage
 effectTypes: ['dosage compensation', 'normal dosage', 'mild over-dosage', 'strong over-dosage']
 };

 // co-expression network data (Real Data: data/tools/coexpression_network.json)
 const coexpressionData = {
 chinense: {
 nodes: [
 { id: 'Lchi00001', name: 'AP2/ERF', module: 'turquoise', hub: true, kME: 0.92 },
 { id: 'Lchi00025', name: 'TPS-a', module: 'turquoise', hub: false, kME: 0.78 },
 { id: 'Lchi00089', name: 'MYB', module: 'blue', hub: true, kME: 0.89 },
 { id: 'Lchi00156', name: 'NAC', module: 'blue', hub: false, kME: 0.72 },
 { id: 'Lchi00234', name: 'MADS', module: 'brown', hub: true, kME: 0.95 },
 { id: 'Lchi00312', name: 'CKX', module: 'brown', hub: false, kME: 0.68 },
 { id: 'Lchi00456', name: 'TPS-b', module: 'turquoise', hub: false, kME: 0.81 },
 { id: 'Lchi00567', name: 'HSP70', module: 'yellow', hub: true, kME: 0.88 },
 { id: 'Lchi00678', name: 'POD', module: 'yellow', hub: false, kME: 0.75 },
 { id: 'Lchi00789', name: 'SOD', module: 'yellow', hub: false, kME: 0.71 },
 ],
 edges: [
 { source: 'Lchi00001', target: 'Lchi00025', weight: 0.85, type: 'positive' },
 { source: 'Lchi00001', target: 'Lchi00456', weight: 0.78, type: 'positive' },
 { source: 'Lchi00025', target: 'Lchi00456', weight: 0.92, type: 'positive' },
 { source: 'Lchi00089', target: 'Lchi00156', weight: 0.82, type: 'positive' },
 { source: 'Lchi00089', target: 'Lchi00234', weight: 0.65, type: 'positive' },
 { source: 'Lchi00234', target: 'Lchi00312', weight: 0.73, type: 'positive' },
 { source: 'Lchi00567', target: 'Lchi00678', weight: 0.88, type: 'positive' },
 { source: 'Lchi00567', target: 'Lchi00789', weight: 0.79, type: 'positive' },
 { source: 'Lchi00678', target: 'Lchi00789', weight: 0.91, type: 'positive' },
 { source: 'Lchi00001', target: 'Lchi00089', weight: 0.56, type: 'positive' },
 ],
 modules: {
 turquoise: { name: 'terpene metabolism module', genes: 156, trait: 'floral scent biosynthesis', color: '#40E0D0' },
 blue: { name: 'transcriptional regulation module', genes: 234, trait: 'growth and development', color: '#4169E1' },
 brown: { name: 'flower development module', genes: 89, trait: 'floral organ formation', color: '#8B4513' },
 yellow: { name: 'stress response module', genes: 178, trait: 'stress resistance', color: '#FFD700' }
 }
 }
 };

 // synteny data (Real Data: data/tools/synteny_data.json)
 const syntenyData = {
 blocks: [
 { id: 'SB001', species1: 'chinense', chr1: 'Chr01', start1: 1000000, end1: 5000000, species2: 'tulipifera', chr2: 'Chr01', start2: 1200000, end2: 5300000, geneCount: 45, identity: 92.3 },
 { id: 'SB002', species1: 'chinense', chr1: 'Chr01', start1: 8000000, end1: 12000000, species2: 'tulipifera', chr2: 'Chr02', start2: 2000000, end2: 6000000, geneCount: 38, identity: 89.7 },
 { id: 'SB003', species1: 'chinense', chr1: 'Chr02', start1: 1000000, end1: 8000000, species2: 'tulipifera', chr2: 'Chr02', start2: 8000000, end2: 15000000, geneCount: 67, identity: 91.2 },
 { id: 'SB004', species1: 'chinense', chr1: 'Chr03', start1: 2000000, end1: 10000000, species2: 'tulipifera', chr2: 'Chr03', start2: 1500000, end2: 9500000, geneCount: 72, identity: 93.5 },
 { id: 'SB005', species1: 'chinense', chr1: 'Chr01', start1: 1000000, end1: 5000000, species2: 'hybrid_2x', chr2: 'Chr01', start2: 1100000, end2: 5100000, geneCount: 48, identity: 97.8 },
 { id: 'SB006', species1: 'chinense', chr1: 'Chr01', start1: 1000000, end1: 5000000, species2: 'hybrid_4x', chr2: 'Chr01', start2: 2000000, end2: 10000000, geneCount: 46, identity: 96.5 },
 { id: 'SB007', species1: 'tulipifera', chr1: 'Chr01', start1: 1200000, end1: 5300000, species2: 'hybrid_2x', chr2: 'Chr01', start2: 1100000, end2: 5100000, geneCount: 44, identity: 96.2 },
 ],
 genePairs: [
 { gene1: 'Lchi00001', gene2: 'Ltul00001', block: 'SB001', identity: 95.6, ks: 0.12 },
 { gene1: 'Lchi00025', gene2: 'Ltul00028', block: 'SB001', identity: 92.3, ks: 0.15 },
 { gene1: 'Lchi00089', gene2: 'Ltul00092', block: 'SB003', identity: 89.7, ks: 0.18 },
 { gene1: 'Lchi00156', gene2: 'Ltul00159', block: 'SB003', identity: 94.2, ks: 0.11 },
 { gene1: 'Lchi00234', gene2: 'Ltul00238', block: 'SB004', identity: 97.1, ks: 0.08 },
 ]
 };

 // floral scent metabolism feature data (Real Data: data/tools/floral_scent.json)
 const floralScentData = {
 compounds: [
 { id: 'VOC001', name: 'beta-Elemene', nameEn: 'β-Elemene', category: 'sesquiterpenes', abundance: { chinense: 45.6, tulipifera: 38.9, hybrid_2x: 62.3, hybrid_4x: 89.5 }, aroma: 'Floral Scent', genes: ['Lchi00025', 'Lchi00456'] },
 { id: 'VOC002', name: 'alpha-Pinene', nameEn: 'α-Pinene', category: 'monoterpenes', abundance: { chinense: 23.4, tulipifera: 28.7, hybrid_2x: 35.6, hybrid_4x: 52.3 }, aroma: 'pine-like scent', genes: ['Lchi00025'] },
 { id: 'VOC003', name: 'linalool', nameEn: 'Linalool', category: 'monoterpene alcohols', abundance: { chinense: 67.8, tulipifera: 72.3, hybrid_2x: 98.5, hybrid_4x: 145.6 }, aroma: 'floral sweet scent', genes: ['Lchi00457', 'Lchi00458'] },
 { id: 'VOC004', name: 'beta-Caryophyllene', nameEn: 'β-Caryophyllene', category: 'sesquiterpenes', abundance: { chinense: 34.5, tulipifera: 29.8, hybrid_2x: 48.9, hybrid_4x: 72.3 }, aroma: 'woody and spicy scent', genes: ['Lchi00456'] },
 { id: 'VOC005', name: 'nerolidol', nameEn: 'Nerolidol', category: 'sesquiterpenes', abundance: { chinense: 12.3, tulipifera: 15.6, hybrid_2x: 23.4, hybrid_4x: 38.9 }, aroma: 'floral woody scent', genes: ['Lchi00459'] },
 { id: 'VOC006', name: 'geraniol', nameEn: 'Geraniol', category: 'monoterpene alcohols', abundance: { chinense: 56.7, tulipifera: 62.3, hybrid_2x: 78.9, hybrid_4x: 112.3 }, aroma: 'rose-like scent', genes: ['Lchi00460'] },
 { id: 'VOC007', name: 'alpha-Farnesene', nameEn: 'α-Farnesene', category: 'sesquiterpenes', abundance: { chinense: 28.9, tulipifera: 25.6, hybrid_2x: 42.3, hybrid_4x: 65.8 }, aroma: 'green apple-like scent', genes: ['Lchi00461'] },
 { id: 'VOC008', name: 'myrcene', nameEn: 'Myrcene', category: 'monoterpenes', abundance: { chinense: 18.9, tulipifera: 22.3, hybrid_2x: 28.9, hybrid_4x: 42.3 }, aroma: 'herbal scent', genes: ['Lchi00025'] },
 ],
 pathwayGenes: [
 { id: 'Lchi00025', name: 'TPS-a', enzyme: 'terpene synthase', step: 'MEP/MVA → GPP/FPP → ', expression: { flower: 234.5, leaf: 45.6, stem: 23.4 } },
 { id: 'Lchi00456', name: 'TPS-b', enzyme: 'sesquiterpene synthase', step: 'FPP → sesquiterpenes', expression: { flower: 189.5, leaf: 34.5, stem: 18.9 } },
 { id: 'Lchi00457', name: 'TPS-g', enzyme: 'monoterpene synthase', step: 'GPP → monoterpenes', expression: { flower: 156.7, leaf: 28.9, stem: 15.6 } },
 { id: 'Lchi00458', name: 'LIS', enzyme: 'linalool synthase', step: 'GPP -> linalool', expression: { flower: 278.9, leaf: 12.3, stem: 8.9 } },
 { id: 'Lchi00459', name: 'NES', enzyme: 'nerolidol synthase', step: 'FPP -> nerolidol', expression: { flower: 145.6, leaf: 18.9, stem: 12.3 } },
 { id: 'Lchi00460', name: 'GES', enzyme: 'geraniol synthase', step: 'GPP -> geraniol', expression: { flower: 198.5, leaf: 25.6, stem: 15.6 } },
 { id: 'Lchi00461', name: 'AFS', enzyme: 'farnesene synthase', step: 'FPP -> alpha-Farnesene', expression: { flower: 112.3, leaf: 22.3, stem: 14.5 } },
 { id: 'Lchi00462', name: 'DXS', enzyme: 'MEP pathway initiating enzyme', step: 'pyruvate + GA3P -> DXP', expression: { flower: 89.5, leaf: 156.7, stem: 78.9 } },
 ],
 // floral scent feature descriptions
 aromaProfiles: {
 chinense: { dominant: 'fresh floral scent', notes: ['delicate', 'woody base note', 'slightly sweet note'], intensity: 3 },
 tulipifera: { dominant: 'rich sweet scent', notes: ['honey-like scent', 'Floral Scent', 'fruity scent'], intensity: 4 },
 hybrid_2x: { dominant: 'complex floral scent', notes: ['combines both parents', 'enhanced floral scent', 'sweet scent'], intensity: 5 },
 hybrid_4x: { dominant: 'strong floral scent', notes: ['rich and long-lasting', 'multi-layered', 'sweet'], intensity: 7 }
 }
 };

 // ==================== analysis tools components ====================

 // BLAST search tool
 function BlastTool() {
 const [sequence, setSequence] = useState('');
 const [blastProgram, setBlastProgram] = useState('blastn');
 const [database, setDatabase] = useState('nt');
 const [isSearching, setIsSearching] = useState(false);
 const [results, setResults] = useState(null);
 const [error, setError] = useState('');
 const [jobId, setJobId] = useState('');

 const exampleDNA = '>Liriodendron_query\nATGGCTAGCTCAGATCGATCGATCGATCGATCGATCGATCGATCGATCGATC\nGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGAATCGATCGAT';
 const exampleProtein = '>Liriodendron_protein\nMASSDRSIDIDIDIDIDIDIDIDIDIDDIDIDIDIDIDIDIDIDID';

 const handleNCBIBlast = async () => {
 if (!sequence.trim()) { setError('Please enter a query sequence'); return; }
 const cleanSeq = sequence.replace(/^>.*\n/gm, '').replace(/\s/g, '');
 if (cleanSeq.length < 10) { setError('Sequence is too short'); return; }

 setError('');
 setIsSearching(true);
 setResults(null);

 try {
 // submit BLAST job
 const putUrl = `https://blast.ncbi.nlm.nih.gov/blast/Blast.cgi?CMD=Put&PROGRAM=${blastProgram}&DATABASE=${database}&QUERY=${encodeURIComponent(sequence)}`;
 const putRes = await fetch(putUrl);
 const putText = await putRes.text();

 const ridMatch = putText.match(/RID = (\w+)/);
 if (!ridMatch) throw new Error('Failed to submit BLAST job');

 const rid = ridMatch[1];
 setJobId(rid);

 // poll for results
 let attempts = 0;
 const maxAttempts = 60;

 const checkStatus = async () => {
 const getUrl = `https://blast.ncbi.nlm.nih.gov/blast/Blast.cgi?CMD=Get&FORMAT_TYPE=JSON2_S&RID=${rid}`;
 const getRes = await fetch(getUrl);
 const getText = await getRes.text();

 if (getText.includes('Status=WAITING')) {
 attempts++;
 if (attempts < maxAttempts) {
 setTimeout(checkStatus, 5000);
 } else {
 setError('BLAST job timed out; please view results later on the NCBI website');
 setIsSearching(false);
 }
 } else if (getText.includes('Status=READY')) {
 try {
 const jsonMatch = getText.match(/\{[\s\S]*\}/);
 if (jsonMatch) {
 const data = JSON.parse(jsonMatch[0]);
 setResults(data);
 }
 } catch (e) {
 setResults({ rid: rid, message: 'Results are ready; click the link below to view the full results at NCBI' });
 }
 setIsSearching(false);
 } else if (getText.includes('Status=FAILED') || getText.includes('Status=UNKNOWN')) {
 setError('BLAST job failed');
 setIsSearching(false);
 } else {
 attempts++;
 if (attempts < maxAttempts) setTimeout(checkStatus, 5000);
 else { setIsSearching(false); setResults({ rid: rid, message: 'Please view the results at NCBI' }); }
 }
 };

 setTimeout(checkStatus, 3000);
 } catch (err) {
 setError('Submission failed: ' + err.message);
 setIsSearching(false);
 }
 };

 return (
 <div className="space-y-6">
 <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
 <p className="text-gray-800 text-sm flex items-center gap-2">
 <Icon name="info" size={16} />
 This tool connects directly to NCBI BLAST to search for similar sequences in global nucleotide/protein databases
 </p>
 </div>

 <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
 <div className="lg:col-span-2">
 <label className="block text-gray-800 text-sm mb-2">Input sequence (FASTA format)</label>
 <textarea value={sequence} onChange={(e) => setSequence(e.target.value)} placeholder={">sequence_name\nATCGATCGATCG..."} className="w-full h-48 px-4 py-3 bg-white border border-emerald-700/50 rounded-xl text-gray-800 font-mono text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none" />
 <div className="mt-2 flex gap-4">
 <button onClick={() => setSequence(exampleDNA)} className="text-xs text-gray-800 hover:text-gray-800">Load DNA example</button>
 <button onClick={() => setSequence(exampleProtein)} className="text-xs text-gray-800 hover:text-gray-800">Load protein example</button>
 </div>
 </div>
 <div className="space-y-4">
 <div>
 <label className="block text-gray-800 text-sm mb-2">BLAST program</label>
 <select value={blastProgram} onChange={(e) => setBlastProgram(e.target.value)} className="w-full px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm">
 <option value="blastn">BLASTN (Nucleotide→Nucleotide)</option>
 <option value="blastp">BLASTP (protein to protein)</option>
 <option value="blastx">BLASTX (nucleotide to protein)</option>
 <option value="tblastn">TBLASTN (protein to nucleotide)</option>
 </select>
 </div>
 <div>
 <label className="block text-gray-800 text-sm mb-2">database</label>
 <select value={database} onChange={(e) => setDatabase(e.target.value)} className="w-full px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm">
 <option value="nt">nt (nucleotide collection)</option>
 <option value="nr">nr (protein collection)</option>
 <option value="refseq_rna">RefSeq RNA</option>
 <option value="refseq_protein">RefSeq Protein</option>
 <option value="swissprot">SwissProt</option>
 </select>
 </div>
 <button onClick={handleNCBIBlast} disabled={isSearching} className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-gray-800 rounded-xl font-medium transition-all flex items-center justify-center gap-2">
 {isSearching? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div><span>Processing at NCBI...</span></>): (<><Icon name="search" size={18} /><span>Submit to NCBI BLAST</span></>)}
 </button>
 </div>
 </div>

 {error && <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-600 text-sm">{error}</div>}

 {jobId && (
 <div className="p-4 bg-white border border-emerald-700/30 rounded-xl">
 <p className="text-gray-800 text-sm mb-2">Job ID: <span className="font-mono text-gray-800">{jobId}</span></p>
 <a href={`https://blast.ncbi.nlm.nih.gov/Blast.cgi?CMD=Get&RID=${jobId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-gray-800 rounded-lg text-sm transition-all">
 <Icon name="external-link" size={16} />View full results at NCBI
 </a>
 </div>
 )}

 {results && results.BlastOutput2 && (
 <div className="space-y-4 animate-fade-in">
 <h3 className="text-gray-800 font-semibold flex items-center gap-2">
 <Icon name="list" className="text-gray-800" size={20} />BLAST results
 </h3>
 <div className="space-y-3 max-h-96 overflow-y-auto">
 {results.BlastOutput2?.[0]?.report?.results?.search?.hits?.slice(0, 20).map((hit, idx) => (
 <div key={idx} className="p-4 bg-white border border-emerald-700/30 rounded-xl">
 <h4 className="text-gray-800 font-medium text-sm mb-1">{hit.description?.[0]?.title || 'Unknown'}</h4>
 <p className="text-gray-700 text-xs mb-2">Accession: {hit.description?.[0]?.accession}</p>
 <div className="flex gap-4 text-xs">
 <span className="text-gray-800">Score: {hit.hsps?.[0]?.bit_score?.toFixed(1)}</span>
 <span className="text-gray-800">E-value: {hit.hsps?.[0]?.evalue}</span>
 <span className="text-gray-800">Identity: {((hit.hsps?.[0]?.identity / hit.hsps?.[0]?.align_len) * 100).toFixed(1)}%</span>
 </div>
 </div>
 ))}
 </div>
 </div>
 )}
 </div>
 );
 }

 // UniProt protein database query tool
 function UniProtTool() {
 const [query, setQuery] = useState('');
 const [searchType, setSearchType] = useState('protein');
 const [organism, setOrganism] = useState('');
 const [results, setResults] = useState(null);
 const [isSearching, setIsSearching] = useState(false);
 const [selectedEntry, setSelectedEntry] = useState(null);

 const searchUniProt = async () => {
 if (!query.trim()) return;
 setIsSearching(true);
 setResults(null);
 setSelectedEntry(null);

 try {
 let searchQuery = query;
 if (organism) searchQuery += ` AND organism_name:${organism}`;

 const url = `https://rest.uniprot.org/uniprotkb/search?query=${encodeURIComponent(searchQuery)}&size=20&format=json`;
 const res = await fetch(url);
 const data = await res.json();
 setResults(data.results || []);
 } catch (err) {
 setResults({ error: err.message });
 }
 setIsSearching(false);
 };

 const getEntryDetail = async (accession) => {
 try {
 const res = await fetch(`https://rest.uniprot.org/uniprotkb/${accession}.json`);
 const data = await res.json();
 setSelectedEntry(data);
 } catch (err) {
 console.error(err);
 }
 };

 return (
 <div className="space-y-6">
 <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl">
 <p className="text-gray-800 text-sm flex items-center gap-2">
 <Icon name="info" size={16} />
 This tool connects to UniProt to query protein sequences, functional annotations, and structure information
 </p>
 </div>

 <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
 <div className="lg:col-span-2 space-y-4">
 <div>
 <label className="block text-gray-800 text-sm mb-2">Search proteins (name, gene, or function keyword)</label>
 <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="TPS, terpene synthase, AP2/ERF..." className="w-full px-4 py-3 bg-white border border-orange-700/50 rounded-xl text-gray-800 text-sm" onKeyPress={(e) => e.key === 'Enter' && searchUniProt()} />
 </div>
 <div className="flex gap-3 flex-wrap">
 <select value={organism} onChange={(e) => setOrganism(e.target.value)} className="px-3 py-2 bg-white border border-orange-700/50 rounded-lg text-gray-800 text-sm">
 <option value="">All species</option>
 <option value="Arabidopsis">Arabidopsis</option>
 <option value="Oryza">rice</option>
 <option value="Populus">poplar</option>
 <option value="Magnolia">Magnolia</option>
 </select>
 <div className="flex gap-2">
 <button onClick={() => setQuery('terpene synthase')} className="px-3 py-2 text-xs bg-white text-gray-800 rounded-lg hover:bg-orange-700/50">terpene synthase</button>
 <button onClick={() => setQuery('AP2/ERF transcription factor')} className="px-3 py-2 text-xs bg-white text-gray-800 rounded-lg hover:bg-orange-700/50">AP2/ERF</button>
 <button onClick={() => setQuery('MADS-box')} className="px-3 py-2 text-xs bg-white text-gray-800 rounded-lg hover:bg-orange-700/50">MADS-box</button>
 </div>
 </div>
 </div>
 <div>
 <button onClick={searchUniProt} disabled={isSearching} className="w-full py-3 bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 text-gray-800 rounded-xl font-medium transition-all flex items-center justify-center gap-2">
 {isSearching? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>Searching...</>): (<><Icon name="search" size={18} />Search UniProt</>)}
 </button>
 <a href="https://www.uniprot.org/" target="_blank" rel="noopener noreferrer" className="block mt-3 text-center text-xs text-gray-800 hover:underline">Open UniProt website →</a>
 </div>
 </div>

 {results &&!results.error && results.length > 0 && (
 <div className="space-y-4 animate-fade-in">
 <p className="text-gray-800 text-sm">Found {results.length} results</p>
 <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto">
 {results.map((entry, idx) => (
 <div key={idx} className="p-4 bg-white border border-orange-700/30 rounded-xl hover:border-orange-500/50 transition-all">
 <div className="flex justify-between items-start mb-2">
 <div>
 <h4 className="text-gray-800 font-medium">{entry.proteinDescription?.recommendedName?.fullName?.value || entry.uniProtkbId}</h4>
 <p className="text-gray-800 font-mono text-sm">{entry.primaryAccession}</p>
 </div>
 <span className={`px-2 py-1 rounded text-xs ${entry.entryType === 'UniProtKB reviewed (Swiss-Prot)'? 'bg-yellow-500/20 text-gray-800': 'bg-gray-500/20 text-gray-800'}`}>
 {entry.entryType === 'UniProtKB reviewed (Swiss-Prot)'? 'Swiss-Prot': 'TrEMBL'}
 </span>
 </div>
 <p className="text-gray-700 text-sm mb-2">{entry.organism?.scientificName}</p>
 {entry.genes?.[0] && <p className="text-gray-800 text-xs mb-2">gene: {entry.genes[0].geneName?.value}</p>}
 <div className="flex gap-2 mt-3">
 <a href={`https://www.uniprot.org/uniprotkb/${entry.primaryAccession}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 text-xs bg-orange-700/40 text-gray-800 rounded hover:bg-orange-700/60 flex items-center gap-1">
 <Icon name="external-link" size={12} />Details
 </a>
 <a href={`https://www.uniprot.org/uniprotkb/${entry.primaryAccession}.fasta`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 text-xs bg-orange-700/40 text-gray-800 rounded hover:bg-orange-700/60">FASTA</a>
 <a href={`https://alphafold.ebi.ac.uk/entry/${entry.primaryAccession}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 text-xs bg-blue-700/40 text-gray-800 rounded hover:bg-blue-700/60">AlphaFold</a>
 </div>
 </div>
 ))}
 </div>
 </div>
 )}

 {results && results.error && <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-600 text-sm">{results.error}</div>}
 {results &&!results.error && results.length === 0 && <div className="text-center py-8 text-gray-700">No related proteins found</div>}
 {!results && <div className="flex items-center justify-center h-48 text-gray-800/50"><Icon name="database" size={48} className="opacity-30" /><p className="ml-4">Enter keywords to search the UniProt protein database</p></div>}
 </div>
 );
 }

 // protein structure prediction and visualization(ESMFold, )
 function ProteinStructureTool() {
 const src = "assets/index-embedded-01.html?v=en-20260806";
 return (
 <div className="space-y-4">
 <div className="p-4 bg-emerald-500/10 border border-emerald-700/30 rounded-xl">
 <p className="text-gray-800 text-sm flex items-center gap-2">
 <Icon name="info" size={16} />
 This module integrates ESMFold protein structure prediction and 3D visualization(locally embedded version)
 </p>
 </div>
 <div className="w-full" style={{ height: '70vh' }}>
 <iframe
 title="ESMFold Protein Structure"
 src={src}
 className="w-full h-full rounded-xl border border-emerald-700/30"
 />
 </div>
 </div>
 );
 }

// genome browser
 function GenomeBrowser() {
 const [toolSpecies, setToolSpecies] = useState('chinense');
 const [selectedChr, setSelectedChr] = useState('Chr01');
 const [viewStart, setViewStart] = useState(1000000);
 const [viewEnd, setViewEnd] = useState(6000000);
 const [selectedGene, setSelectedGene] = useState(null);

 const genomeRegions = genomeRegionsBySpecies[toolSpecies];
 const species = speciesConfig[toolSpecies];
 const chrData = genomeRegions[selectedChr] || { length: 10000000, genes: [] };
 const viewWidth = viewEnd - viewStart;
 const scale = 800 / viewWidth;

 const visibleGenes = chrData.genes.filter(g => (g.start >= viewStart && g.start <= viewEnd) || (g.end >= viewStart && g.end <= viewEnd) || (g.start <= viewStart && g.end >= viewEnd));

 const handleZoom = (factor) => {
 const center = (viewStart + viewEnd) / 2;
 const newWidth = viewWidth * factor;
 setViewStart(Math.max(0, center - newWidth / 2));
 setViewEnd(Math.min(chrData.length, center + newWidth / 2));
 };

 const handlePan = (direction) => {
 const panAmount = viewWidth * 0.3;
 if (direction === 'left') { setViewStart(Math.max(0, viewStart - panAmount)); setViewEnd(Math.max(viewWidth, viewEnd - panAmount)); }
 else { setViewStart(Math.min(chrData.length - viewWidth, viewStart + panAmount)); setViewEnd(Math.min(chrData.length, viewEnd + panAmount)); }
 };

 // Reset view when species changes
 useEffect(() => {
 setSelectedChr('Chr01');
 setViewStart(1000000);
 setViewEnd(6000000);
 setSelectedGene(null);
 }, [toolSpecies]);

 const formatPos = (pos) => pos >= 1000000? (pos / 1000000).toFixed(2) + ' Mb': pos >= 1000? (pos / 1000).toFixed(1) + ' kb': pos + ' bp';

 return (
 <div className="space-y-4">
 <SpeciesSelector selectedSpecies={toolSpecies} onSelect={setToolSpecies} label="Browse species genome" />
 <div className="flex flex-wrap gap-4 items-center">
 <div>
 <label className="block text-gray-800 text-xs mb-1">Chromosomes</label>
 <select value={selectedChr} onChange={(e) => { setSelectedChr(e.target.value); setViewStart(0); setViewEnd(5000000); }} className="px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm">
 {Object.keys(genomeRegions).map(chr => <option key={chr} value={chr}>{chr}</option>)}
 </select>
 </div>
 <div>
 <label className="block text-gray-800 text-xs mb-1">Start position</label>
 <input type="number" value={viewStart} onChange={(e) => setViewStart(Number(e.target.value))} className="w-32 px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm" />
 </div>
 <div>
 <label className="block text-gray-800 text-xs mb-1">End position</label>
 <input type="number" value={viewEnd} onChange={(e) => setViewEnd(Number(e.target.value))} className="w-32 px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm" />
 </div>
 <div className="flex gap-2 mt-5">
 <button onClick={() => handlePan('left')} className="p-2 bg-white hover:bg-emerald-700/60 rounded-lg"><Icon name="chevron-left" size={18} className="text-gray-800" /></button>
 <button onClick={() => handleZoom(0.5)} className="p-2 bg-white hover:bg-emerald-700/60 rounded-lg"><Icon name="zoom-in" size={18} className="text-gray-800" /></button>
 <button onClick={() => handleZoom(2)} className="p-2 bg-white hover:bg-emerald-700/60 rounded-lg"><Icon name="zoom-out" size={18} className="text-gray-800" /></button>
 <button onClick={() => handlePan('right')} className="p-2 bg-white hover:bg-emerald-700/60 rounded-lg"><Icon name="chevron-right" size={18} className="text-gray-800" /></button>
 </div>
 </div>
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4 overflow-x-auto">
 <div className="relative h-8 border-b border-emerald-600/50 mb-2">
 <div className="absolute left-0 text-xs text-gray-800">{formatPos(viewStart)}</div>
 <div className="absolute left-1/2 transform -translate-x-1/2 text-xs text-gray-800">{formatPos(viewStart + viewWidth * 0.5)}</div>
 <div className="absolute right-0 text-xs text-gray-800">{formatPos(viewEnd)}</div>
 </div>
 <div className="relative h-6 bg-white rounded mb-4">
 <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-800">{selectedChr} ({formatPos(chrData.length)})</div>
 </div>
 <div className="relative h-20">
 <div className="absolute left-0 top-0 text-xs text-gray-800 -mt-4">Genes (+ strand)</div>
 <div className="relative h-8 mb-2">
 {visibleGenes.filter(g => g.strand === '+').map(gene => {
 const left = Math.max(0, (gene.start - viewStart) * scale);
 const width = Math.min(800, (gene.end - gene.start) * scale);
 return (
 <div key={gene.id} onClick={() => setSelectedGene(gene)} className="absolute h-6 bg-blue-500/70 hover:bg-blue-400 rounded cursor-pointer flex items-center justify-center text-xs text-gray-800 transition-colors" style={{ left: `${left}px`, width: `${Math.max(width, 20)}px`, top: '0' }} title={`${gene.id}: ${gene.name}`}>
 {width > 60 && <span className="truncate px-1">{gene.id}</span>}
 <div className="absolute -right-1 top-1/2 transform -translate-y-1/2 text-gray-800">▶</div>
 </div>
 );
 })}
 </div>
 <div className="absolute left-0 top-10 text-xs text-gray-800">Genes (- strand)</div>
 <div className="relative h-8 mt-6">
 {visibleGenes.filter(g => g.strand === '-').map(gene => {
 const left = Math.max(0, (gene.start - viewStart) * scale);
 const width = Math.min(800, (gene.end - gene.start) * scale);
 return (
 <div key={gene.id} onClick={() => setSelectedGene(gene)} className="absolute h-6 bg-red-500/70 hover:bg-red-400 rounded cursor-pointer flex items-center justify-center text-xs text-gray-800 transition-colors" style={{ left: `${left}px`, width: `${Math.max(width, 20)}px`, top: '0' }} title={`${gene.id}: ${gene.name}`}>
 <div className="absolute -left-1 top-1/2 transform -translate-y-1/2 text-red-600">◀</div>
 {width > 60 && <span className="truncate px-1">{gene.id}</span>}
 </div>
 );
 })}
 </div>
 </div>
 </div>
 {selectedGene && (
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-3">
 <h4 className="text-gray-800 font-semibold">{selectedGene.id}</h4>
 <button onClick={() => setSelectedGene(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
 <div><span className="text-gray-700">name</span><p className="text-gray-800">{selectedGene.name}</p></div>
 <div><span className="text-gray-700">position</span><p className="text-gray-800">{selectedChr}:{formatPos(selectedGene.start)}-{formatPos(selectedGene.end)}</p></div>
 <div><span className="text-gray-700"></span><p className="text-gray-800">{selectedGene.strand === '+'? 'plus strand (+)': 'minus strand (-)'}</p></div>
 <div><span className="text-gray-700">length</span><p className="text-gray-800">{formatPos(selectedGene.end - selectedGene.start)}</p></div>
 </div>
 </div>
 )}
 </div>
 );
 }

 // gene expression query tool
 function ExpressionTool() {
 // Embedded Gene Expression Explorer (external module)
 return (
 <div className="w-full">
 <div className="bg-white rounded-2xl border border-emerald-200 shadow-lg overflow-hidden">
 <div className="px-6 py-4 border-b border-emerald-100 flex items-center justify-between">
 <div>
 <h2 className="text-xl font-bold text-gray-900">geneExpressionQuery</h2>
 <p className="text-sm text-gray-600 mt-1">Gene Expression Explorer</p>
 </div>
 <a
 href="gene_expression_explorer.html?v=portal-2"
 target="_blank"
 rel="noopener noreferrer"
 className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
 title="inOpen in New Window"
 >
 Open in New Window ↗
 </a>
 </div>

 <div className="w-full" style={{ height: 'calc(100vh - 240px)' }}>
 <iframe
 src="gene_expression_explorer.html?v=portal-2"
 title="Gene Expression Explorer"
 className="w-full h-full"
 style={{ border: 0 }}
 loading="lazy"
 />
 </div>
 </div>
 </div>
 );
 }


 function SnpTool() {
 return (
 <div className="w-full space-y-5 snp-embed-panel">
 <div className="snp-summary-card bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 shadow-lg overflow-hidden">
 <div className="px-6 py-5 border-b border-emerald-100 flex flex-wrap items-start justify-between gap-4">
 <div>
 <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800 mb-2">Liriodendron WGS</p>
 <h2 className="text-2xl font-bold text-gray-900">Population SNP Analysis</h2>
 <p className="text-sm text-gray-600 mt-1">PRJNA893441 · 233 hybrid offspring from 25 families · median depth 5.27×</p>
 </div>
 <div className="flex flex-wrap gap-2">
 <a
 href="snp-analysis.html?v=atlas-layout-20261228#snp"
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition-all"
 >
 <Icon name="external-link" size={16} />Open in New Window
 </a>
 <a
 href="data/snp/strict_snp_filter_summary.tsv"
 download
 className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-sm font-semibold transition-all"
 >
 <Icon name="download" size={16} />Download filter summary
 </a>
 <a className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-semibold text-emerald-800 hover:bg-emerald-50" href="data/snp/PRJNA893441_counts.tsv" download>Chromosome counts</a>
 <a className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-semibold text-emerald-800 hover:bg-emerald-50" href="data/snp/PRJNA893441_depth.tsv" download>Depth by run</a>
 </div>
 </div>

 <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 md:p-5">
 <div className="snp-mini-stat bg-white rounded-xl border border-emerald-100 p-4">
 <p className="text-xs text-gray-500">Samples</p>
 <p className="text-2xl font-bold text-gray-900 mt-1">233</p>
 <p className="text-xs text-gray-500 mt-1">25 hybrid families</p>
 </div>
 <div className="snp-mini-stat bg-white rounded-xl border border-emerald-100 p-4">
 <p className="text-xs text-gray-500">strict-filtered SNPs</p>
 <p className="text-2xl font-bold text-gray-900 mt-1">42.9M</p>
 <p className="text-xs text-gray-500 mt-1">MAF≥0.05 · missing≤0.05</p>
 </div>
 <div className="snp-mini-stat bg-white rounded-xl border border-emerald-100 p-4">
 <p className="text-xs text-gray-500">LD-pruned SNP</p>
 <p className="text-2xl font-bold text-gray-900 mt-1">8.26M</p>
 <p className="text-xs text-gray-500 mt-1">--indep-pairwise 50 5 0.2</p>
 </div>
 <div className="snp-mini-stat bg-white rounded-xl border border-emerald-100 p-4">
 <p className="text-xs text-gray-500">density window</p>
 <p className="text-2xl font-bold text-gray-900 mt-1">14,639</p>
 <p className="text-xs text-gray-500 mt-1">100 kb window</p>
 </div>
 </div>
 </div>

 <div className="snp-frame-shell rounded-2xl overflow-hidden border border-emerald-200 bg-white shadow-lg">
 <iframe
 src="snp-analysis.html?v=atlas-layout-20261228#snp"
 title="Liriodendron SNP Analysis"
 className="w-full snp-dashboard-frame"
 style={{ border: 0, background: 'white' }}
 loading="lazy"
 />
 </div>
 </div>
 );
 }

 // miRNA target-gene prediction tool
 function MirnaTool() {
 const [toolSpecies, setToolSpecies] = useState('chinense');
 const [searchQuery, setSearchQuery] = useState('');
 const [selectedMirna, setSelectedMirna] = useState(null);
 const [viewMode, setViewMode] = useState('list');

 const mirnaData = mirnaDataBySpecies[toolSpecies];
 const species = speciesConfig[toolSpecies];

 const filteredMirnas = mirnaData.filter(m => m.id.toLowerCase().includes(searchQuery.toLowerCase()) || m.family.toLowerCase().includes(searchQuery.toLowerCase()) || m.function.toLowerCase().includes(searchQuery.toLowerCase()) || m.targetGenes.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())));

 return (
 <div className="space-y-6">
 <SpeciesSelector selectedSpecies={toolSpecies} onSelect={setToolSpecies} label="Query species" />
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[250px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search miRNA ID, family, or target gene..." className="w-full pl-10 pr-4 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
 </div>
 </div>
 <div className="flex gap-1 bg-white p-1 rounded-lg">
 <button onClick={() => setViewMode('list')} className={`px-3 py-1.5 rounded text-sm ${viewMode === 'list'? 'bg-emerald-600 text-white': 'text-gray-800 hover:text-gray-800'}`}>List</button>
 <button onClick={() => setViewMode('network')} className={`px-3 py-1.5 rounded text-sm ${viewMode === 'network'? 'bg-emerald-600 text-white': 'text-gray-800 hover:text-gray-800'}`}>Network</button>
 </div>
 </div>
 {viewMode === 'list'? (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 {filteredMirnas.map(mirna => (
 <div key={mirna.id} onClick={() => setSelectedMirna(mirna)} className={`p-4 rounded-xl border transition-all cursor-pointer ${selectedMirna?.id === mirna.id? 'bg-white border-emerald-500/50': 'bg-white border-emerald-700/30 hover:border-emerald-600/50'}`}>
 <div className="flex items-start justify-between mb-2">
 <div><h4 className="text-gray-800 font-medium">{mirna.id}</h4><p className="text-gray-800 text-xs">{mirna.family}</p></div>
 <span className="px-2 py-0.5 bg-cyan-500/20 text-gray-800 text-xs rounded">{mirna.targets.length} Target Gene</span>
 </div>
 <p className="text-gray-800/70 text-sm mb-2">{mirna.function}</p>
 <div className="font-mono text-xs text-gray-800 bg-white px-2 py-1 rounded">{mirna.sequence}</div>
 </div>
 ))}
 </div>
 ): (
 <div className="bg-white border border-emerald-700/30 rounded-xl p-6 min-h-[400px] relative">
 <svg width="100%" height="400" viewBox="0 0 600 400">
 {filteredMirnas.slice(0, 6).map((mirna, idx) => {
 const angle = (idx / 6) * Math.PI * 2;
 const x = 300 + Math.cos(angle) * 120;
 const y = 200 + Math.sin(angle) * 120;
 return (
 <g key={mirna.id}>
 {mirna.targetGenes.slice(0, 3).map((target, tidx) => {
 const tangle = angle + (tidx - 1) * 0.3;
 const tx = 300 + Math.cos(tangle) * 200;
 const ty = 200 + Math.sin(tangle) * 200;
 return (<g key={`${mirna.id}-${target}`}>
 <line x1={x} y1={y} x2={tx} y2={ty} stroke="rgba(52, 211, 153, 0.3)" strokeWidth="1" />
 <circle cx={tx} cy={ty} r={20} fill="rgba(52, 211, 153, 0.3)" stroke="#34D399" strokeWidth="1" />
 <text x={tx} y={ty} textAnchor="middle" dy="4" fill="#34D399" fontSize="7">{target}</text>
 </g>);
 })}
 <circle cx={x} cy={y} r={30} fill="rgba(0, 188, 212, 0.3)" stroke="#00BCD4" strokeWidth="2" className="cursor-pointer hover:fill-cyan-500/50" onClick={() => setSelectedMirna(mirna)} />
 <text x={x} y={y} textAnchor="middle" dy="4" fill="white" fontSize="8">{mirna.id.replace('lch-', '')}</text>
 </g>
 );
 })}
 </svg>
 <div className="absolute bottom-4 left-4 flex gap-4 text-xs text-gray-800">
 <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-cyan-500/50"></span> miRNA</span>
 <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500/50"></span> Target Gene</span>
 </div>
 </div>
 )}
 {selectedMirna && (
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-gray-800 font-semibold">{selectedMirna.id} details</h4>
 <button onClick={() => setSelectedMirna(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-3">
 <div><span className="text-gray-700 text-sm">sequence</span><p className="text-gray-800 font-mono bg-white px-2 py-1 rounded mt-1">{selectedMirna.sequence}</p></div>
 <div><span className="text-gray-700 text-sm">family</span><p className="text-gray-800">{selectedMirna.family}</p></div>
 <div><span className="text-gray-700 text-sm">function</span><p className="text-gray-800">{selectedMirna.function}</p></div>
 </div>
 <div className="space-y-3">
 <div><span className="text-gray-700 text-sm">Predicted target gene IDs</span><div className="flex flex-wrap gap-2 mt-1">{selectedMirna.targets.map(t => <span key={t} className="px-2 py-1 bg-white text-gray-800 text-xs rounded font-mono">{t}</span>)}</div></div>
 <div><span className="text-gray-700 text-sm">Target gene annotation</span><div className="flex flex-wrap gap-2 mt-1">{selectedMirna.targetGenes.map(t => <span key={t} className="px-2 py-1 bg-cyan-700/40 text-gray-800 text-xs rounded">{t}</span>)}</div></div>
 <div><span className="text-gray-700 text-sm">Tissue expression (TPM)</span><div className="grid grid-cols-4 gap-2 mt-1 text-xs">{Object.entries(selectedMirna.expression).map(([tissue, val]) => <div key={tissue} className="text-center"><div className="text-gray-800">{tissue}</div><div className="text-gray-800">{val}</div></div>)}</div></div>
 </div>
 </div>
 </div>
 )}
 </div>
 );
 }

 // ortholog analysis tools
 function OrthologTool() {
 const [searchQuery, setSearchQuery] = useState('');
 const [sortBy, setSortBy] = useState('identity');
 const [selectedOrtholog, setSelectedOrtholog] = useState(null);

 const filteredOrthologs = orthologData.filter(o =>
 o.lchiGene.toLowerCase().includes(searchQuery.toLowerCase()) ||
 o.ltulGene.toLowerCase().includes(searchQuery.toLowerCase()) ||
 o.lhyb2Gene.toLowerCase().includes(searchQuery.toLowerCase()) ||
 o.lhyb4Gene.toLowerCase().includes(searchQuery.toLowerCase()) ||
 o.annotation.toLowerCase().includes(searchQuery.toLowerCase())
 ).sort((a, b) => {
 if (sortBy === 'identity') return b.identity - a.identity;
 if (sortBy === 'evalue') return parseFloat(a.evalue) - parseFloat(b.evalue);
 return a.lchiGene.localeCompare(b.lchiGene);
 });

 return (
 <div className="space-y-6">
 <div className="p-3 bg-white border border-emerald-700/30 rounded-xl">
 <p className="text-gray-800 text-sm">Ortholog comparison among four species/types: Liriodendron chinense, Liriodendron tulipifera, hybriddiploid, hybridtetraploid</p>
 </div>
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[250px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search gene IDs or annotations..." className="w-full pl-10 pr-4 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
 </div>
 </div>
 <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm">
 <option value="identity">Sort by identity</option>
 <option value="evalue">E-valuesort</option>
 <option value="gene">Gene IDsort</option>
 </select>
 </div>
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead><tr className="text-gray-800 text-left border-b border-emerald-700/50">
 <th className="py-3 px-2">Liriodendron chinense</th>
 <th className="py-3 px-2">Liriodendron tulipifera</th>
 <th className="py-3 px-2">hybrid(2x)</th>
 <th className="py-3 px-2">hybrid(4x)</th>
 <th className="py-3 px-2">annotation</th>
 <th className="py-3 px-2"></th>
 <th className="py-3 px-2">E-value</th>
 <th className="py-3 px-2">Actions</th>
 </tr></thead>
 <tbody className="divide-y divide-emerald-700/30">
 {filteredOrthologs.map((orth, idx) => (
 <tr key={idx} className="hover:bg-white transition-colors">
 <td className="py-3 px-2 font-mono text-gray-800 text-xs">{orth.lchiGene}</td>
 <td className="py-3 px-2 font-mono text-gray-800 text-xs">{orth.ltulGene}</td>
 <td className="py-3 px-2 font-mono text-gray-800 text-xs">{orth.lhyb2Gene}</td>
 <td className="py-3 px-2 font-mono text-gray-800 text-xs">{orth.lhyb4Gene}</td>
 <td className="py-3 px-2 text-gray-700 text-xs">{orth.annotation}</td>
 <td className="py-3 px-2">
 <div className="flex items-center gap-2">
 <div className="w-12 h-2 bg-white rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${orth.identity}%` }} /></div>
 <span className="text-gray-800 text-xs">{orth.identity}%</span>
 </div>
 </td>
 <td className="py-3 px-2 font-mono text-gray-800 text-xs">{orth.evalue}</td>
 <td className="py-3 px-2"><button onClick={() => setSelectedOrtholog(orth)} className="text-gray-800 hover:text-gray-800"><Icon name="eye" size={16} /></button></td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 {selectedOrtholog && (
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-gray-800 font-semibold">genomeDetails</h4>
 <button onClick={() => setSelectedOrtholog(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
 <div className="p-3 bg-white border border-green-700/30 rounded-lg text-center"><p className="text-gray-800 text-xs mb-1">L. chinense</p><p className="text-gray-800 font-mono text-sm">{selectedOrtholog.lchiGene}</p></div>
 <div className="p-3 bg-white border border-yellow-700/30 rounded-lg text-center"><p className="text-gray-800 text-xs mb-1">L. tulipifera</p><p className="text-gray-800 font-mono text-sm">{selectedOrtholog.ltulGene}</p></div>
 <div className="p-3 bg-white border border-orange-700/30 rounded-lg text-center"><p className="text-gray-800 text-xs mb-1">Hybrid (2x)</p><p className="text-gray-800 font-mono text-sm">{selectedOrtholog.lhyb2Gene}</p></div>
 <div className="p-3 bg-white border border-purple-700/30 rounded-lg text-center"><p className="text-gray-800 text-xs mb-1">Hybrid (4x)</p><p className="text-gray-800 font-mono text-sm">{selectedOrtholog.lhyb4Gene}</p></div>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
 <div><span className="text-gray-700">functional annotation</span><p className="text-gray-800">{selectedOrtholog.annotation}</p></div>
 <div><span className="text-gray-700">sequence</span><p className="text-gray-800">{selectedOrtholog.identity}%</p></div>
 <div><span className="text-gray-700">alignment length</span><p className="text-gray-800">{selectedOrtholog.alignLength} aa</p></div>
 <div><span className="text-gray-700">E-value</span><p className="text-gray-800 font-mono">{selectedOrtholog.evalue}</p></div>
 </div>
 </div>
 )}
 <p className="text-gray-700 text-sm"> {filteredOrthologs.length} gene</p>
 </div>
 );
 }

 // GO and KEGG annotation lookuptool (iframe)
 function GoKeggTool() {
 return (
 <div style={{width: '100%', height: '85vh', borderRadius: '12px', overflow: 'hidden', border: '1px solid rgba(5,150,105,0.2)'}}>
 <iframe
 src="tool.html"
 style={{width: '100%', height: '100%', border: 'none', borderRadius: '12px'}}
 title="GO and KEGG annotation lookup"
 />
 </div>
 );
 }

 // metabolismpathwayQuerytool
 function PathwayTool() {
 const [toolSpecies, setToolSpecies] = useState('chinense');
 const [searchQuery, setSearchQuery] = useState('');
 const [selectedCategory, setSelectedCategory] = useState('all');
 const [selectedPathway, setSelectedPathway] = useState(null);
 const [geneSearch, setGeneSearch] = useState('');
 const [geneSearchResult, setGeneSearchResult] = useState(null);

 const species = speciesConfig[toolSpecies];
 const pathwayData = pathwayDataBySpecies[toolSpecies];
 const pathwayGenes = pathwayGenesBySpecies[toolSpecies];
 const keggAnnotation = keggAnnotationBySpecies[toolSpecies];

 const categories = [...new Set(pathwayData.map(p => p.category))];

 const filteredPathways = pathwayData.filter(p => {
 const matchSearch = searchQuery === '' || p.name.includes(searchQuery) || p.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) || p.id.toLowerCase().includes(searchQuery.toLowerCase());
 const matchCategory = selectedCategory === 'all' || p.category === selectedCategory;
 return matchSearch && matchCategory;
 });

 const searchGenePathway = () => {
 const gene = geneSearch.trim();
 if (!gene) return;
 const annotations = keggAnnotation[gene];
 if (annotations && annotations.length > 0) {
 setGeneSearchResult({ gene, pathways: annotations });
 } else {
 setGeneSearchResult({ gene, pathways: [] });
 }
 };

 return (
 <div className="space-y-6">
 <SpeciesSelector selectedSpecies={toolSpecies} onSelect={(s) => { setToolSpecies(s); setSelectedPathway(null); setGeneSearchResult(null); }} label="Select Species" />

 {/* geneQuerypathway */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <h3 className="text-gray-800 font-semibold mb-3 flex items-center gap-2"><Icon name="search" className="text-gray-800" size={18} />Gene IDQuerypathway</h3>
 <div className="flex gap-2 flex-wrap">
 <input type="text" value={geneSearch} onChange={(e) => setGeneSearch(e.target.value)} placeholder={`InputGene ID, such as ${species.prefix}00001`} className="flex-1 min-w-[200px] px-4 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 font-mono text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" onKeyPress={(e) => e.key === 'Enter' && searchGenePathway()} />
 <button onClick={searchGenePathway} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm flex items-center gap-2"><Icon name="search" size={16} />Query</button>
 </div>
 {geneSearchResult && (
 <div className="mt-3 animate-fade-in">
 {geneSearchResult.pathways.length > 0? (
 <div className="space-y-2">
 <p className="text-gray-800 text-sm">gene <span className={`font-mono ${species.textColor}`}>{geneSearchResult.gene}</span> involved in the following pathways: </p>
 <div className="flex flex-wrap gap-2">
 {geneSearchResult.pathways.map((p, i) => (
 <div key={i} className="px-3 py-2 bg-white rounded-lg">
 <p className="text-gray-800 font-mono text-xs">{p.pathwayId}</p>
 <p className="text-gray-800 text-sm">{p.pathway}</p>
 <p className="text-gray-700 text-xs">KO: {p.ko} ({p.koName})</p>
 </div>
 ))}
 </div>
 </div>
 ): (
 <p className="text-gray-700 text-sm">not foundgene {geneSearchResult.gene} of KEGGannotation</p>
 )}
 </div>
 )}
 </div>

 {/* pathwaybrowse */}
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[200px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="SearchpathwaynameorID..." className="w-full pl-10 pr-4 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
 </div>
 </div>
 <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm">
 <option value="all">Alltaxonomy</option>
 {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
 </select>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
 {filteredPathways.map((pathway, idx) => (
 <div key={idx} onClick={() => setSelectedPathway(pathway)} className={`p-4 rounded-xl border cursor-pointer transition-all ${selectedPathway?.id === pathway.id? 'bg-white border-emerald-500': 'bg-white border-emerald-700/30 hover:border-emerald-600/50'}`}>
 <div className="flex items-start justify-between mb-2">
 <span className="px-2 py-0.5 rounded text-xs bg-cyan-700/40 text-gray-800 font-mono">{pathway.id}</span>
 <span className="px-2 py-0.5 rounded text-xs bg-emerald-700/50 text-gray-800">{pathway.category}</span>
 </div>
 <h4 className="text-gray-800 font-medium mb-1">{pathway.name}</h4>
 <p className="text-gray-700 text-xs italic mb-2">{pathway.nameEn}</p>
 <div className="flex items-center justify-between text-xs">
 <span className="text-gray-800">{pathway.geneCount} gene</span>
 <span className="text-gray-700">{pathway.enzymes.slice(0, 3).join(', ')}{pathway.enzymes.length > 3? '...': ''}</span>
 </div>
 </div>
 ))}
 </div>

 {selectedPathway && (
 <div className="bg-white border border-emerald-700/30 rounded-xl p-6 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h3 className="text-xl font-semibold text-gray-800">{selectedPathway.name}</h3>
 <button onClick={() => setSelectedPathway(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={20} /></button>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
 <div><span className="text-gray-700 text-sm">pathwayID</span><p className="text-gray-800 font-mono">{selectedPathway.id}</p></div>
 <div><span className="text-gray-700 text-sm">English</span><p className="text-gray-800 text-sm">{selectedPathway.nameEn}</p></div>
 <div><span className="text-gray-700 text-sm">Gene Count</span><p className="text-gray-800">{selectedPathway.geneCount}</p></div>
 <div><span className="text-gray-700 text-sm">taxonomy</span><p className="text-gray-800">{selectedPathway.category}</p></div>
 </div>
 <div className="mb-4">
 <span className="text-gray-700 text-sm">function</span>
 <p className="text-gray-800">{selectedPathway.description}</p>
 </div>
 <div className="mb-4">
 <span className="text-gray-700 text-sm">enzyme</span>
 <div className="flex flex-wrap gap-2 mt-1">
 {selectedPathway.enzymes.map(e => <span key={e} className="px-2 py-1 rounded text-xs bg-amber-700/40 text-gray-800">{e}</span>)}
 </div>
 </div>
 {pathwayGenes[selectedPathway.id] && (
 <div className="mb-4">
 <span className="text-gray-700 text-sm">pathwaygene(partial)</span>
 <div className="flex flex-wrap gap-1 mt-1">
 {pathwayGenes[selectedPathway.id].map(g => <span key={g} className={`px-2 py-0.5 rounded text-xs font-mono ${species.bgColor} text-gray-800`}>{g}</span>)}
 </div>
 </div>
 )}
 <a href={`https://www.kegg.jp/pathway/${selectedPathway.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-gray-800 text-sm hover:bg-emerald-700/60"><Icon name="external-link" size={14} />inKEGGViewcompletepathway</a>
 </div>
 )}

 <p className="text-gray-700 text-sm"> {filteredPathways.length} metabolismpathway</p>
 </div>
 );
 }

 // ==================== toolcomponent ====================

 // heterosisAnalysis Tools
 function HeterosisTool() {
 const [selectedGene, setSelectedGene] = useState(null);
 const [sortBy, setSortBy] = useState('heterosis');
 const [filterCategory, setFilterCategory] = useState('all');
 const [searchQuery, setSearchQuery] = useState('');
 const [showChart, setShowChart] = useState(true);

 // heterosis
 const calculateHeterosis = (gene) => {
 const midParent = (gene.chinense + gene.tulipifera) / 2;
 const highParent = Math.max(gene.chinense, gene.tulipifera);
 const mph_2x = ((gene.hybrid_2x - midParent) / midParent * 100).toFixed(1); // mid-parent heterosis
 const hph_2x = ((gene.hybrid_2x - highParent) / highParent * 100).toFixed(1); // better-parent heterosis
 const mph_4x = ((gene.hybrid_4x - midParent) / midParent * 100).toFixed(1);
 const hph_4x = ((gene.hybrid_4x - highParent) / highParent * 100).toFixed(1);
 const ploidyEffect = ((gene.hybrid_4x - gene.hybrid_2x) / gene.hybrid_2x * 100).toFixed(1); // ploidyeffect
 return { midParent, highParent, mph_2x, hph_2x, mph_4x, hph_4x, ploidyEffect };
 };

 const categories = [...new Set(heterosisData.genes.map(g => g.category))];

 const processedGenes = heterosisData.genes.map(gene => ({...gene,...calculateHeterosis(gene)
 })).filter(g => {
 const matchCategory = filterCategory === 'all' || g.category === filterCategory;
 const matchSearch = searchQuery === '' ||
 g.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
 g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
 g.category.toLowerCase().includes(searchQuery.toLowerCase());
 return matchCategory && matchSearch;
 }).sort((a, b) => {
 if (sortBy === 'heterosis') return parseFloat(b.hph_2x) - parseFloat(a.hph_2x);
 if (sortBy === 'ploidy') return parseFloat(b.ploidyEffect) - parseFloat(a.ploidyEffect);
 return a.name.localeCompare(b.name);
 });

 const getHeterosisType = (hph) => {
 const val = parseFloat(hph);
 if (val > 20) return { type: 'better-parent heterosis', color: 'text-gray-800 bg-green-500/20' };
 if (val > 0) return { type: 'better-parent heterosis', color: 'text-gray-800 bg-emerald-500/20' };
 if (val > -10) return { type: 'mid-parent heterosis', color: 'text-gray-800 bg-yellow-500/20' };
 return { type: 'negative heterosis', color: 'text-red-600 bg-red-500/20' };
 };

 // Preparing export data
 const exportData = processedGenes.map(g => ({
 gene_id: g.id, gene_name: g.name, category: g.category,
 chinense_expr: g.chinense, tulipifera_expr: g.tulipifera,
 hybrid_2x_expr: g.hybrid_2x, hybrid_4x_expr: g.hybrid_4x,
 mid_parent: g.midParent.toFixed(1), high_parent: g.highParent.toFixed(1),
 mph_2x: g.mph_2x, hph_2x: g.hph_2x, mph_4x: g.mph_4x, hph_4x: g.hph_4x,
 ploidy_effect: g.ploidyEffect, heterosis_type: getHeterosisType(g.hph_2x).type
 }));

 // statisticstypeused for
 const heterosisTypeCounts = processedGenes.reduce((acc, g) => {
 const type = getHeterosisType(g.hph_2x).type;
 acc[type] = (acc[type] || 0) + 1;
 return acc;
 }, {});

 return (
 <div className="space-y-6">
 <div className="bg-gradient-to-r from-emerald-800/40 to-teal-800/40 border border-emerald-700/30 rounded-xl p-4">
 <h3 className="text-gray-800 font-semibold mb-2 flex items-center gap-2">
 <Icon name="trending-up" className="text-gray-800" size={20} />
 heterosis - Heterosis Analysis
 </h3>
 <p className="text-gray-700 text-sm">comparisonhybrid(2x/4x)andparent(Liriodendron chinense/Liriodendron tulipifera) of geneExpressiondifference, heterosiseffect</p>
 </div>

 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[200px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search GenesID, nameorCategory..." className="w-full pl-10 pr-4 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
 </div>
 </div>
 <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm">
 <option value="all">AllCategory</option>
 {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
 </select>
 <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 bg-white border border-emerald-700/50 rounded-lg text-gray-800 text-sm">
 <option value="heterosis">heterosissort</option>
 <option value="ploidy">sort by ploidy effect</option>
 <option value="name">Gene Namesort</option>
 </select>
 <button onClick={() => setShowChart(!showChart)} className={`px-3 py-2 rounded-lg text-sm ${showChart? 'bg-emerald-600 text-white': 'bg-white text-gray-800'}`}>
 <Icon name="bar-chart-2" size={16} />
 </button>
 <DownloadButtons data={exportData} filename="heterosis_analysis" formats={['csv', 'json', 'tsv']} />
 </div>

 {/* visualization */}
 {showChart && (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 font-medium mb-3">heterosistypedistribution</h4>
 <div className="chart-container h-48">
 <PieChart
 data={Object.values(heterosisTypeCounts)}
 labels={Object.keys(heterosisTypeCounts)}
 colors={['rgba(52, 211, 153, 0.7)', 'rgba(110, 231, 183, 0.7)', 'rgba(234, 179, 8, 0.7)', 'rgba(239, 68, 68, 0.7)']}
 />
 </div>
 </div>
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 font-medium mb-3">Top10 better-parent heterosisgene</h4>
 <div className="chart-container h-48">
 <BarChart
 data={processedGenes.slice(0, 10).map(g => parseFloat(g.hph_2x))}
 labels={processedGenes.slice(0, 10).map(g => g.name.substring(0, 8))}
 horizontal={true}
 />
 </div>
 </div>
 </div>
 )}

 {/* Expression Comparison Chart */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 font-medium mb-4">Expression Comparison Chart</h4>
 <div className="space-y-3">
 {processedGenes.slice(0, 6).map(gene => {
 const maxVal = Math.max(gene.chinense, gene.tulipifera, gene.hybrid_2x, gene.hybrid_4x);
 return (
 <div key={gene.id} className="flex items-center gap-3" onClick={() => setSelectedGene(gene)}>
 <div className="w-20 text-xs text-gray-800 truncate cursor-pointer hover:text-gray-800">{gene.name}</div>
 <div className="flex-1 flex gap-1 h-6">
 <div className="bg-green-500/70 rounded-l" style={{ width: `${gene.chinense / maxVal * 100}%` }} title={`L.chi: ${gene.chinense}`}></div>
 <div className="bg-yellow-500/70" style={{ width: `${gene.tulipifera / maxVal * 100}%` }} title={`L.tul: ${gene.tulipifera}`}></div>
 <div className="bg-orange-500/70" style={{ width: `${gene.hybrid_2x / maxVal * 100}%` }} title={`2x: ${gene.hybrid_2x}`}></div>
 <div className="bg-purple-500/70 rounded-r" style={{ width: `${gene.hybrid_4x / maxVal * 100}%` }} title={`4x: ${gene.hybrid_4x}`}></div>
 </div>
 <div className={`w-16 text-xs text-right ${parseFloat(gene.hph_2x) > 0? 'text-gray-800': 'text-red-600'}`}>
 {gene.hph_2x > 0? '+': ''}{gene.hph_2x}%
 </div>
 </div>
 );
 })}
 </div>
 <div className="flex gap-4 mt-4 text-xs">
 <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500/70 rounded"></span>Liriodendron chinense</span>
 <span className="flex items-center gap-1"><span className="w-3 h-3 bg-yellow-500/70 rounded"></span>Liriodendron tulipifera</span>
 <span className="flex items-center gap-1"><span className="w-3 h-3 bg-orange-500/70 rounded"></span>hybrid 2x</span>
 <span className="flex items-center gap-1"><span className="w-3 h-3 bg-purple-500/70 rounded"></span>hybrid 4x</span>
 </div>
 </div>

 <p className="text-gray-800 text-sm"> {processedGenes.length} gene</p>

 {/* Data Table */}
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead><tr className="text-gray-800 text-left border-b border-emerald-700/50">
 <th className="py-2 px-2">gene</th>
 <th className="py-2 px-2">Category</th>
 <th className="py-2 px-2">medium</th>
 <th className="py-2 px-2">2xheterosis</th>
 <th className="py-2 px-2">4xheterosis</th>
 <th className="py-2 px-2">ploidyeffect</th>
 <th className="py-2 px-2">heterosistype</th>
 </tr></thead>
 <tbody className="divide-y divide-emerald-700/30">
 {processedGenes.map(gene => {
 const typeInfo = getHeterosisType(gene.hph_2x);
 return (
 <tr key={gene.id} className="hover:bg-white cursor-pointer" onClick={() => setSelectedGene(gene)}>
 <td className="py-2 px-2"><span className="font-mono text-gray-800">{gene.id}</span><br/><span className="text-gray-700 text-xs">{gene.name}</span></td>
 <td className="py-2 px-2 text-gray-800">{gene.category}</td>
 <td className="py-2 px-2 text-gray-800">{gene.midParent.toFixed(1)}</td>
 <td className="py-2 px-2"><span className={parseFloat(gene.hph_2x) > 0? 'text-gray-800': 'text-red-600'}>{gene.hph_2x > 0? '+': ''}{gene.hph_2x}%</span></td>
 <td className="py-2 px-2"><span className={parseFloat(gene.hph_4x) > 0? 'text-gray-800': 'text-red-600'}>{gene.hph_4x > 0? '+': ''}{gene.hph_4x}%</span></td>
 <td className="py-2 px-2"><span className="text-gray-800">+{gene.ploidyEffect}%</span></td>
 <td className="py-2 px-2"><span className={`px-2 py-0.5 rounded text-xs ${typeInfo.color}`}>{typeInfo.type}</span></td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>

 {selectedGene && (
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-gray-800 font-semibold">{selectedGene.name} heterosisDetails</h4>
 <button onClick={() => setSelectedGene(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-xs mb-1">L. chinense</p>
 <p className="text-gray-800 text-xl font-bold">{selectedGene.chinense}</p>
 </div>
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-xs mb-1">L. tulipifera</p>
 <p className="text-gray-800 text-xl font-bold">{selectedGene.tulipifera}</p>
 </div>
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-xs mb-1">Hybrid 2x</p>
 <p className="text-gray-800 text-xl font-bold">{selectedGene.hybrid_2x}</p>
 <p className="text-gray-800 text-xs">HPH: {selectedGene.hph_2x}%</p>
 </div>
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-xs mb-1">Hybrid 4x</p>
 <p className="text-gray-800 text-xl font-bold">{selectedGene.hybrid_4x}</p>
 <p className="text-gray-800 text-xs">HPH: {selectedGene.hph_4x}%</p>
 </div>
 </div>
 </div>
 )}
 </div>
 );
 }

 // ploidydosageeffectAnalysis Tools
 function PloidyDosageTool() {
 const [selectedGene, setSelectedGene] = useState(null);
 const [filterEffect, setFilterEffect] = useState('All');
 const [searchQuery, setSearchQuery] = useState('');
 const [showChart, setShowChart] = useState(true);

 const getDosageClass = (ratio) => {
 if (ratio < 0.9) return { type: 'dosage compensation', color: 'bg-blue-500/20 text-gray-800', desc: 'Expressionlower than expected' };
 if (ratio <= 1.1) return { type: 'normal dosage', color: 'bg-gray-500/20 text-gray-800', desc: 'dosage' };
 if (ratio <= 1.5) return { type: 'mild over-dosage', color: 'bg-yellow-500/20 text-gray-800', desc: 'higher than expected20-50%' };
 return { type: 'strong over-dosage', color: 'bg-green-500/20 text-gray-800', desc: 'higher than expected50%+' };
 };

 const effectTypes = ['All', 'dosage compensation', 'normal dosage', 'mild over-dosage', 'strong over-dosage'];

 const filteredGenes = ploidyDosageData.genes.filter(g => {
 const matchEffect = filterEffect === 'All' || getDosageClass(g.dosageRatio).type === filterEffect;
 const matchSearch = searchQuery === '' ||
 g.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
 g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
 g.function.toLowerCase().includes(searchQuery.toLowerCase());
 return matchEffect && matchSearch;
 });

 // statisticstype
 const stats = ploidyDosageData.genes.reduce((acc, g) => {
 const type = getDosageClass(g.dosageRatio).type;
 acc[type] = (acc[type] || 0) + 1;
 return acc;
 }, {});

 // Preparing export data
 const exportData = filteredGenes.map(g => ({
 gene_id: g.id, gene_name: g.name, function: g.function,
 expr_2x: g.expr_2x, expr_4x: g.expr_4x,
 dosage_ratio: g.dosageRatio, effect_type: getDosageClass(g.dosageRatio).type
 }));

 return (
 <div className="space-y-6">
 <div className="bg-gradient-to-r from-purple-800/40 to-pink-800/40 border border-purple-700/30 rounded-xl p-4">
 <h3 className="text-gray-800 font-semibold mb-2 flex items-center gap-2">
 <Icon name="layers-2" className="text-gray-800" size={20} />
 ploidydosageeffect - Ploidy Dosage Effect
 </h3>
 <p className="text-gray-700 text-sm">comparisondiploid(2x)andtetraploid(4x)hybrid of geneExpressiondosageeffect, 4xExpressionas2x of 2fold</p>
 </div>

 {/* SearchandFilter */}
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[200px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search GenesID, nameorfunction..." className="w-full pl-10 pr-4 py-2 bg-white border border-purple-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
 </div>
 </div>
 <button onClick={() => setShowChart(!showChart)} className={`px-3 py-2 rounded-lg text-sm ${showChart? 'bg-purple-600 text-white': 'bg-white text-gray-800'}`}>
 <Icon name="pie-chart" size={16} />
 </button>
 <DownloadButtons data={exportData} filename="ploidy_dosage_effect" formats={['csv', 'json', 'tsv']} />
 </div>

 {/* Statistic Cards */}
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
 {Object.entries(stats).map(([type, count]) => {
 const info = getDosageClass(type === 'strong over-dosage'? 2: type === 'mild over-dosage'? 1.3: type === 'normal dosage'? 1: 0.8);
 return (
 <div key={type} className={`p-4 rounded-xl border border-purple-700/30 ${info.color.replace('text-', 'bg-').replace('-300', '-100')}`}>
 <p className="text-sm text-gray-700">{type}</p>
 <p className="text-2xl font-bold text-gray-800">{count}</p>
 <p className="text-xs text-gray-700">{info.desc}</p>
 </div>
 );
 })}
 </div>

 {/* Chart Visualization */}
 {showChart && (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="bg-white border border-purple-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">dosageeffecttypedistribution</h4>
 <div className="chart-container h-48">
 <PieChart
 data={Object.values(stats)}
 labels={Object.keys(stats)}
 colors={['rgba(59, 130, 246, 0.7)', 'rgba(156, 163, 175, 0.7)', 'rgba(234, 179, 8, 0.7)', 'rgba(52, 211, 153, 0.7)']}
 />
 </div>
 </div>
 <div className="bg-white border border-purple-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">dosage-ratio distribution</h4>
 <div className="chart-container h-48">
 <BarChart
 data={filteredGenes.slice(0, 12).map(g => g.dosageRatio)}
 labels={filteredGenes.slice(0, 12).map(g => g.name.substring(0, 6))}
 />
 </div>
 </div>
 </div>
 )}

 <div className="flex flex-wrap gap-2">
 {effectTypes.map(type => (
 <button key={type} onClick={() => setFilterEffect(type)} className={`px-3 py-1.5 rounded-lg text-sm ${filterEffect === type? 'bg-purple-600 text-white': 'bg-white text-gray-800'}`}>
 {type}
 </button>
 ))}
 </div>

 {/* dosageeffectvisualization */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 font-medium mb-4">dosage-ratio distribution (4x/2x)</h4>
 <div className="relative h-8 bg-white rounded-full overflow-hidden mb-2">
 <div className="absolute left-0 top-0 bottom-0 w-1/4 bg-blue-500/30 border-r border-blue-400/50"></div>
 <div className="absolute left-1/4 top-0 bottom-0 w-1/4 bg-gray-500/30 border-r border-gray-400/50"></div>
 <div className="absolute left-2/4 top-0 bottom-0 w-1/4 bg-yellow-500/30 border-r border-yellow-400/50"></div>
 <div className="absolute left-3/4 top-0 bottom-0 w-1/4 bg-green-500/30"></div>
 {filteredGenes.map((gene, i) => (
 <div key={gene.id} className="absolute top-1 bottom-1 w-2 bg-white rounded-full cursor-pointer hover:bg-purple-400 transition-colors"
 style={{ left: `${Math.min(95, (gene.dosageRatio / 2) * 100)}%` }}
 title={`${gene.name}: ${gene.dosageRatio}`}
 onClick={() => setSelectedGene(gene)}
 ></div>
 ))}
 </div>
 <div className="flex justify-between text-xs text-gray-700">
 <span>0.5x (compensation)</span>
 <span>1.0x (Normal)</span>
 <span>1.5x (over-dosage)</span>
 <span>2.0x (strong over-dosage)</span>
 </div>
 </div>

 <p className="text-gray-800 text-sm"> {filteredGenes.length} gene</p>

 {/* Data Table */}
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead><tr className="text-gray-800 text-left border-b border-emerald-700/50">
 <th className="py-2 px-2">Gene ID</th>
 <th className="py-2 px-2">Gene Name</th>
 <th className="py-2 px-2">function</th>
 <th className="py-2 px-2">2xExpression</th>
 <th className="py-2 px-2">4xExpression</th>
 <th className="py-2 px-2">dosage ratio</th>
 <th className="py-2 px-2">effecttype</th>
 </tr></thead>
 <tbody className="divide-y divide-emerald-700/30">
 {filteredGenes.map(gene => {
 const info = getDosageClass(gene.dosageRatio);
 return (
 <tr key={gene.id} className="hover:bg-white cursor-pointer" onClick={() => setSelectedGene(gene)}>
 <td className="py-2 px-2 font-mono text-gray-800 text-xs">{gene.id}</td>
 <td className="py-2 px-2 text-gray-800">{gene.name}</td>
 <td className="py-2 px-2 text-gray-700 text-xs">{gene.function}</td>
 <td className="py-2 px-2 text-gray-800">{gene.expr_2x}</td>
 <td className="py-2 px-2 text-gray-800">{gene.expr_4x}</td>
 <td className="py-2 px-2 font-bold text-gray-800">{gene.dosageRatio}x</td>
 <td className="py-2 px-2"><span className={`px-2 py-0.5 rounded text-xs ${info.color}`}>{info.type}</span></td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>

 {selectedGene && (
 <div className="bg-white border border-purple-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-gray-800 font-semibold">{selectedGene.name} dosageeffectDetails</h4>
 <button onClick={() => setSelectedGene(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-3 gap-4">
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-xs mb-1">2x Expression</p>
 <p className="text-gray-800 text-2xl font-bold">{selectedGene.expr_2x}</p>
 </div>
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-xs mb-1">4x Expression</p>
 <p className="text-gray-800 text-2xl font-bold">{selectedGene.expr_4x}</p>
 </div>
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-xs mb-1">dosage ratio</p>
 <p className="text-gray-800 text-2xl font-bold">{selectedGene.dosageRatio}x</p>
 <p className="text-gray-800 text-xs">: 2.0x</p>
 </div>
 </div>
 <p className="mt-4 text-gray-700 text-sm">
 <strong>: </strong>{selectedGene.name}intetraploidmedium of Expressiondiploid of {selectedGene.dosageRatio}fold,
 {selectedGene.dosageRatio > 1.5? 'show of over-dosageeffect, canandfoldheterosis. ':
 selectedGene.dosageRatio < 0.9? 'showdosage compensationeffect, geneExpression. ':
 'genedosage. '}
 </p>
 </div>
 )}
 </div>
 );
 }

 // ExpressionnetworkAnalysis Tools
 function CoexpressionTool() {
 const [selectedModule, setSelectedModule] = useState('all');
 const [selectedNode, setSelectedNode] = useState(null);
 const [showHubOnly, setShowHubOnly] = useState(false);
 const [searchQuery, setSearchQuery] = useState('');
 const [showChart, setShowChart] = useState(true);

 const data = coexpressionData.chinense;
 const modules = data.modules;

 const filteredNodes = data.nodes.filter(n => {
 if (selectedModule!== 'all' && n.module!== selectedModule) return false;
 if (showHubOnly &&!n.hub) return false;
 if (searchQuery!== '') {
 const match = n.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
 n.name.toLowerCase().includes(searchQuery.toLowerCase());
 if (!match) return false;
 }
 return true;
 });

 const filteredEdges = data.edges.filter(e => {
 const sourceNode = data.nodes.find(n => n.id === e.source);
 const targetNode = data.nodes.find(n => n.id === e.target);
 if (selectedModule!== 'all') {
 return sourceNode?.module === selectedModule || targetNode?.module === selectedModule;
 }
 return true;
 });

 // of demo
 const getNodePosition = (node, index) => {
 const moduleIndex = Object.keys(modules).indexOf(node.module);
 const angleOffset = moduleIndex * (Math.PI / 2);
 const radius = node.hub? 100: 150 + Math.random() * 50;
 const angle = angleOffset + (index * 0.5);
 return {
 x: 200 + Math.cos(angle) * radius,
 y: 200 + Math.sin(angle) * radius
 };
 };

 const nodePositions = {};
 filteredNodes.forEach((node, i) => {
 nodePositions[node.id] = getNodePosition(node, i);
 });

 // Preparing export data
 const exportNodesData = filteredNodes.map(n => ({
 gene_id: n.id, gene_name: n.name, module: modules[n.module]?.name || n.module,
 is_hub: n.hub? 'Yes': 'No', kME: n.kME, trait: modules[n.module]?.trait || ''
 }));

 const exportEdgesData = filteredEdges.map(e => ({
 source: e.source, target: e.target, type: e.type, weight: e.weight
 }));

 // modulestatistics
 const moduleStats = Object.entries(modules).map(([key, mod]) => ({
 name: mod.name, genes: mod.genes, trait: mod.trait
 }));

 return (
 <div className="space-y-6">
 <div className="bg-gradient-to-r from-cyan-800/40 to-blue-800/40 border border-cyan-700/30 rounded-xl p-4">
 <h3 className="text-gray-800 font-semibold mb-2 flex items-center gap-2">
 <Icon name="network" className="text-gray-800" size={20} />
 geneExpressionnetwork - WGCNA Network
 </h3>
 <p className="text-gray-700 text-sm">geneExpressionnetwork analysis(WGCNA)build of genemodule, gene of Expression</p>
 </div>

 {/* Search and Toolbar */}
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[200px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search GenesIDorname..." className="w-full pl-10 pr-4 py-2 bg-white border border-cyan-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50" />
 </div>
 </div>
 <label className="flex items-center gap-2 text-gray-800 text-sm cursor-pointer">
 <input type="checkbox" checked={showHubOnly} onChange={(e) => setShowHubOnly(e.target.checked)} className="rounded" />
 showHubgene
 </label>
 <button onClick={() => setShowChart(!showChart)} className={`px-3 py-2 rounded-lg text-sm ${showChart? 'bg-cyan-600 text-white': 'bg-white text-gray-800'}`}>
 <Icon name="bar-chart-2" size={16} />
 </button>
 <DownloadButtons data={exportNodesData} filename="coexpression_nodes" formats={['csv', 'json']} />
 </div>

 {/* Chart Visualization */}
 {showChart && (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="bg-white border border-cyan-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">moduleGene Count</h4>
 <div className="chart-container h-48">
 <BarChart
 data={moduleStats.map(m => m.genes)}
 labels={moduleStats.map(m => m.name)}
 colors={Object.values(modules).map(m => m.color + 'aa')}
 />
 </div>
 </div>
 <div className="bg-white border border-cyan-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">module</h4>
 <div className="chart-container h-48">
 <PieChart
 data={moduleStats.map(m => m.genes)}
 labels={moduleStats.map(m => m.name)}
 colors={Object.values(modules).map(m => m.color + 'cc')}
 />
 </div>
 </div>
 </div>
 )}

 {/* modulestatistics */}
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
 {Object.entries(modules).map(([key, mod]) => (
 <div key={key} onClick={() => setSelectedModule(selectedModule === key? 'all': key)}
 className={`p-4 rounded-xl border cursor-pointer transition-all ${selectedModule === key? 'border-2': 'border-emerald-700/30 hover:border-emerald-600/50'}`}
 style={{ borderColor: selectedModule === key? mod.color: undefined, backgroundColor: `${mod.color}15` }}>
 <div className="flex items-center gap-2 mb-2">
 <div className="w-4 h-4 rounded-full" style={{ backgroundColor: mod.color }}></div>
 <span className="text-gray-800 font-medium">{mod.name}</span>
 </div>
 <p className="text-gray-800 text-sm">{mod.genes} gene</p>
 <p className="text-gray-700 text-xs">Associated Traits: {mod.trait}</p>
 </div>
 ))}
 </div>

 <div className="flex gap-4 items-center">
 <span className="text-gray-700 text-sm">Showing {filteredNodes.length}, {filteredEdges.length} </span>
 </div>

 {/* networkvisualization */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <svg viewBox="0 0 400 400" className="w-full max-w-lg mx-auto">
 {/* */}
 {filteredEdges.map((edge, i) => {
 const source = nodePositions[edge.source];
 const target = nodePositions[edge.target];
 if (!source ||!target) return null;
 return (
 <line key={i} x1={source.x} y1={source.y} x2={target.x} y2={target.y}
 stroke={edge.type === 'positive'? '#34D399': '#F87171'}
 strokeWidth={edge.weight * 2} strokeOpacity={0.4} />
 );
 })}
 {/* */}
 {filteredNodes.map(node => {
 const pos = nodePositions[node.id];
 const mod = modules[node.module];
 return (
 <g key={node.id} onClick={() => setSelectedNode(node)} className="cursor-pointer">
 <circle cx={pos.x} cy={pos.y} r={node.hub? 12: 8} fill={mod.color}
 stroke={selectedNode?.id === node.id? '#fff': 'transparent'} strokeWidth={2} />
 {node.hub && <circle cx={pos.x} cy={pos.y} r={16} fill="none" stroke={mod.color} strokeWidth={1} strokeDasharray="2,2" />}
 <text x={pos.x} y={pos.y + 20} textAnchor="middle" fill="#9CA3AF" fontSize="8">{node.name}</text>
 </g>
 );
 })}
 </svg>
 </div>

 {/* List */}
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead><tr className="text-gray-800 text-left border-b border-emerald-700/50">
 <th className="py-2 px-2">Gene ID</th>
 <th className="py-2 px-2">Gene Name</th>
 <th className="py-2 px-2">module</th>
 <th className="py-2 px-2">Hubgene</th>
 <th className="py-2 px-2">kME</th>
 </tr></thead>
 <tbody className="divide-y divide-emerald-700/30">
 {filteredNodes.map(node => (
 <tr key={node.id} className={`hover:bg-white cursor-pointer ${selectedNode?.id === node.id? 'bg-white': ''}`} onClick={() => setSelectedNode(node)}>
 <td className="py-2 px-2 font-mono text-gray-800 text-xs">{node.id}</td>
 <td className="py-2 px-2 text-gray-800">{node.name}</td>
 <td className="py-2 px-2"><span className="px-2 py-0.5 rounded text-xs text-gray-800" style={{ backgroundColor: modules[node.module].color }}>{modules[node.module].name}</span></td>
 <td className="py-2 px-2">{node.hub? <Icon name="star" size={14} className="text-gray-800" />: '-'}</td>
 <td className="py-2 px-2 text-gray-800">{node.kME}</td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>

 {selectedNode && (
 <div className="bg-white border border-cyan-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-gray-800 font-semibold flex items-center gap-2">
 {selectedNode.name}
 {selectedNode.hub && <span className="px-2 py-0.5 rounded text-xs bg-yellow-500/20 text-gray-800">Hub Gene</span>}
 </h4>
 <button onClick={() => setSelectedNode(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
 <div><span className="text-gray-700">Gene ID</span><p className="text-gray-800 font-mono">{selectedNode.id}</p></div>
 <div><span className="text-gray-700">module</span><p className="text-gray-800">{modules[selectedNode.module].name}</p></div>
 <div><span className="text-gray-700">kME</span><p className="text-gray-800">{selectedNode.kME}</p></div>
 <div><span className="text-gray-700">Associated Traits</span><p className="text-gray-800">{modules[selectedNode.module].trait}</p></div>
 </div>
 <div className="mt-4">
 <span className="text-gray-700 text-sm">gene:</span>
 <div className="flex flex-wrap gap-1 mt-1">
 {data.edges.filter(e => e.source === selectedNode.id || e.target === selectedNode.id).map(e => e.source === selectedNode.id? e.target: e.source).map(geneId => <span key={geneId} className="px-2 py-0.5 rounded text-xs font-mono bg-cyan-700/40 text-gray-800">{geneId}</span>)
 }
 </div>
 </div>
 </div>
 )}
 </div>
 );
 }

 // syntenyAnalysis Tools
 function SyntenyTool() {
 const [speciesPair, setSpeciesPair] = useState(['chinense', 'tulipifera']);
 const [selectedBlock, setSelectedBlock] = useState(null);
 const [searchQuery, setSearchQuery] = useState('');
 const [showChart, setShowChart] = useState(true);

 const speciesPairs = [
 { pair: ['chinense', 'tulipifera'], label: 'China vs North America' },
 { pair: ['chinense', 'hybrid_2x'], label: 'China vs hybrid 2x' },
 { pair: ['chinense', 'hybrid_4x'], label: 'China vs hybrid 4x' },
 { pair: ['tulipifera', 'hybrid_2x'], label: 'North America vs hybrid 2x' },
 ];

 const allFilteredBlocks = syntenyData.blocks.filter(b =>
 (b.species1 === speciesPair[0] && b.species2 === speciesPair[1]) ||
 (b.species1 === speciesPair[1] && b.species2 === speciesPair[0])
 );

 const filteredBlocks = allFilteredBlocks.filter(b => {
 if (searchQuery === '') return true;
 return b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
 b.chr1.toLowerCase().includes(searchQuery.toLowerCase()) ||
 b.chr2.toLowerCase().includes(searchQuery.toLowerCase());
 });

 const species1 = speciesConfig[speciesPair[0]];
 const species2 = speciesConfig[speciesPair[1]];

 // syntenystatistics
 const totalGenes = filteredBlocks.reduce((sum, b) => sum + b.geneCount, 0);
 const avgIdentity = filteredBlocks.length > 0? (filteredBlocks.reduce((sum, b) => sum + b.identity, 0) / filteredBlocks.length).toFixed(1): 0;

 // Preparing export data
 const exportData = filteredBlocks.map(b => ({
 block_id: b.id, species1: b.species1, chr1: b.chr1,
 start1_mb: (b.start1/1e6).toFixed(2), end1_mb: (b.end1/1e6).toFixed(2),
 species2: b.species2, chr2: b.chr2,
 start2_mb: (b.start2/1e6).toFixed(2), end2_mb: (b.end2/1e6).toFixed(2),
 gene_pairs: b.geneCount, identity_percent: b.identity
 }));

 // Identity distributionstatistics
 const identityStats = {
 'high (>95%)': filteredBlocks.filter(b => b.identity > 95).length,
 'medium (90-95%)': filteredBlocks.filter(b => b.identity > 90 && b.identity <= 95).length,
 'low (<90%)': filteredBlocks.filter(b => b.identity <= 90).length
 };

 return (
 <div className="space-y-6">
 <div className="bg-gradient-to-r from-indigo-800/40 to-violet-800/40 border border-indigo-700/30 rounded-xl p-4">
 <h3 className="text-gray-800 font-semibold mb-2 flex items-center gap-2">
 <Icon name="align-horizontal-justify-center" className="text-gray-800" size={20} />
 Synteny Analysis
 </h3>
 <p className="text-gray-700 text-sm">Genome synteny comparison among four species/types, showing conservation and rearrangement of chromosome segments</p>
 </div>

 {/* Search and Toolbar */}
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[200px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search block ID or chromosomes..." className="w-full pl-10 pr-4 py-2 bg-white border border-indigo-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
 </div>
 </div>
 <button onClick={() => setShowChart(!showChart)} className={`px-3 py-2 rounded-lg text-sm ${showChart? 'bg-indigo-600 text-white': 'bg-white text-gray-800'}`}>
 <Icon name="pie-chart" size={16} />
 </button>
 <DownloadButtons data={exportData} filename="synteny_blocks" formats={['csv', 'json', 'tsv']} />
 </div>

 {/* Speciespairsselection */}
 <div className="flex flex-wrap gap-2">
 {speciesPairs.map(({ pair, label }) => (
 <button key={label} onClick={() => setSpeciesPair(pair)}
 className={`px-4 py-2 rounded-lg text-sm transition-all ${
 speciesPair[0] === pair[0] && speciesPair[1] === pair[1]? 'bg-indigo-600 text-white': 'bg-white text-gray-800 hover:bg-indigo-700/50'
 }`}>
 {label}
 </button>
 ))}
 </div>

 {/* Chart Visualization */}
 {showChart && (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="bg-white border border-indigo-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">Identity distribution</h4>
 <div className="chart-container h-48">
 <PieChart
 data={Object.values(identityStats)}
 labels={Object.keys(identityStats)}
 colors={['rgba(52, 211, 153, 0.7)', 'rgba(234, 179, 8, 0.7)', 'rgba(239, 68, 68, 0.7)']}
 />
 </div>
 </div>
 <div className="bg-white border border-indigo-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">Top 10 blocks by gene-pair count</h4>
 <div className="chart-container h-48">
 <BarChart
 data={filteredBlocks.slice(0, 10).map(b => b.geneCount)}
 labels={filteredBlocks.slice(0, 10).map(b => b.id)}
 />
 </div>
 </div>
 </div>
 )}

 {/* statisticsinformation */}
 <div className="grid grid-cols-3 gap-4">
 <div className="p-4 bg-white border border-indigo-700/30 rounded-xl text-center">
 <p className="text-gray-800 text-sm">Syntenic Blocks</p>
 <p className="text-3xl font-bold text-gray-800">{filteredBlocks.length}</p>
 </div>
 <div className="p-4 bg-white border border-indigo-700/30 rounded-xl text-center">
 <p className="text-gray-800 text-sm">Syntenic gene pairs</p>
 <p className="text-3xl font-bold text-gray-800">{totalGenes}</p>
 </div>
 <div className="p-4 bg-white border border-indigo-700/30 rounded-xl text-center">
 <p className="text-gray-800 text-sm">Average identity</p>
 <p className="text-3xl font-bold text-gray-800">{avgIdentity}%</p>
 </div>
 </div>

 {/* simplified of synteny */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 font-medium mb-4">Syntenic block visualization</h4>
 <div className="flex justify-between items-start mb-4">
 <div className="text-center">
 <div className={`w-4 h-4 rounded-full mx-auto mb-1`} style={{ backgroundColor: species1.color }}></div>
 <p className="text-sm text-gray-800">{species1.name}</p>
 </div>
 <div className="text-center">
 <div className={`w-4 h-4 rounded-full mx-auto mb-1`} style={{ backgroundColor: species2.color }}></div>
 <p className="text-sm text-gray-800">{species2.name}</p>
 </div>
 </div>
 <svg viewBox="0 0 400 200" className="w-full">
 {/* Species1Chromosomes */}
 <rect x="20" y="20" width="20" height="160" fill={species1.color} rx="4" opacity="0.6" />
 <text x="30" y="15" textAnchor="middle" fill="#9CA3AF" fontSize="10">Chr</text>
 {/* Species2Chromosomes */}
 <rect x="360" y="20" width="20" height="160" fill={species2.color} rx="4" opacity="0.6" />
 <text x="370" y="15" textAnchor="middle" fill="#9CA3AF" fontSize="10">Chr</text>
 {/* synteny */}
 {filteredBlocks.map((block, i) => {
 const y1 = 30 + (i * 30) % 140;
 const y2 = 40 + ((i + 1) * 25) % 140;
 const color = block.identity > 95? '#34D399': block.identity > 90? '#FBBF24': '#F87171';
 return (
 <g key={block.id} onClick={() => setSelectedBlock(block)} className="cursor-pointer">
 <path d={`M 40 ${y1} C 150 ${y1}, 250 ${y2}, 360 ${y2}`}
 fill="none" stroke={color} strokeWidth={Math.max(2, block.geneCount / 10)}
 opacity={selectedBlock?.id === block.id? 1: 0.5} />
 <circle cx="40" cy={y1} r="4" fill={color} />
 <circle cx="360" cy={y2} r="4" fill={color} />
 </g>
 );
 })}
 </svg>
 <div className="flex justify-center gap-4 mt-2 text-xs">
 <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-400 rounded"></span>&gt;95% identity</span>
 <span className="flex items-center gap-1"><span className="w-3 h-3 bg-yellow-400 rounded"></span>90-95%</span>
 <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-400 rounded"></span>&lt;90%</span>
 </div>
 </div>

 {/* Syntenic BlocksList */}
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead><tr className="text-gray-800 text-left border-b border-emerald-700/50">
 <th className="py-2 px-2">Block ID</th>
 <th className="py-2 px-2">{species1.name}</th>
 <th className="py-2 px-2">{species2.name}</th>
 <th className="py-2 px-2">Gene pairs</th>
 <th className="py-2 px-2">identity</th>
 </tr></thead>
 <tbody className="divide-y divide-emerald-700/30">
 {filteredBlocks.map(block => (
 <tr key={block.id} className={`hover:bg-white cursor-pointer ${selectedBlock?.id === block.id? 'bg-white': ''}`} onClick={() => setSelectedBlock(block)}>
 <td className="py-2 px-2 font-mono text-gray-800">{block.id}</td>
 <td className="py-2 px-2 text-gray-800 text-xs">{block.chr1}:{(block.start1/1e6).toFixed(1)}-{(block.end1/1e6).toFixed(1)}Mb</td>
 <td className="py-2 px-2 text-gray-800 text-xs">{block.chr2}:{(block.start2/1e6).toFixed(1)}-{(block.end2/1e6).toFixed(1)}Mb</td>
 <td className="py-2 px-2 text-gray-800">{block.geneCount}</td>
 <td className="py-2 px-2"><span className={`${block.identity > 95? 'text-gray-800': block.identity > 90? 'text-gray-800': 'text-red-600'}`}>{block.identity}%</span></td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>

 {selectedBlock && (
 <div className="bg-white border border-indigo-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-gray-800 font-semibold">Syntenic Blocks {selectedBlock.id} Details</h4>
 <button onClick={() => setSelectedBlock(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-2 gap-4">
 <div className="p-3 rounded-lg" style={{ backgroundColor: `${species1.color}20` }}>
 <p className="text-sm" style={{ color: species1.color }}>{species1.fullName}</p>
 <p className="text-gray-800 font-mono">{selectedBlock.chr1}</p>
 <p className="text-gray-800 text-sm">{(selectedBlock.start1/1e6).toFixed(2)} - {(selectedBlock.end1/1e6).toFixed(2)} Mb</p>
 </div>
 <div className="p-3 rounded-lg" style={{ backgroundColor: `${species2.color}20` }}>
 <p className="text-sm" style={{ color: species2.color }}>{species2.fullName}</p>
 <p className="text-gray-800 font-mono">{selectedBlock.chr2}</p>
 <p className="text-gray-800 text-sm">{(selectedBlock.start2/1e6).toFixed(2)} - {(selectedBlock.end2/1e6).toFixed(2)} Mb</p>
 </div>
 </div>
 <div className="mt-4">
 <p className="text-gray-700 text-sm">This block contains <strong className="text-gray-800">{selectedBlock.geneCount}</strong> syntenic gene pairs with sequence identity of <strong className="text-gray-800">{selectedBlock.identity}%</strong></p>
 </div>
 </div>
 )}
 </div>
 );
 }

 // Floral scent metabolism feature tool
 function FloralScentTool() {
 const [selectedCompound, setSelectedCompound] = useState(null);
 const [selectedGene, setSelectedGene] = useState(null);
 const [viewMode, setViewMode] = useState('compounds');
 const [searchQuery, setSearchQuery] = useState('');
 const [showChart, setShowChart] = useState(true);

 const compounds = floralScentData.compounds;
 const genes = floralScentData.pathwayGenes;
 const profiles = floralScentData.aromaProfiles;

 // filter data
 const filteredCompounds = compounds.filter(c =>
 searchQuery === '' ||
 c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
 c.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
 c.category.toLowerCase().includes(searchQuery.toLowerCase())
 );

 const filteredGenes = genes.filter(g =>
 searchQuery === '' ||
 g.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
 g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
 g.enzyme.toLowerCase().includes(searchQuery.toLowerCase())
 );

 // Preparing export data
 const exportCompoundsData = filteredCompounds.map(c => ({
 compound_id: c.id, name_cn: c.name, name_en: c.nameEn, category: c.category,
 aroma: c.aroma, chinense_abundance: c.abundance.chinense, tulipifera_abundance: c.abundance.tulipifera,
 hybrid_2x_abundance: c.abundance.hybrid_2x, hybrid_4x_abundance: c.abundance.hybrid_4x,
 related_genes: c.genes.join(';')
 }));

 const exportGenesData = filteredGenes.map(g => ({
 gene_id: g.id, gene_name: g.name, enzyme: g.enzyme,
 catalytic_step: g.step, flower_expr_tpm: g.expression.flower
 }));

 const getIntensityBar = (intensity) => {
 return Array(7).fill(0).map((_, i) => (
 <div key={i} className={`w-2 h-4 rounded ${i < intensity? 'bg-pink-400': 'bg-white'}`}></div>
 ));
 };

 // volatile category statistics
 const categoryStats = compounds.reduce((acc, c) => {
 acc[c.category] = (acc[c.category] || 0) + 1;
 return acc;
 }, {});

 return (
 <div className="space-y-6">
 <div className="bg-gradient-to-r from-pink-800/40 to-rose-800/40 border border-pink-700/30 rounded-xl p-4">
 <h3 className="text-gray-800 font-semibold mb-2 flex items-center gap-2">
 <Icon name="flower-2" className="text-gray-800" size={20} />
 Floral Scentmetabolism - Floral Scent Metabolism
 </h3>
 <p className="text-gray-700 text-sm">Analysis of Liriodendron floral scent volatiles and biosynthetic pathways, revealing the molecular basis of its distinctive floral scent</p>
 </div>

 {/* Search and Toolbar */}
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[200px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search compounds, genes, or enzymes..." className="w-full pl-10 pr-4 py-2 bg-white border border-pink-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500/50" />
 </div>
 </div>
 <button onClick={() => setShowChart(!showChart)} className={`px-3 py-2 rounded-lg text-sm ${showChart? 'bg-pink-600 text-white': 'bg-white text-gray-800'}`}>
 <Icon name="bar-chart-2" size={16} />
 </button>
 <DownloadButtons
 data={viewMode === 'compounds'? exportCompoundsData: exportGenesData}
 filename={viewMode === 'compounds'? 'floral_compounds': 'floral_genes'}
 formats={['csv', 'json', 'tsv']}
 />
 </div>

 {/* Floral scent feature overview */}
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
 {Object.entries(profiles).map(([key, profile]) => {
 const species = speciesConfig[key];
 return (
 <div key={key} className="p-4 rounded-xl border border-pink-700/30" style={{ backgroundColor: `${species.color}15` }}>
 <div className="flex items-center gap-2 mb-2">
 <div className="w-3 h-3 rounded-full" style={{ backgroundColor: species.color }}></div>
 <span className="text-gray-800 font-medium text-sm">{species.name}</span>
 </div>
 <p className="text-gray-800 text-sm mb-2">{profile.dominant}</p>
 <div className="flex gap-0.5 mb-2">{getIntensityBar(profile.intensity)}</div>
 <div className="flex flex-wrap gap-1">
 {profile.notes.map(note => (
 <span key={note} className="px-1.5 py-0.5 bg-white text-gray-800 text-xs rounded">{note}</span>
 ))}
 </div>
 </div>
 );
 })}
 </div>

 {/* Chart Visualization */}
 {showChart && (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="bg-white border border-pink-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">Volatile category distribution</h4>
 <div className="chart-container h-48">
 <PieChart
 data={Object.values(categoryStats)}
 labels={Object.keys(categoryStats)}
 colors={['rgba(236, 72, 153, 0.7)', 'rgba(168, 85, 247, 0.7)', 'rgba(234, 179, 8, 0.7)', 'rgba(52, 211, 153, 0.7)']}
 />
 </div>
 </div>
 <div className="bg-white border border-pink-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 text-sm font-medium mb-3">4xheterosis (vs Liriodendron chinense)</h4>
 <div className="chart-container h-48">
 <BarChart
 data={filteredCompounds.slice(0, 8).map(c => ((c.abundance.hybrid_4x / c.abundance.chinense - 1) * 100).toFixed(0))}
 labels={filteredCompounds.slice(0, 8).map(c => c.name.substring(0, 4))}
 />
 </div>
 </div>
 </div>
 )}

 {/* View Switcher */}
 <div className="flex gap-2">
 <button onClick={() => setViewMode('compounds')} className={`px-4 py-2 rounded-lg text-sm ${viewMode === 'compounds'? 'bg-pink-600 text-white': 'bg-white text-gray-800'}`}>
 Volatile composition
 </button>
 <button onClick={() => setViewMode('genes')} className={`px-4 py-2 rounded-lg text-sm ${viewMode === 'genes'? 'bg-pink-600 text-white': 'bg-white text-gray-800'}`}>
 biosynthetic genes
 </button>
 <button onClick={() => setViewMode('pathway')} className={`px-4 py-2 rounded-lg text-sm ${viewMode === 'pathway'? 'bg-pink-600 text-white': 'bg-white text-gray-800'}`}>
 Biosynthetic pathway
 </button>
 </div>

 <p className="text-gray-800 text-sm">
 {viewMode === 'compounds'? ` ${filteredCompounds.length} volatiles`:
 viewMode === 'genes'? ` ${filteredGenes.length} biosynthetic genes`: 'terpenoid biosynthesis pathway'}
 </p>

 {viewMode === 'compounds' && (
 <div className="space-y-4">
 <div className="bg-white border border-emerald-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 font-medium mb-4">Volatile abundance comparison</h4>
 <div className="space-y-3">
 {filteredCompounds.map(comp => {
 const maxVal = Math.max(comp.abundance.chinense, comp.abundance.tulipifera, comp.abundance.hybrid_2x, comp.abundance.hybrid_4x);
 return (
 <div key={comp.id} className="flex items-center gap-3 cursor-pointer hover:bg-white p-2 rounded" onClick={() => setSelectedCompound(comp)}>
 <div className="w-24 text-xs text-gray-800">{comp.name}</div>
 <div className="flex-1 flex gap-1 h-5">
 <div className="bg-green-500/60 rounded-l transition-all" style={{ width: `${comp.abundance.chinense / maxVal * 100}%` }}></div>
 <div className="bg-yellow-500/60 transition-all" style={{ width: `${comp.abundance.tulipifera / maxVal * 100}%` }}></div>
 <div className="bg-orange-500/60 transition-all" style={{ width: `${comp.abundance.hybrid_2x / maxVal * 100}%` }}></div>
 <div className="bg-purple-500/60 rounded-r transition-all" style={{ width: `${comp.abundance.hybrid_4x / maxVal * 100}%` }}></div>
 </div>
 <div className="w-16 text-xs text-gray-800">{comp.category}</div>
 </div>
 );
 })}
 </div>
 </div>

 {selectedCompound && (
 <div className="bg-white border border-pink-700/30 rounded-xl p-4 animate-fade-in">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-gray-800 font-semibold">{selectedCompound.name} ({selectedCompound.nameEn})</h4>
 <button onClick={() => setSelectedCompound(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
 <div><span className="text-gray-700 text-sm">Category</span><p className="text-gray-800">{selectedCompound.category}</p></div>
 <div><span className="text-gray-700 text-sm">Aroma profile</span><p className="text-gray-800">{selectedCompound.aroma}</p></div>
 <div><span className="text-gray-700 text-sm">Related genes</span><p className="text-gray-800">{selectedCompound.genes.length}</p></div>
 <div><span className="text-gray-700 text-sm">heterosis</span><p className="text-gray-800">+{((selectedCompound.abundance.hybrid_4x / selectedCompound.abundance.chinense - 1) * 100).toFixed(0)}%</p></div>
 </div>
 <div><span className="text-gray-700 text-sm">biosynthetic genes:</span>
 <div className="flex flex-wrap gap-1 mt-1">
 {selectedCompound.genes.map(g => <span key={g} className="px-2 py-0.5 rounded text-xs font-mono bg-pink-700/40 text-gray-800">{g}</span>)}
 </div>
 </div>
 </div>
 )}
 </div>
 )}

 {viewMode === 'genes' && (
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead><tr className="text-gray-800 text-left border-b border-emerald-700/50">
 <th className="py-2 px-2">Gene ID</th>
 <th className="py-2 px-2">Gene Name</th>
 <th className="py-2 px-2">enzyme function</th>
 <th className="py-2 px-2">catalytic reaction</th>
 <th className="py-2 px-2">FlowerExpression(TPM)</th>
 </tr></thead>
 <tbody className="divide-y divide-emerald-700/30">
 {filteredGenes.map(gene => (
 <tr key={gene.id} className={`hover:bg-white cursor-pointer ${selectedGene?.id === gene.id? 'bg-white': ''}`} onClick={() => setSelectedGene(gene)}>
 <td className="py-2 px-2 font-mono text-gray-800 text-xs">{gene.id}</td>
 <td className="py-2 px-2 text-gray-800">{gene.name}</td>
 <td className="py-2 px-2 text-gray-800">{gene.enzyme}</td>
 <td className="py-2 px-2 text-gray-700 text-xs">{gene.step}</td>
 <td className="py-2 px-2"><span className="text-gray-800 font-bold">{gene.expression.flower}</span></td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 )}

 {viewMode === 'pathway' && (
 <div className="bg-white border border-emerald-700/30 rounded-xl p-6">
 <h4 className="text-gray-800 font-medium mb-4 text-center">Simplified terpenoid biosynthesis pathway</h4>
 <div className="flex flex-col items-center space-y-4">
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-sm">pyruvate + G3P</p>
 <p className="text-gray-700 text-xs">primary metabolites</p>
 </div>
 <Icon name="arrow-down" className="text-gray-800" size={24} />
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-sm">MEP/MVA pathway</p>
 <p className="text-gray-700 text-xs">DXS, DXR, HDR</p>
 </div>
 <Icon name="arrow-down" className="text-gray-800" size={24} />
 <div className="flex gap-8">
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-sm">GPP</p>
 <p className="text-gray-700 text-xs">monoterpene precursor</p>
 </div>
 <div className="p-3 bg-white rounded-lg text-center">
 <p className="text-gray-800 text-sm">FPP</p>
 <p className="text-gray-700 text-xs">sesquiterpene precursor</p>
 </div>
 </div>
 <div className="flex gap-4 items-start">
 <Icon name="arrow-down" className="text-gray-800" size={20} />
 <Icon name="arrow-down" className="text-gray-800" size={20} />
 </div>
 <div className="flex gap-4 flex-wrap justify-center">
 <div className="p-2 bg-white rounded-lg text-center text-xs">
 <p className="text-gray-800">linalool</p>
 <p className="text-gray-700">LIS</p>
 </div>
 <div className="p-2 bg-white rounded-lg text-center text-xs">
 <p className="text-gray-800">geraniol</p>
 <p className="text-gray-700">GES</p>
 </div>
 <div className="p-2 bg-white rounded-lg text-center text-xs">
 <p className="text-gray-800">beta-Elemene</p>
 <p className="text-gray-700">TPS</p>
 </div>
 <div className="p-2 bg-white rounded-lg text-center text-xs">
 <p className="text-gray-800">nerolidol</p>
 <p className="text-gray-700">NES</p>
 </div>
 </div>
 </div>
 <p className="text-center text-gray-700 text-sm mt-6">Terpene synthase (TPS) family genes are significantly up-regulated in hybrids, especially 4x, leading to enhanced floral scent</p>
 </div>
 )}
 </div>
 );
 }

 // ==================== genetic transformation systemtool ====================
 // genetic transformation data
 const transformationData = {
 // somatic embryogenesisMedium Formula
 mediaRecipes: [
 { id: 'callus_induction', name: 'callus induction medium', phase: 'Induction', base: 'MS', hormones: [{ name: '2,4-D', conc: '2.0 mg/L' }, { name: '6-BA', conc: '0.5 mg/L' }], sucrose: '30 g/L', agar: '7 g/L', pH: '5.8', efficiency: '85%', duration: '4-6 weeks', notes: 'dark culture, 25 C' },
 { id: 'embryo_induction', name: 'somatic embryo induction medium', phase: 'Induction', base: 'MS', hormones: [{ name: 'NAA', conc: '0.5 mg/L' }, { name: '6-BA', conc: '1.0 mg/L' }], sucrose: '30 g/L', agar: '7 g/L', pH: '5.8', efficiency: '65%', duration: '6-8 weeks', notes: 'low-light culture' },
 { id: 'embryo_maturation', name: 'somatic embryo maturation medium', phase: 'Maturation', base: 'MS', hormones: [{ name: 'ABA', conc: '1.0 mg/L' }], sucrose: '45 g/L', agar: '7 g/L', pH: '5.8', efficiency: '70%', duration: '4 weeks', notes: 'with activated charcoal 2 g/L' },
 { id: 'germination', name: 'germination medium', phase: 'Germination', base: '1/2 MS', hormones: [{ name: 'GA3', conc: '0.5 mg/L' }], sucrose: '20 g/L', agar: '6 g/L', pH: '5.8', efficiency: '75%', duration: '3-4 weeks', notes: '16h' },
 { id: 'rooting', name: 'rooting medium', phase: 'Rooting', base: '1/2 MS', hormones: [{ name: 'IBA', conc: '1.0 mg/L' }, { name: 'NAA', conc: '0.2 mg/L' }], sucrose: '20 g/L', agar: '6 g/L', pH: '5.8', efficiency: '80%', duration: '3-4 weeks', notes: 'activated charcoal can be added' },
 { id: 'agro_cocultivation', name: 'Agrobacterium co-cultivation medium', phase: 'Transformation', base: 'MS', hormones: [{ name: '2,4-D', conc: '1.0 mg/L' }, { name: '6-BA', conc: '0.2 mg/L' }], sucrose: '30 g/L', agar: '7 g/L', pH: '5.2', efficiency: '-', duration: '2-3 days', notes: 'with AS 100 μM' },
 { id: 'selection', name: 'selection medium', phase: 'Filter', base: 'MS', hormones: [{ name: '2,4-D', conc: '1.0 mg/L' }], sucrose: '30 g/L', agar: '7 g/L', pH: '5.8', efficiency: '-', duration: '4-6 weeks', notes: 'with Kan 50 mg/Lor Hyg 25 mg/L' }
 ],
 // somatic embryogenesis stages
 embryoStages: [
 { stage: 'globular embryo', nameEn: 'Globular', days: '0-14', size: '50-100 μm', features: 'active cell division and globular structure formation', marker: 'LEC1, LEC2Expression', color: '#4ade80' },
 { stage: 'heart-stage embryo', nameEn: 'Heart', days: '14-21', size: '100-200 μm', features: 'cotyledon primordia appear with bilateral symmetry', marker: 'WUSExpression', color: '#22d3ee' },
 { stage: 'torpedo-stage embryo', nameEn: 'Torpedo', days: '21-28', size: '200-500 μm', features: 'hypocotyl elongation and cotyledon development', marker: 'STMExpression', color: '#a78bfa' },
 { stage: 'cotyledon-stage embryo', nameEn: 'Cotyledon', days: '28-42', size: '0.5-2 mm', features: 'complete embryo structure capable of entering dormancy', marker: 'storage protein accumulation', color: '#f472b6' },
 { stage: 'Mature Embryo', nameEn: 'Mature', days: '42-56', size: '2-5 mm', features: 'dehydration tolerance and readiness for germination', marker: 'ABA response', color: '#fb923c' }
 ],
 // transformation method comparison
 transformMethods: [
 { method: 'Agrobacterium-mediated method', nameEn: 'Agrobacterium-mediated', strain: 'GV3101/EHA105', vector: 'pCAMBIA series', explant: 'embryogenic callus', efficiency: '5-15%', advantages: ['stable integration', 'low copy number', 'large-fragment transformation'], disadvantages: ['long cycle', 'genotype-dependent'], protocol: 'co-cultivation for 2-3 days -> selection for 4-6 weeks -> regeneration' },
 { method: 'biolistic method', nameEn: 'Biolistic', equipment: 'PDS-1000/He', particles: '0.6 um gold particles', explant: 'embryogenic callus/immature embryo', efficiency: '1-5%', advantages: ['no genotype limitation', 'can transform organelles'], disadvantages: ['multi-copy integration', 'risk of gene silencing'], protocol: '1100 psi bombardment -> dark culture -> selection' },
 { method: 'CRISPR/Cas9', nameEn: 'Genome Editing', system: 'Cas9/sgRNA', delivery: 'Agrobacterium/protoplast', explant: 'protoplast/callus', efficiency: '10-30%', advantages: ['precise editing', 'possible absence of foreign DNA remnants'], disadvantages: ['off-target effects', 'sgRNA optimization required'], protocol: 'vector construction -> transformation -> sequencing validation' }
 ],
 // explant sources
 explantSources: [
 { type: 'immature embryo', nameEn: 'Immature embryo', stage: '8-12 weeks after pollination', size: '1-3 mm', response: 'high', notes: 'best explant with high somatic embryo induction efficiency', species: ['chinense', 'tulipifera', 'hybrid_2x', 'hybrid_4x'] },
 { type: 'Mature Embryo', nameEn: 'Mature embryo', stage: 'seed maturation stage', size: '3-5 mm', response: 'medium', notes: 'dormancy breaking required and induction cycle is longer', species: ['chinense', 'tulipifera'] },
 { type: 'Leaf', nameEn: 'Leaf', stage: 'young leaf expansion stage', size: '1 cm²', response: 'low to medium', notes: 'hormone ratio optimization required', species: ['hybrid_2x', 'hybrid_4x'] },
 { type: 'anther', nameEn: 'Anther', stage: 'late uninucleate', size: '2-3 mm', response: 'low', notes: 'usable for haploid induction', species: ['chinense', 'tulipifera'] },
 { type: 'stem segment', nameEn: 'Stem segment', stage: 'semi-lignified', size: '1-2 cm', response: 'medium', notes: 'suitable for rapid propagation', species: ['hybrid_2x', 'hybrid_4x'] }
 ],
 // Key Genes
 keyGenes: [
 { id: 'LcLEC1', name: 'LEAFY COTYLEDON 1', type: 'transcription factors', function: 'master regulator of somatic embryogenesis', expression: 'globular embryo-cotyledon-stage embryo', reference: 'Nature Plants, 2019' },
 { id: 'LcLEC2', name: 'LEAFY COTYLEDON 2', type: 'B3transcription factors', function: 'embryo development and maturation', expression: 'heart-stage embryo-Mature Embryo', reference: 'Internal Data' },
 { id: 'LcBBM', name: 'BABY BOOM', type: 'AP2/ERF', function: 'promotes somatic embryogenesis', expression: 'callus-globular embryo', reference: 'Plant Cell Rep, 2020' },
 { id: 'LcWUS', name: 'WUSCHEL', type: 'homeobox gene', function: 'stem-cell maintenance', expression: 'globular embryo-heart-stage embryo', reference: 'Internal Data' },
 { id: 'LcAGL15', name: 'AGAMOUS-LIKE 15', type: 'MADS-box', function: 'maintenance of embryonic identity', expression: 'somatic embryogenesis', reference: 'Internal Data' },
 { id: 'LcSERK1', name: 'SE RECEPTOR KINASE', type: 'receptor kinase', function: 'somatic embryo signal transduction', expression: 'early induction', reference: 'BMC Plant Biol, 2021' }
 ],
 // transformation efficiency statistics(by species)
 efficiencyBySpecies: {
 chinense: { callus: 82, embryo: 58, germination: 72, transformation: 8 },
 tulipifera: { callus: 78, embryo: 52, germination: 68, transformation: 6 },
 hybrid_2x: { callus: 88, embryo: 68, germination: 78, transformation: 12 },
 hybrid_4x: { callus: 85, embryo: 62, germination: 75, transformation: 10 }
 },
 // common problems and solutions
 troubleshooting: [
 { problem: 'callus browning', cause: 'phenolic oxidation', solution: 'add PVP or activated charcoal and shorten subculture intervals', priority: 'high' },
 { problem: 'low somatic embryo induction rate', cause: 'improper hormone ratio/genotypic differences', solution: 'optimize the 2,4-D/6-BA ratio and select highly responsive genotypes', priority: 'high' },
 { problem: 'abnormal somatic embryo germination', cause: 'improper ABA treatment/culture conditions', solution: 'properly extend ABA treatment and optimize light conditions', priority: 'medium' },
 { problem: 'Transformation Efficiencylow', cause: 'co-cultivation conditions/strain selection', solution: 'optimize AS concentration and co-cultivation duration, and test different strains', priority: 'high' },
 { problem: 'high false-positive rate', cause: 'insufficient selection pressure', solution: 'increase antibiotic concentration and extend the selection period', priority: 'medium' },
 { problem: 'regenerated plant deformity', cause: 'tissue-culture variation', solution: 'reduce subculture rounds and optimize hormone concentration', priority: 'low' }
 ],
 // Success Cases
 successCases: [
 { gene: 'LcMYB1', method: 'Agrobacterium-mediated method', purpose: 'flower pigment synthesis study', result: 'overexpression lines showed deeper flower color', year: 2022, publication: 'Internal Data' },
 { gene: 'LcTPS1', method: 'Agrobacterium-mediated method', purpose: 'regulation of terpene synthesis', result: 'volatile content increased by 30%', year: 2023, publication: 'Plant Biotechnol J' },
 { gene: 'LcNAC1', method: 'CRISPR/Cas9', purpose: 'stress-resistance study', result: 'mutants successfully obtained', year: 2024, publication: 'under review' },
 { gene: 'GFP reporter gene', method: 'Agrobacterium-mediated method', purpose: 'system validation', result: 'established a stable transformation system', year: 2021, publication: 'Plant Cell Rep' }
 ]
 };

 function TransformationTool() {
 const [activeSection, setActiveSection] = useState('overview');
 const [selectedSpecies, setSelectedSpecies] = useState('chinense');
 const [selectedStage, setSelectedStage] = useState(null);
 const [selectedMethod, setSelectedMethod] = useState(null);
 const [searchQuery, setSearchQuery] = useState('');
 const [showProtocol, setShowProtocol] = useState(false);

 const { mediaRecipes, embryoStages, transformMethods, explantSources, keyGenes, efficiencyBySpecies, troubleshooting, successCases } = transformationData;

 // filtermedium
 const filteredMedia = mediaRecipes.filter(m =>
 searchQuery === '' ||
 m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
 m.phase.toLowerCase().includes(searchQuery.toLowerCase()) ||
 m.base.toLowerCase().includes(searchQuery.toLowerCase())
 );

 // Preparing export data
 const exportMediaData = filteredMedia.map(m => ({
 id: m.id, name: m.name, phase: m.phase, base: m.base,
 hormones: m.hormones.map(h => `${h.name} ${h.conc}`).join('; '),
 sucrose: m.sucrose, agar: m.agar, pH: m.pH, efficiency: m.efficiency, duration: m.duration, notes: m.notes
 }));

 const exportGeneData = keyGenes.map(g => ({
 gene_id: g.id, gene_name: g.name, type: g.type, function: g.function, expression: g.expression, reference: g.reference
 }));

 const effData = efficiencyBySpecies[selectedSpecies];

 return (
 <div className="space-y-6">
 {/* Header Area */}
 <div className="bg-gradient-to-r from-violet-800/40 to-purple-800/40 border border-violet-700/30 rounded-xl p-4">
 <h3 className="text-gray-800 font-semibold mb-2 flex items-center gap-2">
 <Icon name="flask-conical" className="text-gray-800" size={20} />
 genetic transformation system - Genetic Transformation System
 </h3>
 <p className="text-gray-700 text-sm">Liriodendroncellembryo, geneticTransformationandgeneediting, supportsfunctiongenestudyand</p>
 </div>

 {/* Search and Toolbar */}
 <div className="flex flex-wrap gap-4 items-center">
 <div className="flex-1 min-w-[200px]">
 <div className="relative">
 <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-800" size={16} />
 <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search media, genes, or methods..." className="w-full pl-10 pr-4 py-2 bg-white border border-violet-700/50 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50" />
 </div>
 </div>
 <select aria-label="Filter datasets by species" value={selectedSpecies} onChange={(e) => {setSelectedSpecies(e.target.value); setExpandedDataset(null);}} className="px-3 py-2 bg-white border border-violet-700/50 rounded-lg text-gray-800 text-sm">
 <option value="chinense">Liriodendron chinense</option>
 <option value="tulipifera">Liriodendron tulipifera</option>
 <option value="hybrid_2x">Hybrid Liriodendron (2x)</option>
 <option value="hybrid_4x">Hybrid Liriodendron (4x)</option>
 </select>
 <DownloadButtons
 data={activeSection === 'media'? exportMediaData: exportGeneData}
 filename={activeSection === 'media'? 'transformation_media': 'embryogenesis_genes'}
 formats={['csv', 'json']}
 />
 </div>

 {/* efficiencyStatistic Cards */}
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
 {[
 { label: 'Callus induction rate', value: effData.callus, icon: 'circle-dot', color: 'from-green-500 to-emerald-500' },
 { label: 'Somatic embryo induction rate', value: effData.embryo, icon: 'egg', color: 'from-cyan-500 to-blue-500' },
 { label: 'Germination rate', value: effData.germination, icon: 'sprout', color: 'from-yellow-500 to-orange-500' },
 { label: 'Transformation Efficiency', value: effData.transformation, icon: 'dna', color: 'from-violet-500 to-purple-500' }
 ].map((stat, i) => (
 <div key={i} className="relative p-4 rounded-xl bg-white border border-violet-700/30 overflow-hidden group hover:scale-105 transition-transform">
 <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-10 group-hover:opacity-20 transition-opacity`}></div>
 <div className="relative">
 <Icon name={stat.icon} className="text-gray-800 mb-2" size={24} />
 <p className="text-3xl font-bold text-gray-800">{stat.value}<span className="text-lg">%</span></p>
 <p className="text-gray-700 text-sm">{stat.label}</p>
 </div>
 </div>
 ))}
 </div>

 {/* navigation */}
 <div className="flex gap-2 flex-wrap">
 {[
 { id: 'overview', name: 'somatic embryogenesis', icon: 'egg' },
 { id: 'media', name: 'Medium Formula', icon: 'flask-conical' },
 { id: 'transform', name: 'Transformation Method', icon: 'dna' },
 { id: 'genes', name: 'Key Genes', icon: 'sparkles' },
 { id: 'trouble', name: 'Troubleshooting', icon: 'alert-circle' },
 { id: 'cases', name: 'Success Cases', icon: 'trophy' }
 ].map(tab => (
 <button key={tab.id} onClick={() => setActiveSection(tab.id)} className={`px-4 py-2 rounded-lg text-sm flex items-center gap-2 ${activeSection === tab.id? 'bg-violet-600 text-white': 'bg-white text-gray-800 hover:bg-violet-700/50'}`}>
 <Icon name={tab.icon} size={16} />
 {tab.name}
 </button>
 ))}
 </div>

 {/* somatic embryogenesisOverview */}
 {activeSection === 'overview' && (
 <div className="space-y-6">
 {/* developmenttime */}
 <div className="bg-white border border-violet-700/30 rounded-xl p-6">
 <h4 className="text-gray-800 font-semibold mb-4 flex items-center gap-2">
 <Icon name="milestone" className="text-gray-800" size={18} />
 Somatic embryo developmental stages
 </h4>
 <div className="relative">
 <div className="absolute top-6 left-0 right-0 h-1 bg-violet-700/50 rounded"></div>
 <div className="flex justify-between relative">
 {embryoStages.map((stage, i) => (
 <div key={i} className="flex flex-col items-center cursor-pointer group" onClick={() => setSelectedStage(stage)}>
 <div className="w-12 h-12 rounded-full flex items-center justify-center text-gray-800 font-bold text-sm mb-2 z-10 transition-transform group-hover:scale-110" style={{ backgroundColor: stage.color }}>
 {i + 1}
 </div>
 <p className="text-gray-800 text-sm font-medium">{stage.stage}</p>
 <p className="text-gray-700 text-xs">{stage.nameEn}</p>
 <p className="text-gray-700 text-xs mt-1">{stage.days} days</p>
 </div>
 ))}
 </div>
 </div>
 {selectedStage && (
 <div className="mt-6 p-4 bg-white rounded-xl animate-fade-in">
 <div className="flex items-center justify-between mb-3">
 <h5 className="text-gray-800 font-medium">{selectedStage.stage} ({selectedStage.nameEn})</h5>
 <button onClick={() => setSelectedStage(null)} className="text-gray-800 hover:text-gray-800"><Icon name="x" size={18} /></button>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
 <div><span className="text-gray-700">time</span><p className="text-gray-800">{selectedStage.days} days</p></div>
 <div><span className="text-gray-700">size</span><p className="text-gray-800">{selectedStage.size}</p></div>
 <div><span className="text-gray-700">features</span><p className="text-gray-800">{selectedStage.features}</p></div>
 <div><span className="text-gray-700">Marker genes</span><p className="text-gray-800">{selectedStage.marker}</p></div>
 </div>
 </div>
 )}
 </div>

 {/* explant sources */}
 <div className="bg-white border border-violet-700/30 rounded-xl p-6">
 <h4 className="text-gray-800 font-semibold mb-4 flex items-center gap-2">
 <Icon name="leaf" className="text-gray-800" size={18} />
 explant sourcesandresponse
 </h4>
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead>
 <tr className="border-b border-violet-700/30">
 <th className="text-left py-2 text-gray-800">explanttype</th>
 <th className="text-left py-2 text-gray-800"></th>
 <th className="text-left py-2 text-gray-800">size</th>
 <th className="text-left py-2 text-gray-800">response</th>
 <th className="text-left py-2 text-gray-800">Species</th>
 <th className="text-left py-2 text-gray-800">notes</th>
 </tr>
 </thead>
 <tbody>
 {explantSources.map((exp, i) => (
 <tr key={i} className="border-b border-violet-700/20 hover:bg-white">
 <td className="py-3 text-gray-800 font-medium">{exp.type} <span className="text-gray-700 text-xs">({exp.nameEn})</span></td>
 <td className="py-3 text-gray-800">{exp.stage}</td>
 <td className="py-3 text-gray-800">{exp.size}</td>
 <td className="py-3">
 <span className={`px-2 py-0.5 rounded text-xs ${exp.response === 'high'? 'bg-green-500/30 text-gray-800': exp.response === 'medium'? 'bg-yellow-500/30 text-gray-800': 'bg-red-500/30 text-red-600'}`}>
 {exp.response}
 </span>
 </td>
 <td className="py-3 text-gray-800">{exp.species.length}</td>
 <td className="py-3 text-gray-700 text-xs">{exp.notes}</td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>

 {/* efficiencycomparison */}
 <div className="bg-white border border-violet-700/30 rounded-xl p-6">
 <h4 className="text-gray-800 font-semibold mb-4 flex items-center gap-2">
 <Icon name="bar-chart-2" className="text-gray-800" size={18} />
 Speciessomatic embryogenesisefficiencycomparison
 </h4>
 <div className="chart-container h-64">
 <BarChart
 data={[
 { label: 'callusInduction', values: [efficiencyBySpecies.chinense.callus, efficiencyBySpecies.tulipifera.callus, efficiencyBySpecies.hybrid_2x.callus, efficiencyBySpecies.hybrid_4x.callus] },
 { label: 'embryoInduction', values: [efficiencyBySpecies.chinense.embryo, efficiencyBySpecies.tulipifera.embryo, efficiencyBySpecies.hybrid_2x.embryo, efficiencyBySpecies.hybrid_4x.embryo] }
 ]}
 labels={['Liriodendron chinense', 'Liriodendron tulipifera', 'hybrid 2x', 'hybrid 4x']}
 colors={['rgba(168, 85, 247, 0.7)', 'rgba(34, 211, 238, 0.7)']}
 />
 </div>
 <p className="text-center text-gray-700 text-sm mt-3">Hybrid Liriodendron(especially2x)shows highersomatic embryogenesis</p>
 </div>
 </div>
 )}

 {/* Medium Formula */}
 {activeSection === 'media' && (
 <div className="space-y-4">
 <p className="text-gray-700 text-sm"> {filteredMedia.length} Medium Formula</p>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 {filteredMedia.map((medium) => (
 <div key={medium.id} className="p-4 rounded-xl bg-white border border-violet-700/30 hover:border-violet-500/50 transition-colors">
 <div className="flex items-center justify-between mb-3">
 <h5 className="text-gray-800 font-medium">{medium.name}</h5>
 <span className={`px-2 py-0.5 rounded text-xs ${
 medium.phase === 'Induction'? 'bg-green-500/30 text-gray-800':
 medium.phase === 'Maturation'? 'bg-blue-500/30 text-gray-800':
 medium.phase === 'Germination'? 'bg-yellow-500/30 text-gray-800':
 medium.phase === 'Rooting'? 'bg-orange-500/30 text-gray-800':
 'bg-violet-500/30 text-gray-800'
 }`}>{medium.phase}</span>
 </div>
 <div className="grid grid-cols-2 gap-3 text-sm mb-3">
 <div><span className="text-gray-700">medium</span><p className="text-gray-800">{medium.base}</p></div>
 <div><span className="text-gray-700">sucrose</span><p className="text-gray-800">{medium.sucrose}</p></div>
 <div><span className="text-gray-700"></span><p className="text-gray-800">{medium.agar}</p></div>
 <div><span className="text-gray-700">pH</span><p className="text-gray-800">{medium.pH}</p></div>
 </div>
 <div className="mb-3">
 <span className="text-gray-700 text-sm">hormone</span>
 <div className="flex flex-wrap gap-1 mt-1">
 {medium.hormones.map((h, i) => (
 <span key={i} className="px-2 py-0.5 bg-white text-gray-800 text-xs rounded">{h.name} {h.conc}</span>
 ))}
 </div>
 </div>
 <div className="flex items-center justify-between text-xs">
 <span className="text-gray-700">efficiency: {medium.efficiency} | cycle: {medium.duration}</span>
 </div>
 <p className="text-gray-700 text-xs mt-2 italic">{medium.notes}</p>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Transformation Method */}
 {activeSection === 'transform' && (
 <div className="space-y-4">
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 {transformMethods.map((method, i) => (
 <div key={i} className={`p-5 rounded-xl border transition-all cursor-pointer ${selectedMethod?.method === method.method? 'bg-white border-violet-500': 'bg-white border-violet-700/30 hover:border-violet-600/50'}`} onClick={() => setSelectedMethod(selectedMethod?.method === method.method? null: method)}>
 <div className="flex items-center gap-3 mb-4">
 <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
 <Icon name={i === 0? 'bug': i === 1? 'target': 'scissors'} className="text-gray-800" size={24} />
 </div>
 <div>
 <h5 className="text-gray-800 font-semibold">{method.method}</h5>
 <p className="text-gray-700 text-xs">{method.nameEn}</p>
 </div>
 </div>
 <div className="mb-4">
 <span className="text-gray-700 text-sm">Transformation Efficiency</span>
 <p className="text-2xl font-bold text-gray-800">{method.efficiency}</p>
 </div>
 <div className="space-y-2 text-sm">
 <div><span className="text-gray-700">explant: </span><span className="text-gray-800">{method.explant}</span></div>
 <div><span className="text-gray-700">{i === 0? 'strain': i === 1? '': ''}: </span><span className="text-gray-800">{method.strain || method.equipment || method.system}</span></div>
 </div>
 {selectedMethod?.method === method.method && (
 <div className="mt-4 pt-4 border-t border-violet-700/30 animate-fade-in">
 <div className="mb-3">
 <span className="text-gray-700 text-xs font-medium"></span>
 <ul className="mt-1 space-y-0.5">
 {method.advantages.map((adv, j) => (
 <li key={j} className="text-gray-800 text-xs flex items-center gap-1">
 <Icon name="check" size={12} className="text-gray-800" />{adv}
 </li>
 ))}
 </ul>
 </div>
 <div className="mb-3">
 <span className="text-red-600/80 text-xs font-medium"></span>
 <ul className="mt-1 space-y-0.5">
 {method.disadvantages.map((dis, j) => (
 <li key={j} className="text-gray-800 text-xs flex items-center gap-1">
 <Icon name="x" size={12} className="text-red-600" />{dis}
 </li>
 ))}
 </ul>
 </div>
 <div className="p-2 bg-white rounded-lg">
 <span className="text-gray-700 text-xs font-medium"></span>
 <p className="text-gray-800 text-xs mt-1">{method.protocol}</p>
 </div>
 </div>
 )}
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Key Genes */}
 {activeSection === 'genes' && (
 <div className="space-y-4">
 <p className="text-gray-700 text-sm">cellembryoregulationgene</p>
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
 {keyGenes.map((gene) => (
 <div key={gene.id} className="p-4 rounded-xl bg-white border border-violet-700/30 hover:border-violet-500/50 transition-colors">
 <div className="flex items-center justify-between mb-2">
 <span className="text-gray-800 font-mono text-sm">{gene.id}</span>
 <span className="px-2 py-0.5 bg-violet-700/50 text-gray-800 text-xs rounded">{gene.type}</span>
 </div>
 <h5 className="text-gray-800 font-medium mb-2">{gene.name}</h5>
 <p className="text-gray-700 text-sm mb-3">{gene.function}</p>
 <div className="flex items-center justify-between text-xs">
 <span className="text-gray-700">Expression: {gene.expression}</span>
 </div>
 <p className="text-gray-800/50 text-xs mt-2">{gene.reference}</p>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Troubleshooting */}
 {activeSection === 'trouble' && (
 <div className="space-y-4">
 <p className="text-gray-700 text-sm">common problems and solutions</p>
 {troubleshooting.map((item, i) => (
 <div key={i} className={`p-4 rounded-xl border ${item.priority === 'high'? 'bg-white border-red-700/30': item.priority === 'medium'? 'bg-white border-yellow-700/30': 'bg-white border-violet-700/30'}`}>
 <div className="flex items-center gap-3 mb-2">
 <Icon name="alert-triangle" className={item.priority === 'high'? 'text-red-600': item.priority === 'medium'? 'text-gray-800': 'text-gray-800'} size={20} />
 <h5 className="text-gray-800 font-medium">{item.problem}</h5>
 <span className={`px-2 py-0.5 rounded text-xs ${item.priority === 'high'? 'bg-red-500/30 text-red-600': item.priority === 'medium'? 'bg-yellow-500/30 text-gray-800': 'bg-violet-500/30 text-gray-800'}`}>
 {item.priority === 'high'? 'high': item.priority === 'medium'? 'mediumetc.': ''}
 </span>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm ml-8">
 <div>
 <span className="text-gray-700">can</span>
 <p className="text-gray-800">{item.cause}</p>
 </div>
 <div>
 <span className="text-gray-700">solution</span>
 <p className="text-gray-800">{item.solution}</p>
 </div>
 </div>
 </div>
 ))}
 </div>
 )}

 {/* Success Cases */}
 {activeSection === 'cases' && (
 <div className="space-y-4">
 <p className="text-gray-700 text-sm">LiriodendrongeneticTransformationSuccess Cases</p>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 {successCases.map((c, i) => (
 <div key={i} className="p-4 rounded-xl bg-gradient-to-br from-violet-100 to-purple-100 border border-violet-700/30 hover:border-violet-500/50 transition-colors">
 <div className="flex items-center justify-between mb-3">
 <span className="px-3 py-1 bg-violet-600/50 text-gray-800 text-sm rounded-lg font-medium">{c.gene}</span>
 <span className="text-gray-700 text-sm">{c.year}</span>
 </div>
 <div className="space-y-2 text-sm">
 <div className="flex items-center gap-2">
 <Icon name="zap" className="text-gray-800" size={14} />
 <span className="text-gray-800">{c.method}</span>
 </div>
 <div className="flex items-center gap-2">
 <Icon name="target" className="text-gray-800" size={14} />
 <span className="text-gray-800">{c.purpose}</span>
 </div>
 <div className="flex items-center gap-2">
 <Icon name="check-circle" className="text-gray-800" size={14} />
 <span className="text-gray-800">{c.result}</span>
 </div>
 </div>
 <p className="text-gray-800/50 text-xs mt-3 italic">{c.publication}</p>
 </div>
 ))}
 </div>
 <div className="p-4 bg-violet-800/20 border border-violet-600/30 rounded-xl">
 <p className="text-gray-800 text-sm flex items-start gap-2">
 <Icon name="info" size={16} className="shrink-0 mt-0.5 text-gray-800" />
 <span>such asrequiresfetchdetailed of Transformationsolutionor, database. supportsand. </span>
 </p>
 </div>
 </div>
 )}
 </div>
 );
 }

 // ==================== gene ageQuerytool ====================
 // geneAge Stratumdata - NRdatabaseblastpalignment of phylostratigraphic stratification
 const geneAgeData = {
 // 11Age Stratum (from ancient to young)
 phylostrata: [
 { id: 'PS1', name: 'origin of cellular life', nameEn: 'Cellular organisms', age: '>4000 Mya', taxon: 'cellular organisms', color: '#1e3a5f', genes: 8234, description: 'Allcell of gene, involved in basic metabolism and genetic information transfer' },
 { id: 'PS2', name: '', nameEn: 'Eukaryota', age: '~2000 Mya', taxon: 'Eukaryota', color: '#2d4a6f', genes: 5621, description: 'gene, andcellfunctionandregulation' },
 { id: 'PS3', name: '', nameEn: 'Viridiplantae', age: '~1500 Mya', taxon: 'Viridiplantae', color: '#1a5f3c', genes: 4523, description: 'gene, photosynthesisand' },
 { id: 'PS4', name: '', nameEn: 'Streptophyta', age: '~750 Mya', taxon: 'Streptophyta', color: '#228b22', genes: 3892, description: 'gene, ' },
 { id: 'PS5', name: 'embryo', nameEn: 'Embryophyta', age: '~500 Mya', taxon: 'Embryophyta', color: '#2e8b57', genes: 3245, description: 'gene, embryodevelopmentand' },
 { id: 'PS6', name: '', nameEn: 'Tracheophyta', age: '~430 Mya', taxon: 'Tracheophyta', color: '#3cb371', genes: 2876, description: 'gene, tissuedevelopment' },
 { id: 'PS7', name: 'seed', nameEn: 'Spermatophyta', age: '~350 Mya', taxon: 'Spermatophyta', color: '#66cdaa', genes: 2534, description: 'seedgene, seeddevelopmentanddormancy' },
 { id: 'PS8', name: 'angiosperm origin', nameEn: 'Angiospermae', age: '~200 Mya', taxon: 'Magnoliopsida', color: '#98d8c8', genes: 4123, description: 'angiosperm genes, flower developmentandfruitformation' },
 { id: 'PS9', name: '', nameEn: 'Magnoliids', age: '~140 Mya', taxon: 'Magnoliidae', color: '#f4a460', genes: 1876, description: 'gene, byfeatures' },
 { id: 'PS10', name: '', nameEn: 'Magnoliales', age: '~100 Mya', taxon: 'Magnoliales', color: '#daa520', genes: 1234, description: 'gene, ' },
 { id: 'PS11', name: 'Liriodendron', nameEn: 'Liriodendron-specific', age: '<50 Mya', taxon: 'Liriodendron', color: '#ff6b6b', genes: 2673, description: 'Liriodendron of gene, Species' }
 ],
 // genedata (actualdeploymentfromdatabaseload)
 sampleGenes: [
 { id: 'Lchi00001', name: 'AP2/ERF TF', phylostratum: 'PS8', annotation: 'AP2/ERFtranscription factors', bestHit: 'Cinnamomum micranthum', evalue: '1e-156', identity: 78.5 },
 { id: 'Lchi00025', name: 'TPS1', phylostratum: 'PS9', annotation: 'terpene synthases', bestHit: 'Persea americana', evalue: '3e-142', identity: 72.3 },
 { id: 'Lchi00089', name: 'MYB TF', phylostratum: 'PS7', annotation: 'R2R3-MYBtranscription factors', bestHit: 'Amborella trichopoda', evalue: '5e-89', identity: 65.8 },
 { id: 'Lchi00156', name: 'NAC TF', phylostratum: 'PS6', annotation: 'NACtranscription factors', bestHit: 'Selaginella moellendorffii', evalue: '2e-78', identity: 58.2 },
 { id: 'Lchi00234', name: 'MADS-box', phylostratum: 'PS8', annotation: 'MADS-boxtranscription factors', bestHit: 'Nelumbo nucifera', evalue: '8e-134', identity: 75.6 },
 { id: 'Lchi00312', name: 'CKX', phylostratum: 'PS5', annotation: 'cytokinin oxidase', bestHit: 'Physcomitrella patens', evalue: '4e-95', identity: 62.4 },
 { id: 'Lchi00456', name: 'TPS2', phylostratum: 'PS11', annotation: 'terpene synthases2', bestHit: 'Liriodendron tulipifera', evalue: '0.0', identity: 98.7 },
 { id: 'Lchi00567', name: 'HSP70', phylostratum: 'PS1', annotation: 'protein70', bestHit: 'Escherichia coli', evalue: '1e-178', identity: 68.9 },
 { id: 'Lchi00678', name: 'POD', phylostratum: 'PS3', annotation: 'oxidationenzyme', bestHit: 'Chlamydomonas reinhardtii', evalue: '6e-112', identity: 71.2 },
 { id: 'Lchi00789', name: 'SOD', phylostratum: 'PS2', annotation: 'superoxide dismutase', bestHit: 'Saccharomyces cerevisiae', evalue: '2e-98', identity: 64.5 },
 { id: 'Lchi00890', name: 'LEC1', phylostratum: 'PS5', annotation: 'embryodevelopmentregulation', bestHit: 'Marchantia polymorpha', evalue: '7e-67', identity: 55.3 },
 { id: 'Lchi00912', name: 'FT', phylostratum: 'PS7', annotation: 'Flower', bestHit: 'Ginkgo biloba', evalue: '3e-85', identity: 69.8 },
 { id: 'Lchi01023', name: 'AG', phylostratum: 'PS8', annotation: 'AGAMOUS', bestHit: 'Magnolia grandiflora', evalue: '1e-145', identity: 82.3 },
 { id: 'Lchi01156', name: 'PI', phylostratum: 'PS8', annotation: 'PISTILLATA', bestHit: 'Laurus nobilis', evalue: '5e-128', identity: 76.9 },
 { id: 'Lchi01289', name: 'ANS', phylostratum: 'PS8', annotation: 'Flowersynthesisenzyme', bestHit: 'Nymphaea colorata', evalue: '2e-156', identity: 79.4 },
 { id: 'Lchi01345', name: 'CHS', phylostratum: 'PS4', annotation: 'chalcone synthase', bestHit: 'Klebsormidium nitens', evalue: '4e-102', identity: 67.8 },
 { id: 'Lchi01478', name: 'DFR', phylostratum: 'PS7', annotation: 'dihydroflavonol reductase', bestHit: 'Cycas revoluta', evalue: '9e-118', identity: 73.2 },
 { id: 'Lchi01589', name: 'Lchi-novel1', phylostratum: 'PS11', annotation: 'functionprotein', bestHit: 'No significant hit', evalue: '-', identity: 0 },
 { id: 'Lchi01623', name: 'WOX', phylostratum: 'PS5', annotation: 'WUSCHEL', bestHit: 'Physcomitrium patens', evalue: '6e-72', identity: 58.9 },
 { id: 'Lchi01789', name: 'PIN', phylostratum: 'PS4', annotation: 'growth', bestHit: 'Chara braunii', evalue: '8e-95', identity: 63.4 },
 { id: 'Lchi01890', name: 'ARF', phylostratum: 'PS4', annotation: 'growthresponse', bestHit: 'Spirogloea muscicola', evalue: '3e-88', identity: 61.2 },
 { id: 'Lchi01956', name: 'Lchi-specific2', phylostratum: 'PS11', annotation: 'Liriodendronprotein', bestHit: 'Liriodendron chinense', evalue: '0.0', identity: 100 },
 { id: 'Lchi02034', name: 'RPL10', phylostratum: 'PS1', annotation: 'proteinL10', bestHit: 'Methanococcus jannaschii', evalue: '1e-89', identity: 72.1 },
 { id: 'Lchi02156', name: 'EF1a', phylostratum: 'PS1', annotation: '1α', bestHit: 'Thermococcus kodakarensis', evalue: '1e-198', identity: 85.6 }
 ],
 // stratumfunctionenrichment
 enrichment: {
 'PS1': ['', 'protein', 'DNA', 'metabolism'],
 'PS2': ['function', 'endoplasmic reticulum', 'cell', 'signal transduction'],
 'PS3': ['photosynthesis', 'development', '', 'conservation'],
 'PS4': ['cellsynthesis', 'hormone', 'development', ''],
 'PS5': ['embryo', 'response', 'formation', 'spore development'],
 'PS6': ['development', 'synthesis', '', 'supports'],
 'PS7': ['seeddevelopment', 'dormancyregulation', 'accumulation', 'Flowerdevelopment'],
 'PS8': ['Flowerorgandevelopment', 'fruitMaturation', 'pollination interactions', ''],
 'PS9': ['volatilessynthesis', 'metabolism', 'Flowerby', 'secondary metabolism'],
 'PS10': ['', '', '', 'geographic distribution'],
 'PS11': ['Species', '', '', '']
 }
 };

 function GeneAgeTool() {
 const [query, setQuery] = useState('');
 const [records, setRecords] = useState(null);
 const [problem, setProblem] = useState('');
 const [result, setResult] = useState(null);
 useEffect(() => {
 let closed = false;
 fetch('./data/transcriptomics/gene_evolution.json')
 .then(r => { if (!r.ok) throw new Error(); return r.json(); })
 .then(rows => { if (!closed) setRecords(rows); })
 .catch(() => { if (!closed) setProblem('Gene records could not be loaded. Reload this page to retry.'); });
 return () => { closed = true; };
 }, []);
 const run = e => {
 e.preventDefault();
 const id = query.trim().replace(/^lchi/i,'Lchi');
 setResult(null);
 if (!id) return setProblem('Enter a gene ID.');
 if (!records || !Object.hasOwn(records, id)) return setProblem('Gene not found. Check the exact Lchi identifier.');
 const [age, ratio] = records[id];
 if (!Number.isInteger(age)) return setProblem('No phylostratum is recorded for this gene.');
 setProblem('');
 setResult({gene_id:id, phylostratum:'PS' + age, dN_dS:Number.isFinite(ratio) ? ratio : 'NA'});
 };
 return (
 <div className="space-y-4">
 <p>Look up an exact <i>L. chinense</i> MAKER identifier in the Expression Atlas gene table. PS1 to PS11 are relative age classes. NA indicates a missing dN/dS value.</p>
 <form onSubmit={run} className="flex gap-3 flex-wrap">
 <input aria-label="Gene ID" type="text" className="border rounded px-3 py-2" value={query} onChange={e => {setQuery(e.target.value); setResult(null); if (records) setProblem('');}} placeholder="Lchi13652" />
 <button type="submit" disabled={!records} className="bg-emerald-800 text-white rounded px-4 py-2">{records ? 'Query' : 'Loading'}</button>
 </form>
 <div role="status">{problem || (result && <p><strong>{result.gene_id}</strong> · {result.phylostratum} · dN/dS {result.dN_dS}</p>)}</div>
 {result && <DownloadButtons data={[result]} filename="gene_age_results" formats={['csv','tsv','json']} />}
 </div>
 );
 }


 // Species profiles and local image credits
 const speciesData = [
 { id: 'chinense', name: 'Liriodendron chinense', commonName: 'Liriodendron chinense', englishName: 'Chinese Tulip Tree', distribution: 'southern China and northern Vietnam', conservationStatus: 'See IUCN', genomeSize: '1.74 Gb', chromosomeNumber: '2n = 38', geneCount: '35,269', ncbiTaxId: '3414', color: '#2D5A27', image: '🌳', imageUrl: 'assets/chinese-tulip-tree-flower-profile.jpg', iconUrl: 'assets/liriodendron-chinense-botanical-garden.jpg', ploidy: 'diploid', description: 'A deciduous member of the magnolia family with saddle-shaped leaves and tulip-like flowers.' },
 { id: 'tulipifera', name: 'Liriodendron tulipifera', commonName: 'Liriodendron tulipifera', englishName: 'American Tulip Tree', distribution: 'eastern North America', conservationStatus: 'See IUCN', genomeSize: '~1.8 Gb', chromosomeNumber: '2n = 38', geneCount: '29,655', ncbiTaxId: '3415', color: '#8B4513', image: '🍂', imageUrl: 'assets/liriodendron-tulipifera-duke-forest.jpg', iconUrl: 'assets/liriodendron-tulipifera-duke-forest.jpg', ploidy: 'diploid', description: 'A deciduous tree native to eastern North America, also known as yellow poplar.' },
 { id: 'hybrid_2x', name: 'Liriodendron × sinoamericanum', commonName: 'Hybrid Liriodendron (diploid)', englishName: 'Hybrid Tulip Tree (Diploid)', distribution: 'cultivated', conservationStatus: 'Not applicable', genomeSize: '~1.8 Gb', chromosomeNumber: '2n = 38', geneCount: 'Not provided', ncbiTaxId: '-', color: '#6B8E23', image: '🌱', imageUrl: 'assets/hybrid-tulip-tree-flower-front.jpg', iconUrl: 'assets/liriodendron-hybrid-leaf-commons.jpg', ploidy: 'diploid', description: 'Diploid hybrids of the Chinese and American tulip trees. Photographs illustrate the hybrid and do not establish ploidy.' },
 { id: 'hybrid_4x', name: 'Liriodendron × sinoamericanum', commonName: 'Hybrid Liriodendron (tetraploid)', englishName: 'Hybrid Tulip Tree (Tetraploid)', distribution: 'cultivated', conservationStatus: 'Not applicable', genomeSize: '~3.5 Gb', chromosomeNumber: '4n = 76', geneCount: 'Not provided', ncbiTaxId: '-', color: '#9932CC', ploidy: 'tetraploid', description: 'Tetraploid hybrid material used for comparisons with diploid trees.' }
 ];

 // Omics categories
 const omicsCategories = [
 { id: 'genomics', name: 'Genomics', english: 'Genomics', icon: 'dna', color: '#E74C3C', description: 'Reference assemblies and genome annotation', imageUrl: 'assets/index-embedded-20.png' },
 { id: 'resequencing', name: 'Resequencing', english: 'Resequencing', icon: 'git-branch', color: '#E91E63', description: 'Population variation and selection analysis', imageUrl: 'assets/index-embedded-21.png' },
 { id: 'transcriptomics', name: 'Transcriptomics', english: 'Transcriptomics', icon: 'file-text', color: '#3498DB', description: 'RNA-seq expression and differential expression', imageUrl: 'assets/index-embedded-22.png' },
 { id: 'mirna', name: 'miRNA', english: 'miRNA', icon: 'share-2', color: '#00BCD4', description: 'miRNA sequences, targets and regulatory networks', imageUrl: 'assets/index-embedded-23.png' },
 { id: 'proteomics', name: 'Proteomics', english: 'Proteomics', icon: 'flask-conical', color: '#9B59B6', description: 'Protein identification, abundance and phosphorylation data', imageUrl: 'assets/index-embedded-24.png' },
 { id: 'metabolomics', name: 'Metabolomics', english: 'Metabolomics', icon: 'atom', color: '#27AE60', description: 'Raw spectra, metabolite profiles and pathway data', imageUrl: 'assets/index-embedded-25.png' },
 { id: 'epigenomics', name: 'Epigenomics', english: 'Epigenomics', icon: 'layers', color: '#F39C12', description: 'DNA methylation and regulatory data' }
 ];

 // Four prominent user-facing omics layers. Related specialist data remain
 // available within their parent layer instead of becoming separate top tabs.
 const primaryOmicsGroups = [
 { id: 'genomics', name: 'Genomics', icon: 'dna', color: '#C95443', description: 'Reference genomes, population resequencing and epigenomic resources', types: ['genomics', 'resequencing', 'epigenomics'] },
 { id: 'transcriptomics', name: 'Transcriptomics', icon: 'file-text', color: '#3478B8', description: 'RNA-seq, miRNA-seq and EST projects with six expression matrices', types: ['transcriptomics', 'mirna'] },
 { id: 'proteomics', name: 'Proteomics', icon: 'flask-conical', color: '#76549D', description: 'Protein identification, abundance, phosphorylation and mass-spectrometry files', types: ['proteomics'] },
 { id: 'metabolomics', name: 'Metabolomics', icon: 'atom', color: '#2D8A62', description: 'Metabolite profiles, raw spectra, processed tables and pathway resources', types: ['metabolomics'] }
 ];

 const genomicsSubmodules = [
 { id: 'resources', name: 'Genome Resources', icon: 'dna', description: 'Reference assemblies, genome annotations and epigenomic resources', types: ['genomics', 'epigenomics'] },
 { id: 'resequencing', name: 'Resequencing Data', icon: 'git-branch', description: 'Population resequencing, SNP variation and selection resources', types: ['resequencing'] },
 { id: 'comparative', name: 'Comparative Genomics', icon: 'git-compare', description: 'Synteny, dot plots and cross-species genome comparison', types: [] }
 ];

 // Build the complete transcriptome study catalog from all RNA-related records
 // in the embedded 682-run NCBI table. This keeps the project cards and run
 // browser synchronized and prevents manually curated entries from going stale.
 const TRANSCRIPTOME_STRATEGIES = new Set(['RNA-Seq', 'miRNA-Seq', 'EST']);
 const EXPRESSION_ATLAS_PROJECTS = new Set([
 'PRJNA559687', 'PRJNA780974', 'PRJNA1177383',
 'PRJNA679089', 'PRJNA679101', 'PRJNA761222'
 ]);
 const TRANSCRIPTOME_TITLE_OVERRIDES = {
 PRJNA1051388: 'Comparative petal transcriptomes',
 PRJNA218529: 'Leaf and petal transcriptomes',
 PRJNA508825: 'Comparative leaf transcriptomes',
 PRJNA790721: 'Four-organ miRNA atlas',
 PRJNA929421: 'Comparative Liriodendron petal transcriptomes'
 };

 const transcriptomeSpeciesIds = (scientificName = '') => {
 const label = String(scientificName).trim();
 if (/hybrid cultivar|\sx\s/i.test(label) || label === 'Liriodendron') return ['hybrid_2x'];
 const ids = [];
 if (label.includes('Liriodendron chinense')) ids.push('chinense');
 if (label.includes('Liriodendron tulipifera')) ids.push('tulipifera');
 return ids;
 };

 const transcriptomeProjectCatalog = (() => {
 const projects = new Map();
 (NCBI_SAMPLES_DATA || []).forEach((sample) => {
 if (!TRANSCRIPTOME_STRATEGIES.has(sample.LibraryStrategy) || !sample.BioProject) return;
 if (!projects.has(sample.BioProject)) {
 projects.set(sample.BioProject, {
 accession: sample.BioProject,
 runs: new Set(),
 samples: new Set(),
 strategies: new Set(),
 speciesLabels: new Set(),
 speciesIds: new Set(),
 titles: new Set(),
 years: []
 });
 }
 const project = projects.get(sample.BioProject);
 if (sample.Run) project.runs.add(sample.Run);
 if (sample.SampleName) project.samples.add(sample.SampleName);
 if (sample.LibraryStrategy) project.strategies.add(sample.LibraryStrategy);
 if (sample.ScientificName) project.speciesLabels.add(sample.ScientificName);
 transcriptomeSpeciesIds(sample.ScientificName).forEach(id => project.speciesIds.add(id));
 if (sample.Column_1) project.titles.add(sample.Column_1);
 const year = Number.parseInt(String(sample.ReleaseDate || '').slice(0, 4), 10);
 if (Number.isFinite(year)) project.years.push(year);
 });

 return Array.from(projects.values()).map((project) => {
 const strategies = Array.from(project.strategies);
 const sourceTitle = TRANSCRIPTOME_TITLE_OVERRIDES[project.accession] || Array.from(project.titles)[0] || `${project.accession} transcriptome project`;
 const normalizedTitle = sourceTitle.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
 const title = normalizedTitle.charAt(0).toUpperCase() + normalizedTitle.slice(1);
 const speciesLabels = Array.from(project.speciesLabels);
 const expressionAtlas = EXPRESSION_ATLAS_PROJECTS.has(project.accession);
 const downloads = [
 { name: 'NCBI BioProject', url: `https://www.ncbi.nlm.nih.gov/bioproject/${project.accession}` },
 { name: `Browse ${project.runs.size} SRA runs`, url: `https://www.ncbi.nlm.nih.gov/Traces/study/?acc=${project.accession}` }
 ];
 if (expressionAtlas) downloads.unshift({ name: 'Open Expression Atlas', url: 'gene_expression_explorer.html' });
 return {
 id: `ncbi-transcriptome-${project.accession.toLowerCase()}`,
 title,
 type: strategies.join(' + '),
 accession: project.accession,
 samples: `${project.runs.size} SRA runs`,
 runCount: project.runs.size,
 year: project.years.length? Math.max(...project.years): '-',
 source: 'NCBI SRA',
 dataLevel: 'Raw sequencing accessions and run-level metadata',
 technique: strategies.join(' + '),
 sampleType: `${project.samples.size} NCBI sample${project.samples.size === 1? '': 's'}`,
 description: `${title}. Includes ${project.runs.size} public run record${project.runs.size === 1? '': 's'} from ${project.samples.size} sample${project.samples.size === 1? '': 's'} across ${speciesLabels.join(', ')}.`,
 speciesIds: Array.from(project.speciesIds),
 omicsType: strategies.includes('miRNA-Seq')? 'mirna': 'transcriptomics',
 expressionAtlas,
 downloads
 };
 }).sort((a, b) => Number(b.expressionAtlas) - Number(a.expressionAtlas) || Number(b.year || 0) - Number(a.year || 0) || a.accession.localeCompare(b.accession));
 })();

 // Preserve the verified processed diploid/tetraploid transcriptome study that
 // is publication-backed but has no NCBI SRA BioProject in the embedded table.
 const tetraploidTranscriptomeSource = (PUBLIC_OMICS.datasets || []).find(dataset => dataset.id === 'tetraploid-hybrid-proteome-2021');
 const curatedTranscriptomeStudies = tetraploidTranscriptomeSource? [{
 ...tetraploidTranscriptomeSource,
 id: 'curated-transcriptome-tetraploid-2021',
 omicsType: 'transcriptomics',
 speciesIds: ['hybrid_2x', 'hybrid_4x'],
 title: 'Diploid–tetraploid hybrid transcriptome–proteome comparison',
 type: 'RNA-seq + iTRAQ',
 expressionAtlas: false,
 runCount: 0
 }]: [];

 const transcriptomeSummary = {
 bioprojects: transcriptomeProjectCatalog.length,
 studies: transcriptomeProjectCatalog.length + curatedTranscriptomeStudies.length,
 runs: transcriptomeProjectCatalog.reduce((sum, dataset) => sum + dataset.runCount, 0),
 rnaSeqRuns: transcriptomeProjectCatalog.filter(dataset => dataset.type === 'RNA-Seq').reduce((sum, dataset) => sum + dataset.runCount, 0),
 mirnaRuns: transcriptomeProjectCatalog.filter(dataset => dataset.type === 'miRNA-Seq').reduce((sum, dataset) => sum + dataset.runCount, 0),
 estRuns: transcriptomeProjectCatalog.filter(dataset => dataset.type === 'EST').reduce((sum, dataset) => sum + dataset.runCount, 0),
 expressionDatasets: transcriptomeProjectCatalog.filter(dataset => dataset.expressionAtlas).length,
 expressionLibraries: 135,
 conditionGroups: 45,
 genes: 35269
 };

 // Dataset information (keep the original complete data)
 const referenceGenomeOverview = [
 { speciesId: 'chinense', species: 'Liriodendron chinense', commonName: 'Chinese tulip tree', assembly: 'v2.1', genomeSize: '1.74 Gb', chromosomes: '19', genes: '35,269', accession: 'PRJNA418360' },
 { speciesId: 'tulipifera', species: 'Liriodendron tulipifera', commonName: 'American tulip tree', assembly: 'YP108A_766 v1.0', genomeSize: '~1.8 Gb', chromosomes: '19', genes: '29,655', accession: 'YP108A_766 v1.0' }
 ];

 const datasetsInfo = {
 chinense: {
 genomics: [
 { id: 'reference-genome-lchinense-v2.1', title: 'Liriodendron chinense reference genome v2.1', type: 'Chromosome-level reference genome', accession: 'PRJNA418360', size: '1.74 Gb', year: 2019, source: 'Nature Plants', doi: '10.1038/s41477-018-0323-6', description: 'Chromosome-level reference assembly of the Chinese tulip tree: 19 chromosomes. The local GFF contains 35,269 distinct mRNA IDs, matching the 35,269 protein records. The full assembly FASTA is listed in the availability manifest.', downloads: [{ name: 'GFF annotation', url: '中国鹅掌楸参考基因组/Liriodendronchinense.gff.gz' }, { name: 'Protein FASTA', url: '中国鹅掌楸参考基因组/Lchi_protein.fasta.gz' }, { name: 'Assembly availability', url: 'EXCLUDED_LARGE_FILES.tsv' }] },
 { title: 'Liriodendron chinense chloroplast genome', type: 'Organelle genome', accession: 'MN496081-MN496084', size: '~159 kb', year: 2020, source: 'Biological Research', doi: '10.1186/s40659-020-00289-0', description: 'Four chloroplast genome accessions with 45 SNPs and 17 InDels.', downloads: ['MN496081','MN496082','MN496083','MN496084'].map(id => ({ name: 'GenBank ' + id, url: 'https://www.ncbi.nlm.nih.gov/nuccore/' + id })) }
 ],
 resequencing: [
 { id: 'wgs-prjna418361', title: 'Liriodendron population resequencing', type: 'Whole-genome resequencing', accession: 'PRJNA418361', speciesIds: ['chinense','tulipifera'], source: 'NCBI SRA', description: 'Resequencing of Chinese and American tulip trees from different regions. Filter the WGS table by PRJNA418361 to view the 20 runs in this collection.', downloads: [{name: 'NCBI BioProject', url:'https://www.ncbi.nlm.nih.gov/bioproject/PRJNA418361'}] }
 ],
 transcriptomics: [],
 mirna: [],
 proteomics: publicOmicsForSpecies('chinense', 'proteomics'),
 metabolomics: publicOmicsForSpecies('chinense', 'metabolomics'),
 epigenomics: [{ title: 'Alternative splicing atlas', type: 'regulation', events: '6,751 genes with AS', year: 2023, source: 'Tree Genetics & Genomes', description: 'Alternative splicing in L. chinense. The event table is unavailable in this release.', downloads: [] }]
 },
 tulipifera: {
 genomics: [{ id: 'reference-genome-ltulipifera-yp108a-766-v1.0', title: 'Liriodendron tulipifera reference genome YP108A_766 v1.0', type: 'Chromosome-level reference genome', accession: 'YP108A_766 v1.0', size: '~1.8 Gb', year: '-', source: 'LMDB reference-genome bundle', description: 'Chromosome-level reference assembly of the American tulip tree: 19 chromosomes. The coordinate table covers 29,655 loci and the FASTA contains 47,453 protein sequences including isoforms. The original .gff.gz filename contains a four-column table (chromosome, start, end, gene ID).', downloads: [{ name: 'Gene coordinates (TSV)', url: '北美鹅掌楸参考基因组/Ltulipifera.gff.gz' }, { name: 'Protein FASTA', url: '北美鹅掌楸参考基因组/Ltulipifera_protein.gz' }, { name: 'Assembly availability', url: 'EXCLUDED_LARGE_FILES.tsv' }] }],
 resequencing: [], transcriptomics: [], mirna: [],
 proteomics: publicOmicsForSpecies('tulipifera', 'proteomics'), metabolomics: publicOmicsForSpecies('tulipifera', 'metabolomics'), epigenomics: []
 },
 hybrid_2x: { genomics: [], resequencing: [], transcriptomics: [], mirna: [], proteomics: publicOmicsForSpecies('hybrid_2x', 'proteomics'), metabolomics: publicOmicsForSpecies('hybrid_2x', 'metabolomics'), epigenomics: [] },
 hybrid_4x: {
 genomics: [{ title: 'Tetraploid hybrid Liriodendron genome study resource', type: 'Experimental genome resource', accession: '-', size: '~3.5 Gb', year: '-', source: 'LMDB curated study', description: 'Genome-scale study resource for tetraploid hybrid Liriodendron. It is kept separate from the two species-level reference genomes.', downloads: [] }],
 resequencing: [], transcriptomics: [],
 mirna: [],
 proteomics: publicOmicsForSpecies('hybrid_4x', 'proteomics'), metabolomics: publicOmicsForSpecies('hybrid_4x', 'metabolomics'),
 epigenomics: [{ title: 'Tetraploid hybrid DNA methylation', type: 'WGBS/RRBS', accession: '-', year: '-', source: 'Internal Data', description: 'DNA methylation study of tetraploid hybrid trees.', downloads: [] }]
 }
 };

 datasetsInfo.tulipifera.resequencing.push(datasetsInfo.chinense.resequencing[0]);
 // Add every transcriptome study to each represented species bucket. The
 // existing dataset de-duplication uses the stable id, so multi-species studies
 // still appear only once when the user selects All Species.
 const completeTranscriptomeCatalog = [...transcriptomeProjectCatalog, ...curatedTranscriptomeStudies];
 completeTranscriptomeCatalog.forEach((dataset) => {
 const bucket = dataset.omicsType === 'mirna'? 'mirna': 'transcriptomics';
 (dataset.speciesIds || []).forEach((speciesId) => {
 if (!datasetsInfo[speciesId]?.[bucket]) return;
 datasetsInfo[speciesId][bucket].push(dataset);
 });
 });
 window.LMDB_TRANSCRIPTOME_CATALOG = completeTranscriptomeCatalog;
 window.LMDB_TRANSCRIPTOME_SUMMARY = transcriptomeSummary;

 // External resources
 const externalResources = [
 { name: 'NCBI Genome', url: 'https://www.ncbi.nlm.nih.gov/genome/?term=Liriodendron', icon: 'database' },
 { name: 'NCBI SRA', url: 'https://www.ncbi.nlm.nih.gov/sra/?term=Liriodendron', icon: 'download' },
 { name: 'PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Liriodendron+genome', icon: 'book-open' },
 { name: 'MassIVE / GNPS', url: 'https://massive.ucsd.edu/ProteoSAFe/static/massive.jsp', icon: 'flask-conical' },
 { name: 'PRIDE Archive', url: 'https://www.ebi.ac.uk/pride/', icon: 'layers' },
 { name: 'MetaboLights', url: 'https://www.ebi.ac.uk/metabolights/', icon: 'atom' },
 { name: 'miRBase', url: 'https://www.mirbase.org/', icon: 'share-2' }
 ];

 // Publications
 const publications = [
 { title: 'Liriodendron genome sheds light on angiosperm phylogeny and species-pair differentiation', authors: 'Chen J, Hao Z, Guang X, et al.', journal: 'Nature Plants', year: 2019, doi: '10.1038/s41477-018-0323-6', type: 'landmark' },
 { title: 'Re-annotation of the Liriodendron chinense genome identifies novel genes', authors: 'Wu H, et al.', journal: 'Tree Genetics & Genomes', year: 2023, doi: '10.1007/s11295-023-01605-x', type: 'genome' },
 { title: 'Transcriptomic analyses reveal candidate genes involved in nectary development', authors: 'Liu H, et al.', journal: 'BMC Plant Biology', year: 2019, doi: '10.1186/s12870-019-2140-0', type: 'transcriptome' }
 ];

 const resourceDownloads = [
 { name: 'User manual', description: 'Complete English guide to the database', format: 'PDF', url: 'docs/Liriodendron_Multiomics_Database_Complete_User_Manual_EN.pdf', icon: 'book-open' },
 { name: 'L. chinense annotation', description: '35,269 distinct mRNA IDs', format: 'GFF.GZ', url: '中国鹅掌楸参考基因组/Liriodendronchinense.gff.gz', icon: 'dna' },
 { name: 'L. chinense proteins', description: '35,269 protein sequences', format: 'FASTA.GZ', url: '中国鹅掌楸参考基因组/Lchi_protein.fasta.gz', icon: 'file' },
 { name: 'L. tulipifera gene coordinates', description: '29,655 loci · chromosome, start, end, ID. Four columns, legacy .gff.gz filename.', format: 'TSV.GZ', url: '北美鹅掌楸参考基因组/Ltulipifera.gff.gz', icon: 'dna' },
 { name: 'L. tulipifera proteins', description: '47,453 protein sequences including isoforms', format: 'FASTA.GZ', url: '北美鹅掌楸参考基因组/Ltulipifera_protein.gz', icon: 'file' },
 { name: 'Transcriptome project catalog', description: '26 studies with BioProject, strategy, run and sample counts', format: 'TSV', url: 'data/transcriptomics/transcriptome_projects.tsv', icon: 'file-spreadsheet' },
 { name: 'Proteomics and metabolomics download guide', description: 'Curated public project and file-level links', format: 'Markdown', url: 'data/omics/鹅掌楸公开蛋白质组与代谢组下载清单.md', icon: 'file-text' },
 { name: 'Structured public omics catalog', description: 'Machine-readable proteomics and metabolomics metadata', format: 'JavaScript', url: 'data/omics/omics_catalog.js', icon: 'database' },
 { name: 'Strict SNP filtering summary', description: 'MAF, missingness and LD-pruning statistics', format: 'TSV', url: 'data/snp/strict_snp_filter_summary.tsv', icon: 'git-branch' },
 { name: 'Large-file exclusion manifest', description: 'Files intentionally omitted from the GitHub package', format: 'TSV', url: 'EXCLUDED_LARGE_FILES.tsv', icon: 'hard-drive' }
 ];

 // ==================== AI Assistantcomponent ====================
 function AIAssistantTool() {
 const [messages, setMessages] = useState([]);
 const [inputValue, setInputValue] = useState('');
 const [isLoading, setIsLoading] = useState(false);
 const [serverOnline, setServerOnline] = useState(null); // null=checking, true, false
 const [selectedSpecies, setSelectedSpecies] = useState('chinense');
 const DEEPSEEK_KEY_STORAGE = 'lmdb_deepseek_api_key';
 const [apiKeyInput, setApiKeyInput] = useState(() => localStorage.getItem(DEEPSEEK_KEY_STORAGE) || '');
 const [apiKeySaved, setApiKeySaved] = useState(() => Boolean(localStorage.getItem(DEEPSEEK_KEY_STORAGE)));
 const messagesEndRef = useRef(null);

 // ── API config ──────────────────────────────────────────────────────
 const API_URL = 'https://api.deepseek.com/chat/completions';
 const MODEL = 'deepseek-v4-flash';
 // Genome sequence API. Disabled by default: the public build has no backend,
 // and an https:// page cannot reach http://localhost (blocked as mixed content).
 // To enable, set window.LMDB_GENOME_API = 'https://your-host/api' before this script.
 const GEN_SRV = (typeof window !== 'undefined' && window.LMDB_GENOME_API) || null;

 const saveDeepSeekKey = () => {
 const key = apiKeyInput.trim();
 if (!key) return;
 localStorage.setItem(DEEPSEEK_KEY_STORAGE, key);
 setApiKeySaved(true);
 };

 const clearDeepSeekKey = () => {
 localStorage.removeItem(DEEPSEEK_KEY_STORAGE);
 setApiKeyInput('');
 setApiKeySaved(false);
 };

 // ── Check genome server on mount ────────────────────────────────────
 useEffect(() => {
 if (!GEN_SRV) { setServerOnline(false); return; }
 const check = async () => {
 try {
 const r = await fetch(`${GEN_SRV}/ping`, {
 signal: AbortSignal.timeout(3000)
 });
 const d = await r.json();
 setServerOnline(d.status === 'ok');
 } catch (e) {
 setServerOnline(false);
 }
 };
 check();
 }, []);

 // ── Scroll to bottom ────────────────────────────────────────────────
 const scrollToBottom = () => {
 messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
 };
 useEffect(() => { if(messages.length) scrollToBottom(); }, [messages]);

 // ── Extract gene IDs from user text ─────────────────────────────────
 const extractGeneIds = (text) => {
 const m1 = text.match(/Lchi\d+/gi) || [];
 const m2 = (text.match(/Litul\.[A-Za-z0-9]+(?:\.[0-9]+)?/gi)) || [];
 return [...new Set([...m1,...m2])];
 };

 // ── Detect which sequence types user wants ───────────────────────────
 const detectSeqTypes = (text) => {
 const t = text.toLowerCase();
 const types = ['gene_info'];
 if (t.match(/cds||coding|exon|exon/)) types.push('cds');
 if (t.match(/protein|protein||amino||peptide/)) types.push('protein');
 if (t.match(/promoter|promoter||upstream|5.*utr/)) types.push('promoter');
 if (t.match(/|downstream|3.*utr/)) types.push('downstream');
 // default: return all if only gene_info
 if (types.length === 1) { types.push('cds', 'protein', 'promoter'); }
 return types;
 };

 // ── Fetch gene data from genome server ──────────────────────────────
 const fetchGeneData = async (geneId, species, types) => {
 const url = `${GEN_SRV}/gene?id=${encodeURIComponent(geneId)}&species=${species}&types=${types.join(',')}`;
 const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
 return await r.json();
 };

 // ── Format server response as readable context ───────────────────────
 // Server returns: { gene_id, species, found, data: { gene_info, cds, protein, promoter } }
 const formatGeneContext = (geneId, resp) => {
 if (!resp || resp.error) return `[${geneId}: databasemediumnot foundgene]\n`;
 if (!resp.found) return `[${geneId}: not found in the genome databaseFound]\n`;
 const data = resp.data || {};
 let ctx = `## gene ${geneId} of genomeinformation\n`;
 if (data.gene_info) {
 const g = data.gene_info;
 ctx += `- Chromosomes/Scaffold: ${g.chromosome}\n`;
 ctx += `- position: ${g.start}–${g.end} (${g.strand} )\n`;
 ctx += `- genelength: ${g.gene_length? g.gene_length.toLocaleString(): (g.end - g.start + 1).toLocaleString()} bp\n`;
 if (g.cds_exons) ctx += `- CDSexon: ${g.cds_exons}\n`;
 if (g.cds_coords && g.cds_coords.length) {
 ctx += `- CDScoordinate: ${g.cds_coords.slice(0,5).map(([s,e]) => s+'-'+e).join(', ')}${g.cds_coords.length > 5? '...': ''}\n`;
 }
 }
 if (data.cds) {
 const c = data.cds;
 ctx += `\n### CDSsequence (${c.full_length || c.length} bp${c.truncated? ', truncated3000bp': ''})\n`;
 ctx += '```\n' + c.sequence + '\n```\n';
 }
 if (data.protein) {
 const p = data.protein;
 ctx += `\n### proteinsequence (${p.full_length || p.length} aa${p.truncated? ', truncated': ''})\n`;
 ctx += '```\n' + p.sequence + '\n```\n';
 }
 if (data.promoter) {
 const pr = data.promoter;
 ctx += `\n### promoter/upstream sequence (${pr.length} bp, region: ${pr.region || ''})\n`;
 ctx += `- notes: ${pr.note || '2000 bp'}\n`;
 ctx += '```\n' + pr.sequence + '\n```\n';
 }
 if (data.downstream) {
 const ds = data.downstream;
 ctx += `\n### downstream sequence (${ds.length} bp)\n`;
 ctx += '```\n' + ds.sequence + '\n```\n';
 }
 return ctx;
 };

 // ── Build dynamic system prompt ─────────────────────────────────────
 const buildSystemPrompt = async (userText) => {
 const basePrompt = `You are a guide to the Liriodendron Multi-omics Database (LMDB).
The portal covers L. chinense, L. tulipifera and their hybrids. It provides four omics catalogs,
an expression atlas, SNP summaries, and gene age and annotation lookup.
Only describe data provided in this conversation. Treat demonstrations as illustrative.
Do not invent gene-specific values or claim to have queried an external service.
Genome service connected: ${serverOnline ? 'yes':'no'}.`;

 const geneIds = extractGeneIds(userText);
 if (!geneIds.length ||!serverOnline) return basePrompt;

 const seqTypes = detectSeqTypes(userText);
 const species = userText.match(/tulipifera|North America/i)? 'tulipifera': selectedSpecies;
 let geneContext = '\n\n---\n## Genome database records\n';

 for (const gid of geneIds.slice(0, 3)) {
 try {
 const data = await fetchGeneData(gid, species, seqTypes);
 geneContext += formatGeneContext(gid, data);
 } catch (e) {
 geneContext += `[${gid}: Queryfailed - ${e.message}]\n`;
 }
 }
 geneContext += '\n---\nbyReal Datauser questions. userrequiressequence, of information. ';
 return basePrompt + geneContext;
 };

 // ── Render a single message ─────────────────────────────────────────
 const renderMessage = (content) => {
 // Convert markdown-ish to HTML
 const lines = content.split('\n');
 return lines.map((line, i) => {
 if (line.startsWith('### ')) return React.createElement('div', { key: i, className: 'font-bold text-emerald-700 mt-2 mb-1', children: line.slice(4) });
 if (line.startsWith('## ')) return React.createElement('div', { key: i, className: 'font-bold text-emerald-800 mt-3 mb-1 border-b border-emerald-200 pb-1', children: line.slice(3) });
 if (line.startsWith('- ')) return React.createElement('div', { key: i, className: 'text-gray-700 pl-3', children: '• ' + line.slice(2) });
 if (line.startsWith('```')) return null;
 if (line.match(/^[ACGT]{20,}$/) || line.match(/^[ACDEFGHIKLMNPQRSTVWY]{10,}$/)) {
 return React.createElement('div', { key: i, className: 'font-mono text-xs bg-gray-100 rounded px-2 py-0.5 my-0.5 text-gray-700 break-all', children: line });
 }
 if (line.startsWith('---')) return React.createElement('hr', { key: i, className: 'border-emerald-100 my-1' });
 if (!line.trim()) return React.createElement('div', { key: i, className: 'h-1' });
 // Bold
 const boldParts = line.split(/(\*\*[^*]+\*\*)/);
 const rendered = boldParts.map((p, j) => p.startsWith('**')? React.createElement('strong', { key: j }, p.slice(2, -2)): p);
 return React.createElement('div', { key: i, className: 'text-gray-700' },...rendered);
 }).filter(Boolean);
 };

 // ── Send message ────────────────────────────────────────────────────
 const sendMessage = async (text) => {
 if (!text.trim() || isLoading) return;
 const userMessage = { role: 'user', content: text };
 setMessages(prev => [...prev, userMessage]);
 setInputValue('');
 setIsLoading(true);

 try {
 const storedKey = apiKeyInput.trim();
 if (!storedKey) {
 setMessages(prev => [...prev, {
 role: 'assistant',
 content: 'Enter a DeepSeek API key to use the assistant. Saving the key is optional.'
 }]);
 setIsLoading(false);
 return;
 }
 const systemPromptText = await buildSystemPrompt(text);
 const response = await fetch(API_URL, {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${storedKey}`
 },
 body: JSON.stringify({
 model: MODEL,
 messages: [
 { role: 'system', content: systemPromptText },...messages.slice(-8).map(m => ({ role: m.role, content: m.content })),
 userMessage
 ],
 max_tokens: 2048,
 temperature: 0.7,
 stream: false
 })
 });
 const data = await response.json().catch(() => ({}));
 if (!response.ok || data.error) {
 throw new Error(data.error?.message || `DeepSeek API failed (${response.status})`);
 }
 const assistantMessage = {
 role: 'assistant',
 content: data.choices?.[0]?.message?.content || ',. '
 };
 setMessages(prev => [...prev, assistantMessage]);
 } catch (error) {
 console.error('API Error:', error);
 setMessages(prev => [...prev, {
 role: 'assistant',
 content: `The request failed. Check the API key and connection. ${error.message}`
 }]);
 } finally {
 setIsLoading(false);
 }
 };

 // ── Preset questions ────────────────────────────────────────────────
 const presetQuestions = [
 'What can I find in LMDB?',
 'How do I search the expression atlas?',
 'What is the difference between a study and a run?'
 ];

 // ── Render ──────────────────────────────────────────────────────────
 return React.createElement('div', { className: 'flex flex-col h-full' },
 // Header bar
 React.createElement('div', { className: 'flex items-center gap-2 px-4 py-2 border-b border-emerald-100 bg-emerald-50 rounded-t-xl flex-wrap' },
 React.createElement('span', { className: 'font-semibold text-emerald-800 text-sm' }, 'LMDB Assistant'),
 // Server status badge (only when a genome API is configured)
 GEN_SRV && React.createElement('span', {
 className: `text-xs px-2 py-0.5 rounded-full font-medium ${
 serverOnline === null? 'bg-yellow-100 text-yellow-700':
 serverOnline? 'bg-green-100 text-green-700': 'bg-red-100 text-red-600'
 }`
 }, serverOnline === null? '⏳ Connecting': serverOnline? '🟢 Genome library connected': '🔴 Genome library offline'),
 // Species selector
 React.createElement('select', {
 value: selectedSpecies,
 onChange: e => setSelectedSpecies(e.target.value),
 className: 'ml-auto text-xs border border-emerald-200 rounded px-2 py-0.5 bg-white text-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-400'
 },
 React.createElement('option', { value: 'chinense' }, 'Liriodendron chinense'),
 React.createElement('option', { value: 'tulipifera' }, 'Liriodendron tulipifera')
 )
 ),
 // DeepSeek key panel
 React.createElement('div', { className: 'mx-4 mt-3 p-3 bg-white border border-emerald-100 rounded-xl shadow-sm' },
 React.createElement('div', { className: 'flex items-center gap-2 flex-wrap' },
 React.createElement('span', { className: 'text-xs font-semibold text-emerald-800' }, 'DeepSeek API'),
 React.createElement('span', { className: 'text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100' }, MODEL),
 React.createElement('span', {
 className: `text-[11px] px-2 py-0.5 rounded-full ${apiKeySaved? 'bg-green-50 text-green-700 border border-green-100': 'bg-amber-50 text-amber-700 border border-amber-100'}`
 }, apiKeySaved? 'Saved locally': 'Key required')
 ),
 React.createElement('div', { className: 'mt-2 flex gap-2' },
 React.createElement('input', {
 type: 'password',
 value: apiKeyInput,
 onChange: e => {
 setApiKeyInput(e.target.value);
 setApiKeySaved(!!e.target.value && e.target.value === localStorage.getItem(DEEPSEEK_KEY_STORAGE));
 },
 placeholder: ' DeepSeek API Key',
 className: 'flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent bg-white'
 }),
 React.createElement('button', {
 onClick: saveDeepSeekKey,
 disabled:!apiKeyInput.trim(),
 className: 'px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white rounded-lg text-xs font-medium transition-colors'
 }, 'Save'),
 React.createElement('button', {
 onClick: clearDeepSeekKey,
 className: 'px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-medium transition-colors'
 }, 'Clear')
 ),
 React.createElement('div', { className: 'mt-1 text-xs text-gray-600' }, 'Messages go to DeepSeek. Saving stores your key in this browser. Use Clear to remove it.')
 ),
 // Offline warning (only meaningful for a local run with the genome API enabled)
 GEN_SRV && serverOnline === false && React.createElement('div', {
 className: 'mx-4 mt-2 p-2 bg-orange-50 border border-orange-200 rounded text-xs text-orange-700'
 }, '⚠️ The genome server is not running. Start genome_server.py (python genome_server.py) and refresh to enable CDS, protein, and promoter sequence queries.'),
 // Messages
 React.createElement('div', { className: 'flex-1 overflow-y-auto p-4 space-y-3', style: { minHeight: 0, maxHeight: '420px' } },
 messages.length === 0 && React.createElement('div', { className: 'text-center py-8' },
 React.createElement('div', { className: 'text-4xl mb-3' }, '🧬'),
 React.createElement('div', { className: 'text-gray-500 text-sm mb-1 font-medium' }, 'LMDB Assistant'),
 React.createElement('div', { className: 'text-gray-400 text-xs' },
 serverOnline? 'The local genome service is connected.': 'Ask about the database. Live genome queries are unavailable on this site.'
 ),
 React.createElement('div', { className: 'mt-4 flex flex-wrap gap-2 justify-center' },
 presetQuestions.map((q, i) =>
 React.createElement('button', {
 key: i,
 onClick: () => sendMessage(q),
 className: 'text-xs px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-full border border-emerald-200 transition-colors'
 }, q)
 )
 )
 ),
 messages.map((msg, idx) =>
 React.createElement('div', {
 key: idx,
 className: `flex ${msg.role === 'user'? 'justify-end': 'justify-start'}`
 },
 React.createElement('div', {
 className: msg.role === 'user'? 'max-w-xs bg-emerald-600 text-white rounded-2xl rounded-tr-sm px-4 py-2 text-sm': 'max-w-xl bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3 text-sm'
 },
 msg.role === 'user'? msg.content: React.createElement('div', {},...renderMessage(msg.content))
 )
 )
 ),
 isLoading && React.createElement('div', { className: 'flex justify-start' },
 React.createElement('div', { className: 'bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3' },
 React.createElement('div', { className: 'flex items-center gap-2 text-gray-400 text-sm' },
 React.createElement('div', { className: 'flex gap-1' },
 [0,1,2].map(i => React.createElement('div', {
 key: i,
 className: 'w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce',
 style: { animationDelay: `${i * 0.15}s` }
 }))
 ),
 serverOnline? 'Searching genome data and preparing an answer...': 'Thinking...'
 )
 )
 ),
 React.createElement('div', { ref: messagesEndRef })
 ),
 // Input area
 React.createElement('div', { className: 'p-3 border-t border-gray-100 bg-gray-50 rounded-b-xl' },
 React.createElement('div', { className: 'flex gap-2' },
 React.createElement('input', {
 type: 'text',
 value: inputValue,
 onChange: e => setInputValue(e.target.value),
 onKeyDown: e => e.key === 'Enter' &&!e.shiftKey && sendMessage(inputValue),
 placeholder: serverOnline? 'Enter a gene ID (e.g., Lchi33543) or ask a question...': 'Ask a question and press Enter...',
 className: 'flex-1 text-sm border border-gray-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent bg-white',
 disabled: isLoading
 }),
 React.createElement('button', {
 onClick: () => sendMessage(inputValue),
 disabled: isLoading ||!inputValue.trim(),
 className: 'px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white rounded-xl text-sm font-medium transition-colors'
 }, isLoading? '...': 'Send')
 )
 )
 );
 }

 // ==================== primer designtoolcomponent ====================
 function PrimerDesignTool() {
 const [sequence, setSequence] = useState('');

 const exampleSequence = `>Liriodendron_gene
ATGGCTAGCTCAGACGATCGATCGATCGATCGATCGATCGTAGCTAGCTAGCTAGCTA
GCTAGCTAGCTAGCTAGCTAGCTAGCTAGCGATCGATCGATCGATCGATCGATCGATC
GATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGA`;

 return (
 <div className="space-y-6">
 <div className="p-4 bg-teal-500/10 border border-teal-500/30 rounded-xl">
 <p className="text-gray-800 text-sm flex items-center gap-2">
 <Icon name="info" size={16} />
 This tool links to online Primer3 services for designing high-quality PCR primers.
 </p>
 </div>

 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 <div className="space-y-4">
 <div>
 <label className="block text-gray-800 text-sm mb-2">Input template sequence (copy to an online tool)</label>
 <textarea value={sequence} onChange={(e) => setSequence(e.target.value)} placeholder={">gene_name\nATCGATCGATCG..."} className="w-full h-48 px-4 py-3 bg-white border border-teal-700/50 rounded-xl text-gray-800 font-mono text-sm resize-none" />
 <button onClick={() => setSequence(exampleSequence)} className="mt-2 text-xs text-gray-800 hover:text-gray-800">Load example sequence</button>
 </div>
 </div>

 <div className="space-y-4">
 <div className="bg-gradient-to-br from-teal-800/40 to-cyan-800/40 border border-teal-600/30 rounded-xl p-6">
 <h3 className="text-gray-800 font-semibold mb-4 flex items-center gap-2">
 <Icon name="test-tube" className="text-gray-800" size={24} />
 Online Primer Design Tools
 </h3>
 <div className="space-y-3">
 <a href="https://www.primer3plus.com/" target="_blank" rel="noopener noreferrer" className="block w-full py-3 bg-teal-600 hover:bg-teal-500 text-gray-800 rounded-xl font-medium transition-all text-center">
 <span className="flex items-center justify-center gap-2"><Icon name="external-link" size={18} />Open Primer3Plus</span>
 </a>
 <a href="https://primer3.ut.ee/" target="_blank" rel="noopener noreferrer" className="block w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-gray-800 rounded-xl font-medium transition-all text-center">
 <span className="flex items-center justify-center gap-2"><Icon name="external-link" size={18} />Open Primer3Web</span>
 </a>
 <a href="https://www.ncbi.nlm.nih.gov/tools/primer-blast/" target="_blank" rel="noopener noreferrer" className="block w-full py-3 bg-blue-600 hover:bg-blue-500 text-gray-800 rounded-xl font-medium transition-all text-center">
 <span className="flex items-center justify-center gap-2"><Icon name="external-link" size={18} />Open NCBI Primer-BLAST</span>
 </a>
 </div>
 <p className="text-gray-700 text-xs mt-4">Tip: copy the sequence on the left and paste it into the online tool.</p>
 </div>

 <div className="bg-white border border-teal-700/30 rounded-xl p-4">
 <h4 className="text-gray-800 font-medium text-sm mb-3">Primer Design Guidelines</h4>
 <ul className="text-gray-700 text-sm space-y-2">
 <li>• Primer length: 18-25 bp</li>
 <li>• Tm: 57-63°C</li>
 <li>• GC content: 40-60%</li>
 <li>• qPCR amplicon: 80-200 bp</li>
 </ul>
 </div>
 </div>
 </div>

 <div className="bg-white border border-teal-700/30 rounded-xl p-4">
 <div className="flex items-center justify-between gap-4 flex-wrap">
 <h4 className="text-gray-800 font-semibold flex items-center gap-2">
 <Icon name="scissors" size={18} className="text-gray-800" />
 CRISPR Primer Design (sgRNA / Knockout Validation)
 </h4>
 <a
 href="crispr_primer_designer.html"
 target="_blank"
 rel="noopener noreferrer"
 className="text-xs px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-gray-800 transition-all flex items-center gap-2"
 >
 <Icon name="external-link" size={14} />
 Open in New Window
 </a>
 </div>
 <p className="text-gray-700 text-sm mt-2">
 The embedded CRISPR primer designer below is loaded in an iframe to keep it isolated from other modules.
 </p>
 <div className="mt-4 rounded-xl overflow-hidden border border-teal-700/20">
 <iframe
 title="CRISPR Primer Designer"
 src="crispr_primer_designer.html"
 className="w-full"
 style={{ height: '820px', background: 'white' }}
 />
 </div>

 <div className="bg-white border border-teal-700/30 rounded-xl p-4">
 <div className="flex items-center justify-between gap-4 flex-wrap">
 <h4 className="text-gray-800 font-semibold flex items-center gap-2">
 <Icon name="test-tube" size={18} className="text-gray-800" />
 Gene Overexpression Primer Design (Vector / Homology Arms / Tags)
 </h4>
 <a
 href="primer_designer.html"
 target="_blank"
 rel="noopener noreferrer"
 className="text-xs px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-gray-800 transition-all flex items-center gap-2"
 >
 <Icon name="external-link" size={14} />
 Open in New Window
 </a>
 </div>
 <p className="text-gray-700 text-sm mt-2">
 The embedded overexpression primer design tool below is loaded in an iframe to avoid style or script conflicts with the main page.
 </p>
 <div className="mt-4 rounded-xl overflow-hidden border border-teal-700/20">
 <iframe
 title="Overexpression Primer Designer"
 src="primer_designer.html"
 className="w-full"
 style={{ height: '1280px', background: 'white' }}
 />
 </div>
 </div>

 </div>
 </div>
 );
 }

 // ==================== applicationcomponent ====================

 function LiriodendronDatabase() {
 const initialTab = new URLSearchParams(window.location.search).get('tab') === 'datasets'? 'datasets': 'overview';
 const [activeTab, setActiveTab] = useState(initialTab);
 const [selectedSpecies, setSelectedSpecies] = useState('all');
 const [selectedOmics, setSelectedOmics] = useState('genomics');
 const [genomicsView, setGenomicsView] = useState('resources');
 const [searchQuery, setSearchQuery] = useState('');
 const [expandedDataset, setExpandedDataset] = useState(null);
 const [activeTool, setActiveTool] = useState('hub');
 const [activeToolCategory, setActiveToolCategory] = useState('all');
 const lang = 'en';
 // English-only text helper.
 const t = (zh, en) => en;
 const selectedOmicsGroup = primaryOmicsGroups.find(group => group.id === selectedOmics) || primaryOmicsGroups[0];
 const activeGenomicsModule = genomicsSubmodules.find(module => module.id === genomicsView) || genomicsSubmodules[0];

 const filteredDatasets = useMemo(() => {
 const resultMap = new Map();
 const speciesList = selectedSpecies === 'all'? ['chinense', 'tulipifera', 'hybrid_2x', 'hybrid_4x']: [selectedSpecies];
 const selectedGroup = primaryOmicsGroups.find(group => group.id === selectedOmics);
 const genomicsModule = genomicsSubmodules.find(module => module.id === genomicsView);
 const omicsList = selectedOmics === 'genomics' && genomicsModule
 ? genomicsModule.types
 : selectedGroup? selectedGroup.types: omicsCategories.map(o => o.id);
 speciesList.forEach(species => {
 omicsList.forEach(omics => {
 const datasets = datasetsInfo[species]?.[omics] || [];
 datasets.forEach(dataset => {
 const key = dataset.id || `${species}:${omics}:${dataset.title}`;
 if (!resultMap.has(key)) {
 resultMap.set(key, {...dataset, species, speciesIds: dataset.speciesIds || [species], omicsType: omics });
 }
 });
 });
 });
 let results = Array.from(resultMap.values());
 if (searchQuery) {
 const query = searchQuery.trim().toLowerCase();
 results = results.filter(dataset => [
 dataset.title,
 dataset.titleZh, dataset.type, dataset.doi,
 dataset.description,
 dataset.accession,
 dataset.source,
 dataset.technique,
 dataset.sampleType,
 ...(dataset.speciesIds || []).map(id => speciesData.find(item => item.id === id)?.name)
 ].filter(Boolean).join(' ').toLowerCase().includes(query));
 }
 return results;
 }, [selectedSpecies, selectedOmics, genomicsView, searchQuery]);

 const datasetStats = useMemo(() => {
 let total = 0;
 let byOmics = {};
 const seen = new Set();
 omicsCategories.forEach(cat => { byOmics[cat.id] = 0; });
 ['chinense', 'tulipifera', 'hybrid_2x', 'hybrid_4x'].forEach(species => {
 omicsCategories.forEach(cat => {
 const datasets = datasetsInfo[species]?.[cat.id] || [];
 datasets.forEach(dataset => {
 const key = dataset.id || `${species}:${cat.id}:${dataset.title}`;
 if (!seen.has(key)) {
 seen.add(key);
 total += 1;
 byOmics[cat.id] += 1;
 }
 });
 });
 });
 return { total, byOmics };
 }, []);

 const tabs = [
 { id: 'overview', name: 'Home', icon: 'home', description: 'Database overview' },
 { id: 'species', name: 'Species', icon: 'trees', description: 'Species profiles, reference assemblies, distribution and specimens' },
 { id: 'datasets', name: 'Omics Data', icon: 'activity', description: 'Search genomics, transcriptomics, proteomics, metabolomics and other curated datasets' },
 { id: 'tools', name: 'Analysis Tools', icon: 'wrench', description: 'Sequence, genome, expression, breeding and metabolism analysis' },
 { id: 'publications', name: 'Resources', icon: 'book-open', description: 'Literature, external databases and downloads' }
 ];

 const renderGenomicsSubnav = () => (
 <section className="grid grid-cols-1 md:grid-cols-3 gap-3 lmdb-genomics-subnav" aria-label="Genomics modules">
 {genomicsSubmodules.map((module) => {
 const isActive = genomicsView === module.id && (module.id === 'comparative'? activeTab === 'comparative': activeTab === 'datasets');
 const datasetCount = module.types.reduce((sum, type) => sum + (datasetStats.byOmics[type] || 0), 0);
 return (
 <button
 key={module.id}
 type="button"
 onClick={() => handleGenomicsModule(module.id)}
 aria-pressed={isActive}
 className={`rounded-xl border p-3 text-left transition-all lmdb-genomics-module-card ${isActive? 'border-emerald-700 bg-emerald-50 shadow-sm ring-1 ring-emerald-700/20': 'border-emerald-700/25 bg-white hover:border-emerald-700/60 hover:bg-emerald-50/50'}`}
 >
 <div className="flex items-start gap-3">
 <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isActive? 'bg-emerald-800 text-white': 'bg-emerald-100 text-emerald-800'}`}>
 <Icon name={module.icon} size={18} />
 </span>
 <span className="min-w-0">
 <strong className="block text-sm text-gray-900">{module.name}</strong>
 <span className="block text-[11px] leading-snug text-gray-600 mt-1">{module.description}</span>
 <span className="inline-flex mt-2 text-[11px] font-semibold text-emerald-800">
 {module.id === 'comparative'? 'Open synteny analysis': `${datasetCount} ${datasetCount===1?'dataset':'datasets'}`}
 </span>
 </span>
 </div>
 </button>
 );
 })}
 </section>
 );

 const toolCategories = [
 { id: 'all', name: 'All Tools', icon: 'layout-grid', description: 'Browse the complete analysis toolbox' },
 { id: 'sequence', name: 'Sequence & Protein', icon: 'search', description: 'Alignment, primer design, protein annotation and structure' },
 { id: 'genome', name: 'Genome & Variation', icon: 'dna', description: 'Genome browsing, SNPs, orthologs, synteny and gene age' },
 { id: 'expression', name: 'Expression & Regulation', icon: 'activity', description: 'Expression and gene annotation lookup' },
 { id: 'breeding', name: 'Breeding & Ploidy', icon: 'sprout', description: 'Heterosis, dosage effects and transformation resources' },
 { id: 'metabolism', name: 'Metabolism & Traits', icon: 'flower-2', description: 'Pathways, floral scent and trait-related chemistry' },
 { id: 'assistant', name: 'AI Assistant', icon: 'bot', description: 'Database guidance and gene-oriented questions' }
 ];

 const toolsList = [
 { id: 'ai', category: 'assistant', name: 'AI Assistant', icon: 'bot', description: 'Optional external service. Requires a configured API key.' },
 { id: 'blast', category: 'sequence', name: 'NCBI BLAST', icon: 'search', description: 'External link to NCBI BLAST' },
 { id: 'primer', category: 'sequence', name: 'Primer3 Design', icon: 'test-tube', description: 'Online primer design tool' },
 { id: 'uniprot', category: 'sequence', name: 'UniProt Database', icon: 'database', description: 'Protein sequence and function search' },
 { id: 'structure', category: 'sequence', name: 'Protein Structure (ESMFold)', icon: 'cube', description: 'ESMFold prediction and 3D visualization' },
 { id: 'browser', category: 'genome', name: 'Genome Browser', icon: 'bar-chart-3', description: 'Visualize genome annotation' },
 { id: 'snp', category: 'genome', name: 'Population SNP Atlas', icon: 'git-branch', description: 'Strict-filtered SNP browser for 233 resequenced samples' },
 { id: 'ortholog', category: 'genome', name: 'Ortholog Analysis', icon: 'layers', description: 'Cross-species ortholog comparison' },
 { id: 'synteny', category: 'genome', name: 'Synteny Analysis', icon: 'align-horizontal-justify-center', description: 'Four-species genome comparison' },
 { id: 'geneage', category: 'genome', name: 'Gene Age Query', icon: 'clock', description: 'Look up a precomputed phylostratum by gene ID' },
 { id: 'expression', category: 'expression', name: 'Expression Atlas', icon: 'activity', description: 'Query six integrated transcriptome expression matrices' },
 { id: 'mirna', category: 'expression', name: 'miRNA Target', icon: 'share-2', description: 'miRNA–mRNA interaction analysis' },
 { id: 'gokegg', category: 'expression', name: 'GO/KEGG Annotation Lookup', icon: 'pie-chart', description: 'Gene GO and KEGG pathway lookup' },
 { id: 'coexpression', category: 'expression', name: 'Co-expression Network', icon: 'network', description: 'Gene regulatory network analysis' },
 { id: 'heterosis', category: 'breeding', name: 'Heterosis Analysis', icon: 'trending-up', description: 'Parent versus hybrid comparison' },
 { id: 'ploidy', category: 'breeding', name: 'Ploidy Dosage', icon: 'layers-2', description: 'Diploid versus tetraploid gene dosage' },
 { id: 'transformation', category: 'breeding', name: 'Transformation', icon: 'flask-conical', description: 'Somatic embryogenesis and transformation resources' },
 { id: 'pathway', category: 'metabolism', name: 'Pathway', icon: 'route', description: 'Metabolic pathway visualization' },
 { id: 'floral', category: 'metabolism', name: 'Floral Scent', icon: 'flower-2', description: 'Terpenoid synthesis and fragrance traits' }
 ];

 const suspended = {"browser": "Example coordinates conflict with the reference gene locations.", "synteny": "Example blocks contain inconsistent gene locations.", "mirna": "Target identifiers and gene labels are inconsistent.", "pathway": "Example pathway assignments conflict with the annotation table. Use GO/KEGG Annotation Lookup.", "transformation": "The gene filter returns unrelated records.", "structure": "The embedded prediction service failed to return a structure."};
 const examples = new Set(["ortholog", "coexpression", "heterosis", "ploidy", "floral"]);

 const {showTab, openTool, selectToolCategory, showLayer, handleGenomicsModule, showSpecies, selectDataset, showRuns, showDownloads} =
   usePortalNav({tabs, toolsList, suspended, toolCategories, primaryOmicsGroups, genomicsSubmodules, speciesData,
     setActiveTab, setSelectedOmics, setSelectedSpecies, setGenomicsView, setActiveTool, setActiveToolCategory, setSearchQuery, setExpandedDataset});
 const activeToolInfo = toolsList.find(tool => tool.id === activeTool);
 const activeToolCategoryInfo = toolCategories.find(category => category.id === activeToolCategory) || toolCategories[0];
 const visibleTools = toolsList.filter(tool => activeToolCategory === 'all' || tool.category === activeToolCategory)
   .sort((a,b) => (suspended[a.id]?2:+examples.has(a.id)) - (suspended[b.id]?2:+examples.has(b.id)));
 const portal = { Icon, tabs, activeTab, showTab, openTool, showLayer, showSpecies, showRuns, selectDataset, showDownloads,
   primaryOmicsGroups, datasetsInfo, datasetStats, speciesData, externalResources, toolsList, suspended, examples, transcriptomeSummary, handleGenomicsModule };
 return (
 <div className="lmdb-shell">
 <PortalHeader {...portal}/>
 <main id="content" className={activeTab === 'overview' ? 'front' : 'inside lm-wrap'}>
 {(activeTab === 'datasets' || activeTab === 'comparative') && <div className="subnav" aria-label="Omics data categories">
 {primaryOmicsGroups.map(g=><button key={g.id} onClick={()=>showLayer(g.id)} aria-pressed={selectedOmics===g.id}>
 <Icon name={g.icon} size={17}/>{g.name}<span>{g.types.reduce((n,type)=>n+datasetStats.byOmics[type],0)}</span></button>)}
 </div>}
 {activeTab==='tools' && <div className="subnav" aria-label="Analysis tool categories">
 {toolCategories.map(g=><button key={g.id} onClick={()=>selectToolCategory(g.id)} aria-pressed={activeToolCategory===g.id}>{g.name}</button>)}
 </div>}
 {activeTab === 'overview' && <Overview {...portal}/>}
 {/* Species Tab */}
 {activeTab === 'species' && (
 <div className="space-y-6 animate-fade-in">
 <div className="flex gap-2 mb-6 flex-wrap">
 <button onClick={() => showTab('species')} className={`px-4 py-2 rounded-lg text-sm ${selectedSpecies === 'all'? 'bg-emerald-600 text-white': 'bg-white text-gray-800'}`}>All Species</button>
 {speciesData.map(s => <button key={s.id} onClick={() => showSpecies(s.id)} className={`px-4 py-2 rounded-lg text-sm ${selectedSpecies === s.id? 'bg-emerald-600 text-white': 'bg-white text-gray-800'}`}>{s.commonName}</button>)}
 </div>
 {(selectedSpecies === 'all'? speciesData: speciesData.filter(s => s.id === selectedSpecies)).map(species => (
 <div key={species.id} className="rounded-2xl bg-white border border-emerald-700/30 overflow-hidden" style={{ borderLeftWidth: '4px', borderLeftColor: species.color }}>
 <div className="p-6">
 <div className="flex items-start gap-4">
 {species.iconUrl && <img src={species.iconUrl} alt={`${species.commonName} botanical photograph`} className="h-14 w-14 shrink-0 rounded-xl border border-emerald-700/20 object-cover shadow-sm" />}
 <div className="flex-1">
 <div className="flex items-center gap-3 mb-1 flex-wrap">
 <h2 className="text-xl font-bold text-gray-800 italic font-serif">{species.name}</h2>
 <span className={`px-2 py-0.5 rounded-full text-xs ${species.ploidy === 'tetraploid'? 'bg-purple-500/20 text-gray-800': 'bg-emerald-500/20 text-gray-800'}`}>{species.ploidy}</span>
 </div>
 <p className="text-gray-800">{species.englishName}</p>
 <p className="text-gray-700 text-sm mt-2">{species.description}</p>
 {species.id === 'tulipifera' && <p className="credit">
 Flower photographed in Durham, North Carolina, by <a href="https://commons.wikimedia.org/wiki/File:Liriodendron_tulipifera_tulip_close.jpg" target="_blank" rel="noopener">Dcrjsr</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>
 </p>}
 </div>
 </div>
 <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mt-4 pt-4 border-t border-emerald-700/30">
 <div><span className="text-gray-700 text-xs">Genome size</span><p className="text-gray-800">{species.genomeSize}</p></div>
 <div><span className="text-gray-700 text-xs">Chromosomes</span><p className="text-gray-800">{species.chromosomeNumber}</p></div>
 <div><span className="text-gray-700 text-xs">Local gene IDs</span><p className="text-gray-800">{species.geneCount}</p></div>
 <div><span className="text-gray-700 text-xs">Distribution</span><p className="text-gray-800">{species.distribution}</p></div>
 <div><span className="text-gray-700 text-xs">Conservation</span><p className="text-gray-800">{species.ncbiTaxId === '-' ? 'Not applicable' : <a className="underline" href={'https://www.iucnredlist.org/search?query='+encodeURIComponent(species.name)+'&searchType=species'} target="_blank" rel="noopener">Check IUCN</a>}</p></div>
 <div><span className="text-gray-700 text-xs">NCBI TaxID</span><p className="text-gray-800">{species.ncbiTaxId}</p></div>
 </div>
 </div>
 </div>
 ))}
 </div>
 )}
 {/* Datasets Tab */}
 {activeTab === 'datasets' && (
 <div className="space-y-6 animate-fade-in">
 <div className="rounded-2xl border border-emerald-700/30 bg-white p-5 lmdb-datasets-heading">
 <div className="flex flex-col sm:flex-row sm:items-center gap-4">
 <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${selectedOmicsGroup.color}18` }}>
 <Icon name={selectedOmicsGroup.icon} size={28} style={{ color: selectedOmicsGroup.color }} />
 </div>
 <div className="flex-1">
 <div className="text-emerald-800 text-xs font-semibold uppercase tracking-wider mb-1">Omics Data · Four primary layers</div>
 <h2 className="text-2xl font-semibold text-gray-900">{selectedOmics === 'genomics'? activeGenomicsModule.name: selectedOmicsGroup.name}</h2>
 <p className="text-gray-600 text-sm mt-1">{selectedOmics === 'genomics'? activeGenomicsModule.description: selectedOmicsGroup.description}</p>
 </div>
 <div className="rounded-xl bg-emerald-50 border border-emerald-700/20 px-5 py-3 text-center shrink-0">
 <strong className="block text-2xl text-emerald-800">{filteredDatasets.length}</strong>
 <span className="text-xs text-gray-600">datasets shown</span>
 </div>
 </div>
 </div>
 {selectedOmics === 'genomics' && renderGenomicsSubnav()}
 {selectedOmics === 'genomics' && genomicsView === 'resources' && (
 <section className="rounded-2xl border border-emerald-700/30 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-5 lmdb-reference-panel" aria-label="Two Liriodendron reference genomes">
 <div className="flex flex-col lg:flex-row lg:items-end gap-3 mb-4">
 <div className="flex-1">
 <div className="text-emerald-800 text-xs font-semibold uppercase tracking-wider">Reference foundation · both extant species</div>
 <h3 className="text-xl font-semibold text-gray-900 mt-1">Two chromosome-level reference genomes</h3>
 <p className="text-sm text-gray-600 mt-2 leading-relaxed">LMDB provides independent reference assemblies for Chinese tulip tree and American tulip tree. Select an assembly to see its files. Counts refer to the annotation files in this release.</p>
 </div>
 <span className="inline-flex items-center justify-center rounded-full bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shrink-0">2 species · 2 references</span>
 </div>
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
 {referenceGenomeOverview.map((reference, index) => (
 <button key={reference.speciesId} type="button" onClick={() => { selectDataset("genomics","resources",datasetsInfo[reference.speciesId].genomics[0].id); }} className={`rounded-xl border p-4 text-left transition-all lmdb-reference-card hover:-translate-y-0.5 hover:shadow-md ${index === 0? 'border-emerald-700/35 bg-white hover:border-emerald-700': 'border-amber-700/35 bg-white hover:border-amber-700'}`}>
 <div className="flex items-start justify-between gap-3">
 <div>
 <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${index === 0? 'bg-emerald-100 text-emerald-800': 'bg-amber-100 text-amber-800'}`}>{reference.commonName}</span>
 <strong className="block text-lg text-gray-900 italic font-serif mt-2 lmdb-reference-name">{reference.species}</strong>
 <span className="block text-xs text-gray-500 mt-1 lmdb-reference-assembly">Assembly {reference.assembly}</span>
 </div>
 <Icon name="dna" size={24} className={index === 0? 'text-emerald-700': 'text-amber-700'} />
 </div>
 <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-gray-200 lmdb-reference-meta">
 <span><strong className="block text-sm text-gray-900">{reference.genomeSize}</strong><small className="text-[10px] text-gray-500">Genome</small></span>
 <span><strong className="block text-sm text-gray-900">{reference.chromosomes}</strong><small className="text-[10px] text-gray-500">Chromosomes</small></span>
 <span><strong className="block text-sm text-gray-900">{reference.genes}</strong><small className="text-[10px] text-gray-500">Local gene IDs</small></span>
 </div>
 <span className="block text-[11px] text-gray-500 mt-3 lmdb-reference-id">Accession / assembly ID: {reference.accession}</span>
 </button>
 ))}
 </div>
 </section>
 )}
 {selectedOmics === 'transcriptomics' && (
 <section className="rounded-2xl border border-blue-700/25 bg-gradient-to-r from-blue-50 via-white to-cyan-50 p-5" aria-label="Complete transcriptome catalog summary">
 <div className="flex flex-col lg:flex-row lg:items-center gap-5">
 <div className="flex-1">
 <div className="text-blue-800 text-xs font-semibold uppercase tracking-wider">Complete transcriptome collection</div>
 <h3 className="text-xl font-semibold text-gray-900 mt-1">Liriodendron transcriptome projects</h3>
 <p className="text-sm text-gray-600 mt-2 leading-relaxed">Project cards are generated from every RNA-Seq, miRNA-Seq and EST record in the NCBI catalog. The six datasets with processed expression matrices are marked below.</p>
 <p className="text-xs text-gray-500 mt-2">{transcriptomeSummary.rnaSeqRuns} RNA-Seq · {transcriptomeSummary.mirnaRuns} miRNA-Seq · {transcriptomeSummary.estRuns} EST run records</p>
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
 {[
 ['Studies', transcriptomeSummary.studies],
 ['BioProjects', transcriptomeSummary.bioprojects],
 ['SRA runs', transcriptomeSummary.runs],
 ['Expression matrices', transcriptomeSummary.expressionDatasets]
 ].map(([label, value]) => (
 <div key={label} className="rounded-xl bg-white border border-blue-700/15 px-4 py-3 text-center min-w-[105px]">
 <strong className="block text-xl text-blue-800">{value}</strong>
 <span className="text-[11px] text-gray-600">{label}</span>
 </div>
 ))}
 </div>
 </div>
 <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-blue-700/15">
 <a href="gene_expression_explorer.html" className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"><Icon name="bar-chart-3" size={14} />Open Expression Atlas</a>
 <a href="data/transcriptomics/transcriptome_projects.tsv" download className="inline-flex items-center gap-2 rounded-lg bg-white border border-blue-700/25 px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 transition-colors"><Icon name="download" size={14} />Download project catalog</a>
 <span className="inline-flex items-center text-xs text-gray-500 sm:ml-auto">6 matrices · {transcriptomeSummary.expressionLibraries} libraries · {transcriptomeSummary.conditionGroups} condition groups · {transcriptomeSummary.genes.toLocaleString()} genes</span>
 </div>
 </section>
 )}
 <div className="flex flex-wrap gap-4 p-4 rounded-xl bg-white border border-emerald-700/30">
 <div className="flex items-center gap-2"><Icon name="filter" className="text-gray-800" size={16} /><span className="text-gray-800 text-sm">Filter:</span></div>
 <select aria-label="Filter datasets by species" value={selectedSpecies} onChange={(e) => {setSelectedSpecies(e.target.value); setExpandedDataset(null);}} className="px-3 py-1.5 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm">
 <option value="all">All Species</option>
 {speciesData.map(s => <option key={s.id} value={s.id}>{s.commonName}</option>)}
 </select>
 <input type="search" aria-label="Filter datasets" value={searchQuery} onChange={e=>{setSearchQuery(e.target.value);setExpandedDataset(null)}} className="flex-1 min-w-0 border rounded-lg px-3 py-2 text-sm" placeholder="Filter datasets by keyword or accession"/>
 <span className="ml-auto text-gray-700 text-sm"> {filteredDatasets.length} {filteredDatasets.length===1?'dataset':'datasets'}</span>
 </div>
 <div className="space-y-3">
 {filteredDatasets.length === 0? (
 <div className="text-center py-12 text-gray-700"><Icon name="database" className="mx-auto mb-3 opacity-50" size={48} /><p>No matching datasets found</p></div>
 ): filteredDatasets.map((dataset, idx) => {
 const speciesNames = (dataset.speciesIds || [dataset.species]).map(id => speciesData.find(s => s.id === id)?.name).filter(Boolean).join(' · ');
 const omicsInfo = omicsCategories.find(o => o.id === dataset.omicsType);
 const entry = dataset.id || dataset.species+':'+dataset.omicsType+':'+dataset.title;
 const isExpanded = expandedDataset === entry;
 return (
 <div key={entry} data-expanded={isExpanded} className="dataset rounded-xl bg-white border border-emerald-700/30 overflow-hidden hover:border-emerald-600/50 transition-all">
 <div className="p-4 cursor-pointer" role="button" tabIndex={0} aria-expanded={isExpanded} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.currentTarget.click()}}} onClick={() => setExpandedDataset(isExpanded? null: entry)}>
 <div className="flex items-start gap-4">
 <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${omicsInfo?.color}20` }}>
 <Icon name={omicsInfo?.icon || 'file'} size={20} style={{ color: omicsInfo?.color }} />
 </div>
 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-2 flex-wrap mb-1">
 <h3 className="text-gray-800 font-medium">{dataset.title}</h3>
 <span className="px-2 py-0.5 rounded text-xs bg-emerald-50 text-emerald-900">{dataset.type}</span>
 {dataset.expressionAtlas && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-800"><Icon name="bar-chart-3" size={11} />Expression matrix</span>}
 </div>
 <div className="flex items-center gap-3 text-xs text-gray-700 flex-wrap">
 <span className="italic font-serif">{speciesNames}</span>
 <span>•</span><span>{omicsInfo?.name}</span>
 {dataset.year && dataset.year!== '-' && <><span>•</span><span>{dataset.year}</span></>}
 </div>
 </div>
 <Icon name="chevron-down" className={`text-gray-700 transition-transform ${isExpanded? 'rotate-180': ''}`} size={20} />
 </div>
 </div>
 {isExpanded && (
 <div className="px-4 pb-4 pt-2 border-t border-emerald-700/30 animate-slide-down">
 <p className="text-gray-700 text-sm mb-4">{dataset.description}</p>
 {(dataset.accession || dataset.dataLevel || dataset.technique || dataset.sampleType) && (
 <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
 {dataset.accession && dataset.accession !== "-" && <div className="rounded-lg bg-emerald-50 px-3 py-2"><span className="block text-[10px] uppercase tracking-wide text-gray-500">Accession</span><strong className="text-xs text-gray-800 break-all">{dataset.accession}</strong></div>}
 {dataset.dataLevel && <div className="rounded-lg bg-emerald-50 px-3 py-2"><span className="block text-[10px] uppercase tracking-wide text-gray-500">Data level</span><strong className="text-xs text-gray-800">{dataset.dataLevel}</strong></div>}
 {dataset.technique && <div className="rounded-lg bg-emerald-50 px-3 py-2"><span className="block text-[10px] uppercase tracking-wide text-gray-500">Platform</span><strong className="text-xs text-gray-800">{dataset.technique}</strong></div>}
 {dataset.sampleType && <div className="rounded-lg bg-emerald-50 px-3 py-2"><span className="block text-[10px] uppercase tracking-wide text-gray-500">Material</span><strong className="text-xs text-gray-800">{dataset.sampleType}</strong></div>}
 </div>
 )}
 <div className="flex flex-wrap gap-2">
 {!dataset.downloads?.length && <p className="text-sm text-gray-600">Metadata only. No downloadable files are available for this entry.</p>}
 {dataset.fileCount && <a href={`multiomics.html?dataset=${dataset.accession.toLowerCase()}#file-browser`} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs hover:bg-emerald-900 transition-all"><Icon name="list" size={12} />Browse {dataset.fileCount} files</a>}
 {dataset.downloads?.map((dl, i) => dl.url.startsWith("ftp://") ? <span key={i} className="text-xs break-all self-center">FTP directory · <code>{dl.url}</code></span> : (
 <a key={i} href={dl.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-700/20 text-gray-800 text-xs hover:bg-emerald-50 transition-all">
 <Icon name="external-link" size={12} />{dl.name}
 </a>
 ))}
 {dataset.doi && <a href={`https://doi.org/${dataset.doi}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/20 text-gray-800 text-xs hover:bg-blue-500/30 transition-all"><Icon name="external-link" size={12} />DOI</a>}
 </div>
 </div>
 )}
 </div>
 );
 })}
 </div>

 {/* NCBI Samples Data */}
 {((selectedOmics === 'transcriptomics') || (selectedOmics === 'genomics' && genomicsView === 'resequencing')) && (
 <section className="runs-panel rounded-xl bg-white border border-emerald-700/30 overflow-hidden mt-6">
 <div className="p-4 border-b border-emerald-700/30">
 <h2 className="font-semibold flex items-center gap-2"><Icon name="database" size={20}/>NCBI sequencing runs</h2>
 <p className="text-gray-700 text-sm mt-1" role="status" id="runCount"></p>
 </div>
 <div className="p-4">
 <div className="mb-4 flex flex-wrap gap-3">
 <input
 type="text"
 id="ncbiSampleSearch" aria-label="Search sequencing runs"
 placeholder="Search Run ID, BioProject, Sample Name..."
 className="flex-1 px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm"
 onInput={(e) => window.filterNCBISamples && window.filterNCBISamples(e.target.value)}
 />
 <select
 id="ncbiSpeciesFilter" aria-label="Run species"
 className="px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm"
 onChange={(e) => window.filterNCBISamples && window.filterNCBISamples()}
 >
 <option value="all">All Species</option>
 {[...new Set(NCBI_SAMPLES_DATA.map(r=>r.ScientificName))].sort().map(name=><option value={name} key={name}>{name}</option>)}
 </select>
 <select
 id="ncbiStrategyFilter" aria-label="Sequencing strategy"
 className="px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm"
 onChange={(e) => window.filterNCBISamples && window.filterNCBISamples()}
 >
 <option value="all">All strategies</option>
 <option value="TRANSCRIPTOME">All transcriptome runs</option>
 {[...new Set(NCBI_SAMPLES_DATA.map(r=>r.LibraryStrategy))].sort().map(s=><option value={s} key={s}>{s}</option>)}
 </select>
 </div>
 <div className="overflow-x-auto">
 <table className="w-full text-sm">
 <thead className="bg-white">
 <tr className="border-b border-emerald-700/30">
 <th className="text-left py-3 px-3 text-gray-800 font-semibold">Run ID</th>
 <th className="text-left py-3 px-3 text-gray-800 font-semibold">Species</th>
 <th className="text-left py-3 px-3 text-gray-800 font-semibold">Sample name</th>
 <th className="text-left py-3 px-3 text-gray-800 font-semibold">Sequencing strategy</th>
 <th className="text-left py-3 px-3 text-gray-800 font-semibold">BioProject</th>
 <th className="text-left py-3 px-3 text-gray-800 font-semibold">Project description</th>
 <th className="text-left py-3 px-3 text-gray-800 font-semibold">Actions</th>
 </tr>
 </thead>
 <tbody id="ncbiSamplesTableBody">
 <tr><td colSpan="7" className="text-center py-8 text-gray-700">Loading...</td></tr>
 </tbody>
 </table>
 </div>
 <button type="button" className="mt-3 text-sm font-semibold text-emerald-800 underline" onClick={() => {
 const runs = window.ncbiSamplesFiltered || [];
 if (!runs.length) return;
 downloadTSV(runs.map(({Run, BioProject, SampleName, LibraryStrategy, ScientificName}) => ({Run, BioProject, SampleName, LibraryStrategy, ScientificName})), 'LMOD_runs.tsv');
 }}>Download matching runs (TSV)</button>
 <div id="ncbiSamplesPagination" className="mt-4 flex flex-wrap items-center justify-center gap-2"></div>
 </div>
 </section>
 )}
 </div>
 )}

 {/* Comparative Genomics submodule under Genomics */}
 {activeTab === 'comparative' && (
 <div className="space-y-6 animate-fade-in">
 {renderGenomicsSubnav()}
 <div className="rounded-xl bg-white border border-emerald-700/30 overflow-hidden">
 <div className="p-6 border-b border-emerald-700/20">
 <div className="flex items-start justify-between gap-4">
 <div>
 <h3 className="text-xl font-semibold text-gray-900">{'Comparative Genomics'}</h3>
 <p className="text-gray-600 mt-2 leading-relaxed">
 {t(
 'moduleused forLiriodendron(L. chinense)andLiriodendron tulipifera(L. tulipifera) of whole-genomesynteny/alignment visualization( Dot Plot). canby,, Viewinformation. ',
 'This module provides an interactive dot-plot view for whole-genome alignment/synteny between L. chinense and L. tulipifera. Zoom, pan, and hover to inspect segment details.'
 )}
 </p>
 </div>
 <a
 href="comparative_genomics/ctg.html"
 target="_blank"
 rel="noreferrer"
 className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-all text-sm shadow-sm"
 >
 <Icon name="external-link" size={16}/>
 {'Open'}
 </a>
 </div>
 </div>

 <div className="p-4">
 <div className="rounded-xl overflow-hidden border border-gray-200">
 <iframe
 title="Comparative Genomics DotPlot"
 src="comparative_genomics/ctg.html"
 className="w-full"
 style={{ height: '760px' }}
 />
 </div>

 <div className="mt-4 text-sm text-gray-600 leading-relaxed">
 <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
 <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-700/10">
 <div className="font-semibold text-gray-800">{'Data note'}</div>
 <div className="mt-1">
 {'Derived from alignment coordinates between the two assemblies (e.g., minimap2 PAF coordinates) for overview of synteny and structural variation.'}
 </div>
 </div>
 <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-700/10">
 <div className="font-semibold text-gray-800">{'Interaction'}</div>
 <div className="mt-1">
 {'Scroll to zoom; drag to pan; hover to show segment coordinates and length.'}
 </div>
 </div>
 <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-700/10">
 <div className="font-semibold text-gray-800">{'Extend'}</div>
 <div className="mt-1">
 {'You can extend with MCScanX blocks, Ks/Ka distributions, gene family expansion/contraction, and SV annotations.'}
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 )}

{/* Publications Tab - Literature Hub */}
 {activeTab === 'publications' && (
 <div className="space-y-6 animate-fade-in">
 <section className="rounded-2xl border border-emerald-700/30 bg-white p-6">
 <div className="flex flex-col md:flex-row md:items-center gap-4">
 <div className="w-14 h-14 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0"><Icon name="library" size={28} /></div>
 <div className="flex-1">
 <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Resource Center</div>
 <h2 className="text-2xl font-semibold text-gray-900 mt-1">Literature, external databases and downloads</h2>
 <p className="text-sm text-gray-600 mt-2">Search trusted biological databases, open key Liriodendron publications, or download the curated catalogs used by LMDB.</p>
 </div>
 <div className="grid grid-cols-3 gap-2 text-center shrink-0">
 <div className="rounded-lg bg-emerald-50 px-3 py-2"><strong className="block text-lg text-emerald-800">6</strong><span className="text-[10px] text-gray-600">Databases</span></div>
 <div className="rounded-lg bg-emerald-50 px-3 py-2"><strong className="block text-lg text-emerald-800">{publications.length}</strong><span className="text-[10px] text-gray-600">Key papers</span></div>
 <div className="rounded-lg bg-emerald-50 px-3 py-2"><strong className="block text-lg text-emerald-800">{resourceDownloads.length}</strong><span className="text-[10px] text-gray-600">Downloads</span></div>
 </div>
 </div>
 </section>
 <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
 <Icon name="book-open" className="text-gray-800" size={24} />
 {'External Databases & Literature'}
 <span className="ml-2 text-sm text-gray-700">{'Real-time access to global plant databases'}</span>
 </h2>

 {/* database entry cards */}
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
 {/* PubMed */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-5 hover:border-emerald-500/50 transition-all">
 <div className="flex items-center gap-3 mb-4">
 <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
 <Icon name="book-open" className="text-gray-800" size={20} />
 </div>
 <div>
 <h3 className="text-gray-800 font-semibold">PubMed</h3>
 <p className="text-gray-700 text-xs">{'Scientific Literature'}</p>
 </div>
 </div>
 <input type="text" id="litPubmedInput" placeholder="Liriodendron genome..." className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm mb-3" />
 <div className="mb-3 grid grid-cols-2 gap-2">
 <div>
 <label className="text-gray-700 text-xs mb-1 block">{'From Year'}</label>
 <input type="number" id="litPubmedYearFrom" placeholder="1990" className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm" min="1900" max={new Date().getFullYear()} />
 </div>
 <div>
 <label className="text-gray-700 text-xs mb-1 block">{'To Year'}</label>
 <input type="number" id="litPubmedYearTo" placeholder={String(new Date().getFullYear())} className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm" min="1900" max={new Date().getFullYear()} />
 </div>
 </div>
 <button onClick={() => window.searchLitPubMed()} className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-gray-800 rounded-lg text-sm transition-all">{'Search'}</button>
 </div>

 {/* EOL Encyclopedia of Life */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-5 hover:border-emerald-500/50 transition-all">
 <div className="flex items-center gap-3 mb-4">
 <div className="w-10 h-10 rounded-lg bg-teal-500/20 flex items-center justify-center">
 <Icon name="leaf" className="text-gray-800" size={20} />
 </div>
 <div>
 <h3 className="text-gray-800 font-semibold">EOL</h3>
 <p className="text-gray-700 text-xs">{'Encyclopedia of Life'}</p>
 </div>
 </div>
 <input type="text" id="litEolInput" placeholder="Liriodendron" defaultValue="Liriodendron" className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm mb-3" />
 <button onClick={() => window.searchLitEOL()} className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-gray-800 rounded-lg text-sm transition-all">{'Search'}</button>
 </div>

 {/* iNaturalist */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-5 hover:border-emerald-500/50 transition-all">
 <div className="flex items-center gap-3 mb-4">
 <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
 <Icon name="camera" className="text-gray-800" size={20} />
 </div>
 <div>
 <h3 className="text-gray-800 font-semibold">iNaturalist</h3>
 <p className="text-gray-700 text-xs">{'Field Observations'}</p>
 </div>
 </div>
 <input type="text" id="litInatInput" placeholder="Liriodendron" defaultValue="Liriodendron" className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm mb-3" />
 <button onClick={() => window.searchLitINat()} className="w-full py-2 bg-yellow-600 hover:bg-yellow-500 text-gray-800 rounded-lg text-sm transition-all">{'Search'}</button>
 </div>

 {/* NCBI Taxonomy */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-5 hover:border-emerald-500/50 transition-all">
 <div className="flex items-center gap-3 mb-4">
 <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
 <Icon name="dna" className="text-red-600" size={20} />
 </div>
 <div>
 <h3 className="text-gray-800 font-semibold">NCBI</h3>
 <p className="text-gray-700 text-xs">{'Taxonomy & Genome'}</p>
 </div>
 </div>
 <input type="text" id="litNcbiInput" placeholder="Liriodendron" defaultValue="Liriodendron" className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm mb-3" />
 <button onClick={() => window.searchLitNCBI()} className="w-full py-2 bg-red-600 hover:bg-red-500 text-gray-800 rounded-lg text-sm transition-all">{'Search'}</button>
 </div>

 {/* CrossRef */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-5 hover:border-emerald-500/50 transition-all">
 <div className="flex items-center gap-3 mb-4">
 <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
 <Icon name="file-text" className="text-gray-800" size={20} />
 </div>
 <div>
 <h3 className="text-gray-800 font-semibold">CrossRef</h3>
 <p className="text-gray-700 text-xs">{'Citation Data'}</p>
 </div>
 </div>
 <input type="text" id="litCrossrefInput" placeholder="Liriodendron genome..." className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm mb-3" />
 <button onClick={() => window.searchLitCrossRef()} className="w-full py-2 bg-orange-600 hover:bg-orange-500 text-gray-800 rounded-lg text-sm transition-all">{'Search'}</button>
 </div>

 {/* Wikipedia */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-5 hover:border-emerald-500/50 transition-all">
 <div className="flex items-center gap-3 mb-4">
 <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
 <Icon name="globe-2" className="text-gray-800" size={20} />
 </div>
 <div>
 <h3 className="text-gray-800 font-semibold">Wikipedia</h3>
 <p className="text-gray-700 text-xs">{'Encyclopedia'}</p>
 </div>
 </div>
 <input type="text" id="litWikiInput" placeholder="Liriodendron" defaultValue="Liriodendron" className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-700/50 text-gray-800 text-sm mb-3" />
 <button onClick={() => window.searchLitWiki()} className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-gray-800 rounded-lg text-sm transition-all">{'Search'}</button>
 </div>
 </div>

 {/* search results display area */}
 <div id="litResultsArea" className="bg-white border border-emerald-700/30 rounded-xl p-6 min-h-[300px]">
 <div className="text-gray-700 text-center py-12">
 {'Select a database above to search, results will appear here'}
 </div>
 </div>

 {/* Key Publications */}
 <div className="bg-white border border-emerald-700/30 rounded-xl p-6">
 <h3 className="text-gray-800 font-semibold mb-4 flex items-center gap-2">
 <Icon name="star" className="text-gray-800" size={20} />
 {'Key Publications'}
 </h3>
 <div className="space-y-3">
 {publications.map((pub, i) => (
 <div key={i} className={`rounded-xl border p-4 transition-all hover:shadow-lg ${pub.type === 'landmark'? 'bg-gradient-to-r from-amber-100 to-emerald-100 border-amber-600/30': 'bg-white border-emerald-700/30'}`}>
 <div className="flex items-start gap-3 flex-wrap md:flex-nowrap">
 <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${pub.type === 'landmark'? 'bg-amber-500/20': 'bg-white'}`}>
 <Icon name="book-open" className={pub.type === 'landmark'? 'text-gray-800': 'text-gray-800'} size={16} />
 </div>
 <div className="flex-1">
 <h4 className="text-gray-800 font-medium text-sm mb-1">{pub.title}</h4>
 <p className="text-gray-700 text-xs">{pub.authors}</p>
 <div className="flex items-center gap-2 mt-1 text-xs flex-wrap">
 <span className="text-gray-800">{pub.journal}</span>
 <span className="text-gray-700">({pub.year})</span>
 </div>
 </div>
 <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white text-gray-800 text-xs hover:bg-emerald-700/60 transition-all shrink-0">
 <Icon name="external-link" size={10} />{'View'}
 </a>
 </div>
 </div>
 ))}
 </div>
 </div>

 {/* Download Center */}
 <section id="downloads" className="bg-white border border-emerald-700/30 rounded-xl p-6">
 <div className="flex items-start justify-between gap-4 mb-4">
 <div>
 <h3 className="text-gray-900 font-semibold flex items-center gap-2"><Icon name="download" className="text-emerald-800" size={20} />Download Center</h3>
 <p className="text-sm text-gray-600 mt-1">Download reference files, study catalogs, summaries and the user manual.</p>
 </div>
 <a href="multiomics.html" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900"><Icon name="database" size={13} />Open file catalog</a>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
 {resourceDownloads.map((file) => (
 <a key={file.url} href={file.url} download className="group flex items-center gap-3 rounded-xl border border-emerald-700/20 p-4 hover:border-emerald-700/50 hover:bg-emerald-50/50 transition-all">
 <span className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0"><Icon name={file.icon} size={19} /></span>
 <span className="flex-1 min-w-0"><strong className="block text-sm text-gray-900">{file.name}</strong><span className="block text-xs text-gray-600 mt-0.5">{file.description}</span></span>
 <span className="text-[10px] font-semibold text-emerald-800 uppercase">{file.format}</span>
 <Icon name="download" size={14} className="text-gray-400 group-hover:text-emerald-800" />
 </a>
 ))}
 </div>
 </section>
 </div>
 )}

 {/* Tools tab - complete usable analysis tools */}
 {activeTab === 'tools' && (
 <div className="space-y-6 animate-fade-in">
 {activeTool==='hub' && <section className="rounded-2xl border border-emerald-700/30 bg-white p-6">
 <div className="flex flex-col md:flex-row md:items-center gap-4">
 <div className="w-14 h-14 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0"><Icon name="wrench" size={28} /></div>
 <div className="flex-1">
 <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Tool directory</div>
 <h2 className="text-2xl font-semibold text-gray-900 mt-1">Analysis tools</h2>
 <p className="text-sm text-gray-600 mt-2">Choose a category above. Example tools use illustrative data. Unavailable tools are listed with the reason.</p>
 </div>
 <div className="grid grid-cols-2 gap-2 text-center shrink-0">
 <div className="rounded-lg bg-emerald-50 px-4 py-2"><strong className="block text-xl text-emerald-800">{toolsList.filter(t=>!suspended[t.id]&&!examples.has(t.id)).length}</strong><span className="text-[10px] text-gray-600">Tools & links</span></div>
 <div className="rounded-lg bg-emerald-50 px-4 py-2"><strong className="block text-xl text-emerald-800">{examples.size}</strong><span className="text-[10px] text-gray-600">Examples</span></div>
 </div>
 </div>
 </section>}

 {activeTool === 'hub'? (
 <>
 <section className="rounded-xl border border-emerald-700/30 bg-white p-5">
 <div className="flex items-center justify-between gap-4 mb-4">
 <div><h3 className="text-lg font-semibold text-gray-900">{activeToolCategoryInfo.name}</h3><p className="text-xs text-gray-600 mt-1">{activeToolCategoryInfo.description}</p></div>
 {activeToolCategory!== 'all' && <button type="button" onClick={() => selectToolCategory('all')} className="text-xs font-semibold text-emerald-800 hover:underline">Show all tools</button>}
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
 {visibleTools.map((tool) => (
 <button key={tool.id} type="button" disabled={Boolean(suspended[tool.id])} title={suspended[tool.id] || undefined} onClick={() => openTool(tool.id)} className="group flex items-start gap-3 rounded-xl border border-emerald-700/20 p-4 text-left hover:border-emerald-700/55 hover:bg-emerald-50/50 transition-all">
 <span className="w-10 h-10 rounded-lg bg-white border border-emerald-700/15 text-emerald-800 flex items-center justify-center shrink-0 group-hover:bg-emerald-800 group-hover:text-white"><Icon name={tool.icon} size={19} /></span>
 <span className="min-w-0"><strong className="block text-sm text-gray-900">{tool.name}{suspended[tool.id] ? " · Disabled" : examples.has(tool.id) ? " · Example only" : ""}</strong><span className="block text-xs text-gray-600 mt-1 leading-relaxed">{suspended[tool.id] || (examples.has(tool.id) ? "Illustrative data only. Excluded from the study." : tool.description)}</span></span>
 <Icon name="chevron-right" size={16} className="ml-auto mt-1 text-gray-400 group-hover:text-emerald-800" />
 </button>
 ))}
 </div>
 </section>
 </>
 ): (
 <>
 <div className="rounded-xl border border-emerald-700/25 bg-white p-3 flex flex-wrap items-center gap-2">
 <button type="button" onClick={() => showTab('tools')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"><Icon name="arrow-left" size={14} />Tool Center</button>
 <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide mx-1">{toolCategories.find(category => category.id === activeToolInfo?.category)?.name}</span>
 {toolsList.filter(tool => tool.category === activeToolInfo?.category).map((tool) => (
 <button key={tool.id} type="button" disabled={Boolean(suspended[tool.id])} title={suspended[tool.id] || undefined} onClick={() => openTool(tool.id)} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs transition-all ${activeTool === tool.id? 'bg-emerald-100 text-emerald-900 font-semibold': 'text-gray-700 hover:bg-emerald-50'}`}><Icon name={tool.icon} size={14} />{tool.name}</button>
 ))}
 </div>

 <div className="tool-workspace bg-white border border-emerald-700/30 rounded-xl p-6">
 <div className="flex items-center gap-3 mb-6 pb-4 border-b border-emerald-700/30">
 <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center"><Icon name={activeToolInfo?.icon || 'wrench'} className="text-emerald-800" size={28} /></div>
 <div><h2 className="text-xl font-semibold text-gray-800">{activeToolInfo?.name}</h2><p className="text-gray-700 text-sm">{activeToolInfo?.description}</p></div>
 </div>
 {examples.has(activeTool) && <p role="note" className="mb-4 rounded-lg border border-amber-400 p-4 text-amber-950 bg-amber-50"><strong>Illustrative example only.</strong> The identifiers and values below are a demonstration. They cannot be used as biological observations or as evidence for the study.</p>}
 {activeTool === 'ai' && <AIAssistantTool />}
 {activeTool === 'blast' && <p>Use the external NCBI service to submit a query and retrieve results. <a className="text-emerald-800 font-semibold underline" href="https://blast.ncbi.nlm.nih.gov/Blast.cgi" target="_blank" rel="noopener noreferrer">Open NCBI BLAST ↗</a></p>}
 {activeTool === 'primer' && <PrimerDesignTool />}
 {activeTool === 'uniprot' && <UniProtTool />}
 {activeTool === 'structure' && <ProteinStructureTool />}
 {activeTool === 'browser' && <GenomeBrowser />}
 {activeTool === 'expression' && <ExpressionTool />}
 {activeTool === 'snp' && <SnpTool />}
 {activeTool === 'mirna' && <MirnaTool />}
 {activeTool === 'ortholog' && <OrthologTool />}
 {activeTool === 'gokegg' && <GoKeggTool />}
 {activeTool === 'pathway' && <PathwayTool />}
 {activeTool === 'heterosis' && <HeterosisTool />}
 {activeTool === 'ploidy' && <PloidyDosageTool />}
 {activeTool === 'coexpression' && <CoexpressionTool />}
 {activeTool === 'synteny' && <SyntenyTool />}
 {activeTool === 'floral' && <FloralScentTool />}
 {activeTool === 'transformation' && <TransformationTool />}
 {activeTool === 'geneage' && <GeneAgeTool />}
 </div>
 </>
 )}

 </div>
 )}
 </main>

 {/* Footer */}
 {/* ==================== GBIF and iDigBio species distribution and specimen module ==================== */}
 {activeTab === 'species' && (
 <div className="lm-wrap mt-6" key={selectedSpecies} id="gbif-idigbio-section">
 <div className="bg-white rounded-xl p-5 border border-emerald-700/20">
 <div className="flex items-center gap-4 mb-6">
 <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center">
 <Icon name="globe" className="text-gray-800" size={28} />
 </div>
 <div>
 <h2 className="text-3xl font-bold gradient-text">
 {'Species Distribution & Specimen Records'}
 </h2>
 <p className="text-gray-700 text-sm mt-1">
 {'Integrating GBIF occurrence data and iDigBio specimen records'}
 </p>
 </div>
 </div>

 {/* tab navigation */}
 <div className="flex gap-4 mb-6 border-b border-emerald-700/30">
 <button onClick={() => showDistributionTab('gbif')} id="tab-gbif"
 className="px-6 py-3 text-gray-800 font-medium border-b-2 border-emerald-400 transition-all hover:text-emerald-800">
 GBIF Distribution
 </button>
 <button onClick={() => showDistributionTab('idigbio')} id="tab-idigbio"
 className="px-6 py-3 text-gray-800/60 font-medium border-b-2 border-transparent hover:border-emerald-400/50 transition-all hover:text-gray-800">
 iDigBio Specimens
 </button>
 </div>

 {/* GBIFPanel */}
 <div id="panel-gbif" className="distribution-panel">
 <div className="mb-6">
 <div className="flex flex-wrap gap-4 items-end">
 <div className="flex-1 min-w-[250px]">
 <label className="block text-gray-800 mb-2 text-sm font-medium">{'Scientific Name'}</label>
 <input type="text" id="gbifSpeciesInput" key={selectedSpecies} defaultValue={speciesData.find(s=>s.id===selectedSpecies)?.name || "Liriodendron chinense"}
 className="w-full px-4 py-2 bg-white border border-emerald-700/30 rounded-lg text-gray-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
 placeholder={'e.g., Liriodendron tulipifera'} />
 </div>
 <div className="w-32">
 <label className="block text-gray-800 mb-2 text-sm font-medium">{'Limit'}</label>
 <select id="gbifLimitInput" defaultValue="300"
 className="w-full px-4 py-2 bg-white border border-emerald-700/30 rounded-lg text-gray-800 focus:border-emerald-500 focus:outline-none transition-all">
 <option value="100">100</option>
 <option value="300">300</option>

 </select>
 </div>
 <button onClick={() => window.loadGBIFData()}
 className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-all shadow-lg hover:shadow-emerald-500/50 transform hover:scale-105">
 Search
 </button>
 </div>
 </div>

 <div id="gbifLoading" className="hidden flex items-center justify-center py-16">
 <div className="text-center">
 <div className="spinner mx-auto mb-4"></div>
 <p className="text-gray-800">{'Loading GBIF occurrence data...'}</p>
 </div>
 </div>

 <div id="gbifSpeciesInfo" className="hidden mb-6 p-6 bg-white rounded-xl border border-emerald-700/30">
 <h3 className="text-xl font-bold text-gray-800 mb-4">{'Species Information'}</h3>
 <div id="gbifSpeciesDetails" className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm"></div>
 </div>

 <div id="gbifStats" className="hidden grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="gbifTotalCount">0</div>
 <div className="text-sm text-gray-800/70 mt-1">{'Total Records'}</div>
 </div>
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="gbifCountryCount">0</div>
 <div className="text-sm text-gray-800/70 mt-1">{'Countries'}</div>
 </div>
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="gbifYearRange">-</div>
 <div className="text-sm text-gray-800/70 mt-1">{'Year Range'}</div>
 </div>
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="gbifBasisCount">0</div>
 <div className="text-sm text-gray-800/70 mt-1">{'Data Types'}</div>
 </div>
 </div>

 <div id="gbifMapContainer" className="hidden mb-6">
 <h3 className="text-xl font-bold text-gray-800 mb-4">{'Global Distribution Map'}</h3>
 <div id="gbifMap"></div>
 <div className="mt-2 text-xs text-gray-700">
 💡 {'Tip: Click markers for detailed records | Data source: GBIF.org'}
 </div>
 </div>

 <div id="gbifError" className="hidden p-6 bg-white border border-red-500/30 rounded-xl">
 <div className="flex items-start gap-3">
 <Icon name="alert-circle" className="text-red-600 flex-shrink-0 mt-0.5" size={24} />
 <div>
 <h4 className="font-bold text-red-600 mb-1">{'Loading Failed'}</h4>
 <p className="text-red-600" id="gbifErrorMessage"></p><a className="underline" href="https://www.gbif.org/occurrence/search" target="_blank" rel="noopener">Search GBIF directly</a>
 </div>
 </div>
 </div>
 </div>

 {/* iDigBioPanel */}
 <div id="panel-idigbio" className="distribution-panel hidden">
 <div className="mb-6">
 <div className="flex flex-wrap gap-4 items-end">
 <div className="flex-1 min-w-[250px]">
 <label className="block text-gray-800 mb-2 text-sm font-medium">{'Scientific Name'}</label>
 <input type="text" id="idigbioSpeciesInput" key={selectedSpecies} defaultValue={speciesData.find(s=>s.id===selectedSpecies)?.name || "Liriodendron chinense"}
 className="w-full px-4 py-2 bg-white border border-emerald-700/30 rounded-lg text-gray-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
 placeholder={'e.g., Liriodendron tulipifera'} />
 </div>
 <div className="w-32">
 <label className="block text-gray-800 mb-2 text-sm font-medium">{'Limit'}</label>
 <select id="idigbioLimitInput" defaultValue="50"
 className="w-full px-4 py-2 bg-white border border-emerald-700/30 rounded-lg text-gray-800 focus:border-emerald-500 focus:outline-none transition-all">
 <option value="20">20</option>
 <option value="50">50</option>
 <option value="100">100</option>
 </select>
 </div>
 <button onClick={() => window.loadiDigBioData()}
 className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-all shadow-lg hover:shadow-emerald-500/50 transform hover:scale-105">
 Search
 </button>
 </div>
 </div>

 <div id="idigbioLoading" className="hidden flex items-center justify-center py-16">
 <div className="text-center">
 <div className="spinner mx-auto mb-4"></div>
 <p className="text-gray-800">{'Loading iDigBio specimen records...'}</p>
 </div>
 </div>

 <div id="idigbioStats" className="hidden grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="idigbioTotalCount">0</div>
 <div className="text-sm text-gray-800/70 mt-1">{'Specimens'}</div>
 </div>
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="idigbioInstitutions">0</div>
 <div className="text-sm text-gray-800/70 mt-1">{'Institutions'}</div>
 </div>
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="idigbioImages">0</div>
 <div className="text-sm text-gray-800/70 mt-1">{'With Images'}</div>
 </div>
 <div className="p-4 bg-white rounded-xl border border-emerald-700/30 text-center">
 <div className="text-3xl font-bold text-gray-800" id="idigbioGeoref">0</div>
 <div className="text-sm text-gray-800/70 mt-1">{'Georeferenced'}</div>
 </div>
 </div>

 <div id="idigbioGrid" className="hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>

 <div id="idigbioError" className="hidden p-6 bg-white border border-red-500/30 rounded-xl">
 <div className="flex items-start gap-3">
 <Icon name="alert-circle" className="text-red-600 flex-shrink-0 mt-0.5" size={24} />
 <div>
 <h4 className="font-bold text-red-600 mb-1">{'Loading Failed'}</h4>
 <p className="text-red-600" id="idigbioErrorMessage"></p><a className="underline" href="https://www.idigbio.org/portal/search" target="_blank" rel="noopener">Open the specimen portal</a>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 )}
 <PortalFooter {...portal}/>
 </div>
 );
 }
 const root = ReactDOM.createRoot(document.getElementById('root'));
 root.render(<LiriodendronDatabase />);

 // Use the complete embedded catalog on static hosts.
 window.ncbiSamplesData = NCBI_SAMPLES_DATA;
 window.ncbiSamplesFiltered = NCBI_SAMPLES_DATA;
 window.renderNCBISamples = renderNCBISamples;
 // NCBI sample filtering
 window.filterNCBISamples = function(searchText) {
 if (!window.ncbiSamplesData) return;

 const search = searchText!== undefined? String(searchText).trim().toLowerCase():
 (document.getElementById('ncbiSampleSearch')?.value?.trim().toLowerCase() || '');
 const speciesFilter = document.getElementById('ncbiSpeciesFilter')?.value || 'all';
 const strategyFilter = document.getElementById('ncbiStrategyFilter')?.value || 'all';

 window.ncbiSamplesFiltered = window.ncbiSamplesData.filter(sample => {
 const matchSearch =!search ||
 sample.Run.toLowerCase().includes(search) ||
 sample.BioProject.toLowerCase().includes(search) ||
 sample.SampleName.toLowerCase().includes(search) ||
 (sample.ScientificName && sample.ScientificName.toLowerCase().includes(search));

 const matchSpecies = speciesFilter === 'all' || sample.ScientificName === speciesFilter;
 const matchStrategy = strategyFilter === 'all' ||
 (strategyFilter === 'TRANSCRIPTOME'? TRANSCRIPTOME_STRATEGIES.has(sample.LibraryStrategy): sample.LibraryStrategy === strategyFilter);

 return matchSearch && matchSpecies && matchStrategy;
 });

 renderNCBISamples(1);
 };

 // render NCBI sample table
 function renderNCBISamples(page = 1) {
 const tbody = document.getElementById('ncbiSamplesTableBody');
 const pagination = document.getElementById('ncbiSamplesPagination');
 if (!tbody ||!window.ncbiSamplesFiltered) return;

 const itemsPerPage = 20;
 const matches = window.ncbiSamplesFiltered.length;
 document.getElementById("runCount").textContent = matches + " of " + NCBI_SAMPLES_DATA.length + " runs match the filters below.";
 const totalPages = Math.ceil(matches / itemsPerPage);
 const startIdx = (page - 1) * itemsPerPage;
 const endIdx = startIdx + itemsPerPage;
 const currentItems = window.ncbiSamplesFiltered.slice(startIdx, endIdx);

 if (currentItems.length === 0) {
 tbody.innerHTML = '<tr><td colSpan="7" class="text-center py-8 text-gray-700">No matching samples found</td></tr>';
 pagination.innerHTML = '';
 return;
 }

 tbody.innerHTML = currentItems.map(sample => {
 const speciesShort = sample.ScientificName.replace('Liriodendron ', 'L. ');
 const description = sample.Column_1 || '-';
 return `
 <tr class="border-b border-emerald-700/10 hover:bg-white transition-colors">
 <td class="py-3 px-3 font-mono text-gray-800 text-xs">
 <a href="https://www.ncbi.nlm.nih.gov/sra/${sample.Run}" target="_blank"
 class="hover:text-gray-800 hover:underline">${sample.Run}</a>
 </td>
 <td class="py-3 px-3 text-emerald-800 italic text-xs">${speciesShort}</td>
 <td class="py-3 px-3 text-gray-800 text-xs">${sample.SampleName}</td>
 <td class="py-3 px-3 text-xs">
 <span class="px-2 py-0.5 rounded text-xs ${
 sample.LibraryStrategy === 'RNA-Seq'? 'bg-purple-500/20 text-gray-800':
 sample.LibraryStrategy === 'WGS'? 'bg-blue-500/20 text-gray-800':
 'bg-emerald-500/20 text-gray-800'
 }">${sample.LibraryStrategy}</span>
 </td>
 <td class="py-3 px-3 font-mono text-gray-700 text-xs">
 <a href="https://www.ncbi.nlm.nih.gov/bioproject/${sample.BioProject}" target="_blank"
 class="hover:text-gray-800 hover:underline">${sample.BioProject}</a>
 </td>
 <td class="py-3 px-3 text-gray-700 text-xs" style="max-width: 200px;">
 <div class="truncate" title="${description}">${description}</div>
 </td>
 <td class="py-3 px-3">
 <a href="https://www.ncbi.nlm.nih.gov/sra/${sample.Run}" target="_blank"
 class="text-xs px-2 py-1 rounded bg-teal-600/40 text-gray-800 hover:bg-teal-600/60 transition-all inline-flex items-center gap-1">
 <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
 </svg>
 Open SRA
 </a>
 </td>
 </tr>
 `;
 }).join('');

 // render pagination
 if (totalPages > 1) {
 const pages = [];
 const maxVisible = 7;
 let startPage = Math.max(1, page - Math.floor(maxVisible / 2));
 let endPage = Math.min(totalPages, startPage + maxVisible - 1);

 if (endPage - startPage < maxVisible - 1) {
 startPage = Math.max(1, endPage - maxVisible + 1);
 }

 if (page > 1) {
 pages.push(`<button onclick="renderNCBISamples(${page - 1})" class="px-3 py-1 rounded bg-white text-gray-800 hover:bg-emerald-700/60 transition-all text-sm">Previous</button>`);
 }

 if (startPage > 1) {
 pages.push(`<button onclick="renderNCBISamples(1)" class="px-3 py-1 rounded bg-white text-gray-800 hover:bg-emerald-700/60 transition-all text-sm">1</button>`);
 if (startPage > 2) pages.push(`<span class="px-2 text-gray-700">...</span>`);
 }

 for (let i = startPage; i <= endPage; i++) {
 pages.push(`<button onclick="renderNCBISamples(${i})" class="px-3 py-1 rounded ${i === page? 'bg-emerald-600 text-white': 'bg-white text-gray-800 hover:bg-emerald-700/60'} transition-all text-sm">${i}</button>`);
 }

 if (endPage < totalPages) {
 if (endPage < totalPages - 1) pages.push(`<span class="px-2 text-gray-700">...</span>`);
 pages.push(`<button onclick="renderNCBISamples(${totalPages})" class="px-3 py-1 rounded bg-white text-gray-800 hover:bg-emerald-700/60 transition-all text-sm">${totalPages}</button>`);
 }

 if (page < totalPages) {
 pages.push(`<button onclick="renderNCBISamples(${page + 1})" class="px-3 py-1 rounded bg-white text-gray-800 hover:bg-emerald-700/60 transition-all text-sm">Next</button>`);
 }

 pagination.innerHTML = pages.join('');
 } else {
 pagination.innerHTML = '';
 }
 }

 // ==================== Literature Hub API functions ====================

 // PubMed search - enhanced version with all-year article queries and year filters
 window.searchLitPubMed = async function(startIndex = 0) {
 const query = document.getElementById('litPubmedInput')?.value?.trim() || 'Liriodendron';
 const yearFrom = document.getElementById('litPubmedYearFrom')?.value?.trim();
 const yearTo = document.getElementById('litPubmedYearTo')?.value?.trim();
 const resultsDiv = document.getElementById('litResultsArea');
 const retmax = 50; // load 50 records each time

 // build search query including year
 let searchQuery = query;
 if (yearFrom || yearTo) {
 const fromYear = yearFrom || '1900';
 const toYear = yearTo || new Date().getFullYear().toString();
 searchQuery += ` AND ${fromYear}:${toYear}[pdat]`;
 }

 if (startIndex === 0) {
 resultsDiv.innerHTML = '<div class="flex items-center justify-center gap-2 py-8"><div class="animate-spin w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full"></div><span class="text-gray-800">Searching PubMed…</span></div>';
 } else {
 // show Load More prompt
 const loadMoreBtn = document.getElementById('pubmedLoadMore');
 if (loadMoreBtn) {
 loadMoreBtn.innerHTML = '<div class="animate-spin w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full"></div><span>Loading...</span>';
 }
 }

 try {
 // step 1: search for total count and ID list
 const searchRes = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(searchQuery)}&retmax=${retmax}&retstart=${startIndex}&sort=relevance&retmode=json`);
 const searchData = await searchRes.json();
 const ids = searchData.esearchresult?.idlist || [];
 const totalCount = parseInt(searchData.esearchresult?.count || 0);

 if (ids.length === 0 && startIndex === 0) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-gray-800">No related literature found</div>';
 return;
 }

 // step 2: fetch literature summary information
 const summaryRes = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`);
 const summaryData = await summaryRes.json();
 const articles = ids.map(id => summaryData.result[id]).filter(a => a);

 // generate literature-list HTML
 const articlesHtml = articles.map(a =>
 '<div class="p-4 rounded-lg bg-white border border-emerald-700/30 hover:border-blue-500/50 cursor-pointer transition-all" onclick="window.showPubMedDetails(' + a.uid + ')">' +
 '<h4 class="text-gray-800 text-sm font-medium mb-2">' + (a.title || '') + '</h4>' +
 '<p class="text-gray-700 text-xs mb-2">' + (a.authors?.slice(0,3).map(x => x.name).join(', ') || '') + (a.authors?.length > 3? ' et al.': '') + '</p>' +
 '<div class="flex gap-2 text-xs flex-wrap">' +
 '<span class="px-2 py-0.5 bg-blue-500/20 text-gray-800 rounded">' + (a.source || '') + '</span>' +
 '<span class="text-gray-700">' + (a.pubdate || '') + '</span>' +
 '<span class="text-gray-700">PMID: ' + a.uid + '</span>' +
 '</div></div>'
 ).join('');

 if (startIndex === 0) {
 // first load: show title and results
 const yearInfo = (yearFrom || yearTo)?
 `<span class="text-gray-700 text-xs ml-2">(${yearFrom || '1900'} - ${yearTo || new Date().getFullYear()})</span>`: '';
 resultsDiv.innerHTML =
 '<div class="mb-4">' +
 '<h3 class="text-gray-800 font-semibold flex items-center gap-2">' +
 '<span class="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-gray-800">📚</span>' +
 'PubMed search results' + yearInfo +
 '</h3>' +
 '<p class="text-gray-700 text-sm mt-1">Found ' + totalCount.toLocaleString() + ' publications, showing 1-' + articles.length + '</p>' +
 '</div>' +
 '<div id="pubmedArticlesList" class="space-y-3">' + articlesHtml + '</div>' +
 (totalCount > retmax?
 '<div class="mt-4 text-center">' +
 '<button id="pubmedLoadMore" onclick="window.loadMorePubMed(' + retmax + ', ' + totalCount + ')" ' +
 'class="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-gray-800 rounded-lg text-sm transition-all flex items-center gap-2 mx-auto">' +
 '<span>Load More Publications</span>' +
 '<span class="text-xs opacity-75">(and ' + (totalCount - retmax) + ' articles)</span>' +
 '</button></div>': '');
 } else {
 // append loaded results to the existing list
 const articlesList = document.getElementById('pubmedArticlesList');
 if (articlesList) {
 articlesList.innerHTML += articlesHtml;
 }

 const loadedCount = startIndex + articles.length;
 const headerText = document.querySelector('#litResultsArea p');
 if (headerText) {
 headerText.textContent = 'Found ' + totalCount.toLocaleString() + ' publications, showing 1-' + loadedCount;
 }

 // Update or Remove"Load More"Button
 const loadMoreBtn = document.getElementById('pubmedLoadMore');
 if (loadMoreBtn) {
 if (loadedCount < totalCount) {
 loadMoreBtn.outerHTML =
 '<button id="pubmedLoadMore" onclick="window.loadMorePubMed(' + loadedCount + ', ' + totalCount + ')" ' +
 'class="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-gray-800 rounded-lg text-sm transition-all flex items-center gap-2 mx-auto">' +
 '<span>Load More Publications</span>' +
 '<span class="text-xs opacity-75">(and ' + (totalCount - loadedCount) + ' articles)</span>' +
 '</button>';
 } else {
 loadMoreBtn.outerHTML = '<p class="text-gray-700 text-sm">All publications loaded</p>';
 }
 }
 }

 } catch(e) {
 if (startIndex === 0) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-red-600">Search failed: ' + e.message + '</div>';
 } else {
 const loadMoreBtn = document.getElementById('pubmedLoadMore');
 if (loadMoreBtn) {
 loadMoreBtn.innerHTML = '<span>Loading Failed, click to retry</span>';
 }
 }
 }
 };

 // helper for loading more PubMed publications
 window.loadMorePubMed = function(currentCount, totalCount) {
 window.searchLitPubMed(currentCount);
 };

 // EOL Encyclopedia of Life search
 window.searchLitEOL = async function() {
 const query = document.getElementById('litEolInput')?.value?.trim() || 'Liriodendron';
 const resultsDiv = document.getElementById('litResultsArea');
 resultsDiv.innerHTML = '<div class="flex items-center justify-center gap-2 py-8"><div class="animate-spin w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full"></div><span class="text-gray-800">SearchEOL...</span></div>';

 try {
 const res = await fetch('https://eol.org/api/search/1.0.json?q=' + encodeURIComponent(query) + '&page=1');
 const data = await res.json();
 const results = data.results || [];

 if (results.length === 0) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-gray-800">No related species found</div>';
 return;
 }

 resultsDiv.innerHTML = '<h3 class="text-gray-800 font-semibold mb-4 flex items-center gap-2"><span class="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center text-gray-800">🌿</span>EOL Encyclopedia of Life (' + data.totalResults + ')</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
 results.slice(0, 8).map(item => '<div class="p-4 rounded-lg bg-white border border-emerald-700/30 hover:border-teal-500/50 cursor-pointer transition-all" onclick="window.showEOLDetails(' + item.id + ')"><h4 class="text-gray-800 font-medium">' + item.title + '</h4><p class="text-gray-700 text-xs mt-1">EOL ID: ' + item.id + '</p><button type="button" onclick="window.showEOLDetails(' + item.id + ')" class="inline-block mt-2 px-3 py-1.5 text-xs bg-teal-700/40 text-gray-800 rounded hover:bg-teal-700/60">ViewDetails →</button></div>').join('') + '</div>';
 } catch(e) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-red-600">Search failed: ' + e.message + '</div>';
 }
 };

 // iNaturalist search - enhanced version supporting all observation records
 window.searchLitINat = async function(page = 1) {
 const query = document.getElementById('litInatInput')?.value?.trim() || 'Liriodendron';
 const resultsDiv = document.getElementById('litResultsArea');
 const perPage = 30; // 30 records per page

 if (page === 1) {
 resultsDiv.innerHTML = '<div class="flex items-center justify-center gap-2 py-8"><div class="animate-spin w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full"></div><span class="text-gray-800">SearchiNaturalist...</span></div>';
 } else {
 const loadMoreBtn = document.getElementById('inatLoadMore');
 if (loadMoreBtn) {
 loadMoreBtn.innerHTML = '<div class="animate-spin w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full"></div><span>Loading...</span>';
 }
 }

 try {
 const res = await fetch('https://api.inaturalist.org/v1/observations?taxon_name=' + encodeURIComponent(query) + '&per_page=' + perPage + '&page=' + page + '&photos=true&quality_grade=research,needs_id,casual&order_by=created_at&order=desc');
 const data = await res.json();
 const results = data.results || [];
 const totalResults = data.total_results || 0;

 if (results.length === 0 && page === 1) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-gray-800">No observations found</div>';
 return;
 }

 // generate observation-record HTML
 const observationsHtml = results.map(r => {
 const photoUrl = r.photos?.[0]? r.photos[0].url.replace('square', 'medium'): '';
 const photoCount = r.photos?.length || 0;
 return '<div class="rounded-lg overflow-hidden bg-white border border-emerald-700/30 hover:border-yellow-500/50 cursor-pointer transition-all" onclick="window.showINatDetails(' + r.id + ')">' +
 (photoUrl?
 '<div class="relative">' +
 '<img src="' + photoUrl + '" class="w-full h-32 object-cover">' +
 (photoCount > 1? '<div class="absolute top-2 right-2 px-2 py-1 bg-black/70 text-gray-800 text-xs rounded-full">📷 ' + photoCount + '</div>': '') +
 '</div>': '<div class="w-full h-32 bg-white flex items-center justify-center text-gray-800/50">No image</div>') +
 '<div class="p-2">' +
 '<p class="text-gray-800 text-xs font-medium truncate">' + (r.taxon?.name || 'Unknown species') + '</p>' +
 '<p class="text-gray-700 text-xs truncate">📍' + (r.place_guess || 'Unknown location') + '</p>' +
 '<p class="text-gray-800/50 text-xs">🕐 ' + (r.observed_on_string || r.created_at_details?.date || 'Unknown time') + '</p>' +
 '</div></div>';
 }).join('');

 const currentCount = (page - 1) * perPage + results.length;

 if (page === 1) {
 // load
 resultsDiv.innerHTML =
 '<div class="mb-4">' +
 '<h3 class="text-gray-800 font-semibold flex items-center gap-2">' +
 '<span class="w-8 h-8 rounded-lg bg-yellow-500/20 flex items-center justify-center text-gray-800">📷</span>' +
 'iNaturalist Observations' +
 '</h3>' +
 '<p class="text-gray-700 text-sm mt-1">Found ' + totalResults.toLocaleString() + ' observation records, showing 1-' + results.length + '</p>' +
 '</div>' +
 '<div id="inatObservationsList" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">' + observationsHtml + '</div>' +
 (totalResults > perPage?
 '<div class="text-center">' +
 '<button id="inatLoadMore" onclick="window.loadMoreINat(2, ' + totalResults + ', ' + perPage + ')" ' +
 'class="px-6 py-3 bg-yellow-600 hover:bg-yellow-500 text-gray-800 rounded-lg text-sm transition-all flex items-center gap-2 mx-auto">' +
 '<span>Load More Observations</span>' +
 '<span class="text-xs opacity-75">(and ' + (totalResults - perPage) + ' )</span>' +
 '</button></div>': '');
 } else {
 // load
 const observationsList = document.getElementById('inatObservationsList');
 if (observationsList) {
 observationsList.innerHTML += observationsHtml;
 }

 const headerText = document.querySelector('#litResultsArea p');
 if (headerText) {
 headerText.textContent = 'Found ' + totalResults.toLocaleString() + ' observation records, showing 1-' + currentCount;
 }

 // Update or Remove"Load More"Button
 const loadMoreBtn = document.getElementById('inatLoadMore');
 if (loadMoreBtn) {
 if (currentCount < totalResults) {
 loadMoreBtn.outerHTML =
 '<button id="inatLoadMore" onclick="window.loadMoreINat(' + (page + 1) + ', ' + totalResults + ', ' + perPage + ')" ' +
 'class="px-6 py-3 bg-yellow-600 hover:bg-yellow-500 text-gray-800 rounded-lg text-sm transition-all flex items-center gap-2 mx-auto">' +
 '<span>Load More Observations</span>' +
 '<span class="text-xs opacity-75">(and ' + (totalResults - currentCount) + ' )</span>' +
 '</button>';
 } else {
 loadMoreBtn.outerHTML = '<p class="text-gray-700 text-sm">All observations loaded</p>';
 }
 }
 }

 } catch(e) {
 if (page === 1) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-red-600">Search failed: ' + e.message + '</div>';
 } else {
 const loadMoreBtn = document.getElementById('inatLoadMore');
 if (loadMoreBtn) {
 loadMoreBtn.innerHTML = '<span>Loading Failed, click to retry</span>';
 }
 }
 }
 };

 // helper for loading more iNaturalist observations
 window.loadMoreINat = function(nextPage, totalCount, perPage) {
 window.searchLitINat(nextPage);
 };

 // NCBI taxonomy search
 window.searchLitNCBI = async function() {
 const query = document.getElementById('litNcbiInput')?.value?.trim() || 'Liriodendron';
 const resultsDiv = document.getElementById('litResultsArea');
 resultsDiv.innerHTML = '<div class="flex items-center justify-center gap-2 py-8"><div class="animate-spin w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full"></div><span class="text-gray-800">Searching NCBI...</span></div>';

 try {
 const searchRes = await fetch('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=taxonomy&term=' + encodeURIComponent(query) + '&retmode=json');
 const searchData = await searchRes.json();
 const ids = searchData.esearchresult?.idlist || [];

 if (ids.length === 0) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-gray-800">No taxonomy records found</div>';
 return;
 }

 const summaryRes = await fetch('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=taxonomy&id=' + ids.join(',') + '&retmode=json');
 const summaryData = await summaryRes.json();
 const taxa = ids.map(id => summaryData.result[id]).filter(t => t);

 resultsDiv.innerHTML = '<h3 class="text-gray-800 font-semibold mb-4 flex items-center gap-2"><span class="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center text-red-600">🧬</span>NCBI Taxonomy Data</h3><div class="space-y-4">' +
 taxa.map(t => '<div class="p-4 rounded-lg bg-white border border-emerald-700/30"><div class="flex justify-between items-start mb-2"><h4 class="text-gray-800 font-medium italic">' + t.scientificname + '</h4><span class="px-2 py-0.5 bg-red-500/20 text-red-600 rounded text-xs">' + t.rank + '</span></div><p class="text-gray-700 text-sm mb-3">TaxID: ' + t.uid + ' | Division: ' + t.division + '</p><div class="flex flex-wrap gap-2"><a href="https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=' + t.uid + '" target="_blank" class="px-3 py-1.5 text-xs bg-white text-gray-800 rounded hover:bg-emerald-700/60">Taxonomy Details</a><a href="https://www.ncbi.nlm.nih.gov/genome/?term=' + encodeURIComponent(t.scientificname) + '[Organism]" target="_blank" class="px-3 py-1.5 text-xs bg-white text-gray-800 rounded hover:bg-emerald-700/60">genome</a><a href="https://www.ncbi.nlm.nih.gov/nuccore/?term=' + encodeURIComponent(t.scientificname) + '[Organism]" target="_blank" class="px-3 py-1.5 text-xs bg-white text-gray-800 rounded hover:bg-emerald-700/60">Nucleotide</a><a href="https://www.ncbi.nlm.nih.gov/sra/?term=' + encodeURIComponent(t.scientificname) + '[Organism]" target="_blank" class="px-3 py-1.5 text-xs bg-white text-gray-800 rounded hover:bg-emerald-700/60">SRA</a></div></div>').join('') + '</div>';
 } catch(e) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-red-600">Search failed: ' + e.message + '</div>';
 }
 };

 // CrossRef search
 window.searchLitCrossRef = async function() {
 const query = document.getElementById('litCrossrefInput')?.value?.trim() || 'Liriodendron';
 const resultsDiv = document.getElementById('litResultsArea');
 resultsDiv.innerHTML = '<div class="flex items-center justify-center gap-2 py-8"><div class="animate-spin w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full"></div><span class="text-gray-800">Searching CrossRef...</span></div>';

 try {
 const res = await fetch('https://api.crossref.org/works?query=' + encodeURIComponent(query) + '&rows=10&sort=relevance');
 const data = await res.json();
 const items = data.message?.items || [];

 if (items.length === 0) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-gray-800">No related literature found</div>';
 return;
 }

 resultsDiv.innerHTML = '<h3 class="text-gray-800 font-semibold mb-4 flex items-center gap-2"><span class="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center text-gray-800">📄</span>CrossRef citation data (' + data.message['total-results'] + ')</h3><div class="space-y-3">' +
 items.map(item => '<div class="p-4 rounded-lg bg-white border border-emerald-700/30"><h4 class="text-gray-800 text-sm font-medium mb-2">' + (item.title?.[0] || 'Untitled') + '</h4><p class="text-gray-700 text-xs mb-2">' + (item.author?.slice(0,3).map(a => a.family).join(', ') || '') + '</p><div class="flex gap-2 text-xs flex-wrap"><span class="px-2 py-0.5 bg-orange-500/20 text-gray-800 rounded">' + (item['container-title']?.[0] || '') + '</span><span class="text-gray-700">' + (item.published?.['date-parts']?.[0]?.[0] || '') + '</span>' + (item['is-referenced-by-count']? '<span class="text-gray-800">Cited by: ' + item['is-referenced-by-count'] + '</span>': '') + '</div>' + (item.DOI? '<a href="https://doi.org/' + item.DOI + '" target="_blank" class="inline-block mt-2 text-xs text-gray-800 hover:underline">DOI: ' + item.DOI + '</a>': '') + '</div>').join('') + '</div>';
 } catch(e) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-red-600">Search failed: ' + e.message + '</div>';
 }
 };

 // Wikipedia search
 window.searchLitWiki = async function() {
 const query = document.getElementById('litWikiInput')?.value?.trim() || 'Liriodendron';
 const resultsDiv = document.getElementById('litResultsArea');
 resultsDiv.innerHTML = '<div class="flex items-center justify-center gap-2 py-8"><div class="animate-spin w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full"></div><span class="text-gray-800">Searching Wikipedia...</span></div>';

 try {
 const enRes = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(query));
 let content = '';

 if (enRes.ok) {
 const enData = await enRes.json();
 content += '<div class="p-4 rounded-lg bg-white border border-emerald-700/30 mb-4"><span class="px-2 py-0.5 bg-blue-500/20 text-gray-800 rounded text-xs mb-3 inline-block">English Wikipedia</span>' + (enData.thumbnail? '<img src="' + enData.thumbnail.source + '" class="w-full max-w-md h-48 object-cover rounded-lg mb-3">': '') + '<h4 class="text-gray-800 font-medium mb-2">' + enData.title + '</h4><p class="text-gray-700 text-sm leading-relaxed">' + enData.extract + '</p><a href="' + enData.content_urls?.desktop?.page + '" target="_blank" class="inline-block mt-3 px-3 py-1.5 text-xs bg-white text-gray-800 rounded hover:bg-emerald-700/60">Read full article →</a></div>';
 }

 try {
 const zhRes = await fetch('https://zh.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(query));
 if (zhRes.ok) {
 const zhData = await zhRes.json();
 content += '<div class="p-4 rounded-lg bg-white border border-emerald-700/30"><span class="px-2 py-0.5 bg-red-500/20 text-red-600 rounded text-xs mb-3 inline-block">Chinese Wikipedia</span><h4 class="text-gray-800 font-medium mb-2">' + zhData.title + '</h4><p class="text-gray-700 text-sm leading-relaxed">' + zhData.extract + '</p><a href="' + zhData.content_urls?.desktop?.page + '" target="_blank" class="inline-block mt-3 px-3 py-1.5 text-xs bg-white text-gray-800 rounded hover:bg-emerald-700/60">Read full article →</a></div>';
 }
 } catch(e) {}

 resultsDiv.innerHTML = content? '<h3 class="text-gray-800 font-semibold mb-4 flex items-center gap-2"><span class="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-gray-800">🌐</span>Wikipedia Encyclopedia</h3>' + content: '<div class="text-center py-8 text-gray-800">No encyclopedia content found</div>';
 } catch(e) {
 resultsDiv.innerHTML = '<div class="text-center py-8 text-red-600">Search failed: ' + e.message + '</div>';
 }
 };
