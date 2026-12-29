const { useState, useRef, useEffect } = React;
const manual = "docs/Liriodendron_Multiomics_Database_Complete_User_Manual_EN.pdf";

export function usePortalNav(ctx) {
  function apply(params) {
    const {tabs, toolsList, suspended, toolCategories, primaryOmicsGroups, genomicsSubmodules, speciesData,
      setActiveTab, setSelectedOmics, setSelectedSpecies, setGenomicsView, setActiveTool, setActiveToolCategory,
      setSearchQuery, setExpandedDataset} = ctx;
    const valid = (list, key, fallback) => list.find(x => x.id === params.get(key))?.id || fallback;
    const tab = valid(tabs, "tab", "overview");
    const layer = valid(primaryOmicsGroups, "layer", "genomics");
    const view = layer === "genomics" ? valid(genomicsSubmodules, "view", "resources") : "resources";
    const tool = toolsList.find(t => t.id === params.get("tool") && !suspended[t.id]);
    setActiveTab(tab === "datasets" && view === "comparative" ? "comparative" : tab);
    setSelectedSpecies(valid(speciesData, "species", "all"));
    setSelectedOmics(layer);
    setGenomicsView(view);
    setActiveTool(tool?.id || "hub");
    setActiveToolCategory(tool?.category || valid(toolCategories, "group", "all"));
    setSearchQuery("");
    setExpandedDataset(params.get("entry") || null);
    document.title = (tab === "overview" ? "" : (tool?.name || tabs.find(x => x.id === tab).name) + " · ") + "Liriodendron Multi-omics Database";
    window.scrollTo(0,0);
    requestAnimationFrame(() => {
      const anchor = params.get("section");
      if (anchor === "downloads") document.getElementById("downloads")?.scrollIntoView();
      if (params.has("entry")) document.querySelector("[data-expanded=true]")?.scrollIntoView({block:"center"});
      const field = document.getElementById("ncbiSampleSearch");
      if (field) {
        field.value = params.get("run") || "";
        const species = document.getElementById("ncbiSpeciesFilter");
        if (species) species.value = "all";
        const strategy = document.getElementById("ncbiStrategyFilter");
        if (strategy) strategy.value = params.get("scope")==="all" ? "all" : layer === "transcriptomics" ? "TRANSCRIPTOME" : "WGS";
        window.filterNCBISamples?.();
        if (params.has("run")) field.closest("section")?.scrollIntoView();
      }
    });
  }
  function go(target) {
    const params = new URLSearchParams(target);
    if (target.tab === "overview") params.delete("tab");
    const url = location.pathname + (params.size ? "?" + params : "");
    if (url !== location.pathname + location.search) history.pushState(null, "", url);
    apply(params);
  }
  React.useLayoutEffect(() => {
    const sync = () => apply(new URLSearchParams(location.search));
    sync();
    window.addEventListener("popstate",sync);
    return () => window.removeEventListener("popstate",sync);
  },[]);
  return {
    showTab:tab => go({tab}),
    showLayer:layer => go({tab:"datasets", layer}),
    showSpecies:species => go({tab:"species", species}),
    handleGenomicsModule:view => go({tab:"datasets", view}),
    openTool:tool => go({tab:"tools", tool}),
    selectToolCategory:group => go({tab:"tools", group}),
    selectDataset:(layer,view,entry) => go({tab:"datasets",layer,view,entry}),
    showRuns:(isRNA,run) => go({tab:"datasets",layer:isRNA?"transcriptomics":"genomics",view:isRNA?"resources":"resequencing",run,...(isRNA===null?{scope:"all"}:{})}),
    showDownloads:() => go({tab:"publications",section:"downloads"})
  };
}

function lookup(text,p) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const results = [];
  const add = (label, detail, icon, action, values=[]) => {
    const fields = [label,...values].filter(Boolean).map(x=>String(x).toLowerCase());
    const score = fields.includes(q) ? 0 : fields.some(x=>x.startsWith(q)) ? 1 :
      q.split(/\s+/).every(word=>fields.join(" ").includes(word)) ? 2 : 3;
    if (score < 3) results.push({label,detail,icon,action,score});
  };
  if (/^lchi\d{1,5}$/.test(q)) {
    const id = "Lchi" + q.slice(4).padStart(5,"0");
    add(id, "Look up in Expression Atlas", "activity", () => location.assign("gene_expression_explorer.html?gene=" + id),[q]);
  }
  for (const g of p.primaryOmicsGroups) add(g.name, "Omics Data",g.icon,()=>p.showLayer(g.id));
  for (const s of p.speciesData) add(s.englishName,s.name,"leaf",()=>p.showSpecies(s.id),[s.name,s.commonName,s.ploidy,s.name.replace("Liriodendron","L.")]);
  for (const t of p.toolsList) if (!p.suspended[t.id]) add(t.name, p.examples.has(t.id)?"Example only":"Analysis Tools",t.icon,()=>p.openTool(t.id),[t.description]);
  add("Comparative Genomics","Genome alignment","git-compare",()=>p.handleGenomicsModule("comparative"),["dot plot","synteny"]);
  add("Download Center","Resources","download",p.showDownloads,["files","catalogs"]);
  const seen = new Set();
  for (const [species,types] of Object.entries(p.datasetsInfo)) for (const [type,items] of Object.entries(types)) {
    const group = p.primaryOmicsGroups.find(g=>g.types.includes(type));
    if (!group) continue;
    for (const d of items) {
      const id = d.id || species+":"+type+":"+d.title;
      if (seen.has(id)) continue;
      seen.add(id);
      const detail = [group.name, d.accession === "-" ? "" : d.accession].filter(Boolean).join(" · ");
      add(d.title,detail,group.icon,()=>p.selectDataset(group.id,type==="resequencing"?"resequencing":"resources",id),
        [d.accession,d.titleZh,d.type,d.technique,d.sampleType,d.description,d.doi,group.name,...(d.speciesIds || [species]).map(key=>p.speciesData.find(s=>s.id===key)?.name)]);
    }
  }
  const projects = new Map();
  for (const row of NCBI_SAMPLES_DATA) {
    const rna = ["RNA-Seq","miRNA-Seq","EST"].includes(row.LibraryStrategy);
    const browse = term => p.showRuns(rna ? true : row.LibraryStrategy === "WGS" ? false : null,term);
    if (row.BioProject && row.BioProject.toLowerCase().includes(q) && !projects.has(row.BioProject)) {
      projects.set(row.BioProject,true);
      add(row.BioProject,"Sequencing runs · "+row.LibraryStrategy,"list",()=>browse(row.BioProject));
    }
    if (q.length >= 3 && (row.Run.toLowerCase().includes(q) || row.SampleName.toLowerCase().includes(q)))
      add(row.Run,row.BioProject+" · "+row.SampleName,"database",()=>browse(row.Run),[row.SampleName]);
  }
  return results.sort((a,b)=>a.score-b.score);
}

function Finder({portal:p, close, compact=false}) {
  const {Icon} = p;
  const [query,setQuery] = useState("");
  const [active,setActive] = useState(0);
  const [focus,setFocus] = useState(false);
  const input = useRef();
  const results = lookup(query,p);
  const visible = focus && !!query.trim();
  const change = text => { setQuery(text); setActive(0); setFocus(true); };
  function pick(result) {
    if(!result) {input.current.focus(); if(!query.trim())input.current.reportValidity(); return;}
    setQuery(""); setFocus(false); input.current.blur(); close?.(); result.action();
  }
  function key(e) {
    if(e.key === "Escape") {setFocus(false); input.current.blur(); close?.(); return;}
    if (!["ArrowUp","ArrowDown"].includes(e.key) || !results.length) return;
    e.preventDefault();
    const next = (active + (e.key === "ArrowDown"?1:-1) + results.length) % results.length;
    setActive(next);
    document.getElementById("result-"+next)?.scrollIntoView({block:"nearest"});
  }
  return <div className="finder" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}}>
    <form role="search" onSubmit={e=>{e.preventDefault();pick(results[active])}}>
      <Icon name="search" size={22}/>
      <input ref={input} required autoFocus={compact} type="search" aria-label="Search the database" role="combobox" autoComplete="off"
        aria-autocomplete="list" aria-expanded={visible} aria-controls={visible?"matches":undefined} aria-activedescendant={visible && results.length ? "result-"+active : undefined}
        placeholder="Gene ID, accession, dataset or tool" value={query} onChange={e=>change(e.target.value)} onFocus={()=>setFocus(true)} onKeyDown={key}/>
      <button aria-label="Search" type="submit"><span>Search</span><Icon name="arrow-right" size={18}/></button>
    </form>
    {visible && <div className="matches" id="matches" role="listbox" aria-label="Search results">
      {!results.length && <p>No matches. Try a gene ID such as Lchi00001 or a project accession.</p>}
      {results.map((r,i)=><button id={"result-"+i} type="button" key={i} tabIndex={-1} role="option" aria-selected={i===active}
        onMouseDown={e=>e.preventDefault()} onClick={()=>pick(r)}>
        <Icon name={r.icon} size={18}/><span>{r.label}<small>{r.detail}</small></span><Icon name="arrow-up-right" size={16}/>
      </button>)}
    </div>}
    <div className="examples"><span>Try</span>{["Lchi00001","PRJNA893441","Expression Atlas"].map(q=>
      <button key={q} onClick={()=>pick(lookup(q,p)[0])}>{q}</button>)}</div>
  </div>
}

export function PortalHeader(p) {
  const {tabs,showTab,activeTab,Icon} = p;
  const [menu,setMenu] = useState(false);
  const [search,setSearch] = useState(false);
  useEffect(()=>{
    const keys = e=>{
      if(e.key==="Escape") {setMenu(false);setSearch(false);}
      if(e.key==="/" && !e.target.closest("input,textarea,select,[contenteditable]")){
        e.preventDefault(); activeTab==="overview"?document.querySelector(".finder input")?.focus():setSearch(true);
      }
    };
    document.addEventListener("keydown",keys);return ()=>document.removeEventListener("keydown",keys);
  },[activeTab]);
  useEffect(()=>{setSearch(false);setMenu(false)},[activeTab]);
  return <header className="mast">
    <a className="skip" href="#content">Skip to content</a>
    <div className="lm-wrap mast-row">
      <button className="brand" onClick={()=>showTab("overview")} aria-label="LMDB home"><img src="portal/leaf.svg" alt=""/>LMDB</button>
      <nav aria-label="Primary navigation" id="nav" className={menu?"expanded":""}>{tabs.map(t=>
        <button key={t.id} aria-current={(activeTab==="comparative"?"datasets":activeTab)===t.id?"page":undefined}
          onClick={()=>{showTab(t.id);setMenu(false);setSearch(false)}}>{t.name}</button>)}</nav>
      <div className="utilities">
        {activeTab!=="overview" && <button aria-label="Open search" onClick={()=>{setSearch(!search);setMenu(false)}}><Icon name={search?"x":"search"} size={19}/></button>}
        <a href={manual} target="_blank" rel="noopener" aria-label="User manual (PDF)"><Icon name="book-open" size={18}/><span>User manual</span></a>
        <button className="downloads" onClick={()=>{p.showDownloads();setMenu(false);setSearch(false)}}><Icon name="download" size={17}/>Downloads</button>
        <button className="menu" aria-expanded={menu} aria-controls="nav" aria-label="Toggle menu" onClick={()=>{setMenu(!menu);setSearch(false)}}><Icon name={menu?"x":"menu"} size={23}/></button>
      </div>
    </div>
    {search && activeTab!=="overview" && <div className="search-drawer"><Finder portal={p} compact close={()=>setSearch(false)}/></div>}
  </header>
}

const plates = [
  ["chinese-tulip-tree-flower-profile.jpg","Liriodendron chinense","Flower in profile"],
  ["hybrid-tulip-tree-flower-front.jpg","Hybrid Liriodendron","Flower and foliage"],
  ["chinese-tulip-tree-flower-close.jpg","Liriodendron chinense","Flower detail"],
  ["hybrid-tulip-tree-fruit.jpg","Hybrid Liriodendron","Fruiting structure"]
];
function Hero({portal:p}){
  const [photo,setPhoto]=useState(0);
  const {Icon}=p;
  const [src,label,caption]=plates[photo];
  return <section className="cover" aria-label="Database overview">
    <div className={"photo plate-"+photo}><img key={src} fetchpriority="high" src={"assets/"+src} alt={caption+" · "+label}/></div>
    <div className="lm-wrap cover-layout">
      <div className="intro">
        <div className="kicker">Nanjing Forestry University</div>
        <h1><em>Liriodendron</em><br/>Multi-omics Database</h1>
        <p>Explore the genomes, expression profiles, proteins and metabolites of Chinese, American and hybrid tulip trees.</p>
        <Finder portal={p}/>
      </div>
      <div className="plate">
        <div aria-live="polite"><i>{label}</i><small>{caption}</small></div>
        <button aria-label="Previous photograph" onClick={()=>setPhoto((photo+plates.length-1)%plates.length)}><Icon name="chevron-left" size={18}/></button>
        <button aria-label="Next photograph" onClick={()=>setPhoto((photo+1)%plates.length)}><Icon name="chevron-right" size={18}/></button>
      </div>
    </div>
  </section>
}

function LayerArt({index}) {
  const pts = Array.from({length:27},(_,i)=>i);
  const wave = (i,phase) => [4+i*3.3,36+Math.sin(i*0.275+phase)*18];
  const strand = phase => pts.map(i=>wave(i,phase).join(",")).join(" ");
  const nodes = [[22,37],[36,14],[62,14],[76,37],[62,59],[36,59],[8,18],[86,17],[84,57]];
  return <svg aria-hidden="true" width="98" height="76" viewBox="0 0 98 76" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    {index===0 && <g transform="rotate(-30 49 36)">
      {pts.map(i=><line key={i} x1={wave(i,0)[0]} y1={wave(i,0)[1]} x2={wave(i,0)[0]} y2={wave(i,Math.PI)[1]} strokeWidth="1.5" opacity=".6"/>)}
      <polyline points={strand(0)} /><polyline points={strand(Math.PI)} />
    </g>}
    {index===1 && <g>{[12,34,23,43,26,54,37,30,46,19,22,11].map((n,i)=><path key={i} strokeWidth="3.6" opacity={0.46+i%4*0.17} d={"M"+(10+i*7)+" "+(37+n/2)+"v-"+n}/>)}
      <path d="M9 32 24 21 38 33 51 11 66 30 80 39 88 32" strokeWidth="1.7"/>{[[9,32],[24,21],[38,33],[51,11],[66,30],[80,39],[88,32]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2.5" fill="white"/>)}</g>}
    {index===2 && <g transform="rotate(-15 49 36)">
      <path d="M10 55C26 49 58 28 41 13S4 26 19 43 41 70 54 55 36 11 68 15 88 57 63 57 63 15 87 30" strokeWidth="6" opacity=".28"/>
      <path d="M9 57C25 51 57 30 40 15S3 28 18 45 40 72 53 57 35 13 67 17 87 59 62 59 62 17 86 32" strokeWidth="3.5"/>
      <path d="M9 37Q20 5 47 39T87 23" strokeWidth="2.4" strokeDasharray="1 4"/></g>}
    {index===3 && <g><path d="M22 37 36 14H62L76 37 62 59H36ZM8 18 22 37M86 17 76 37 84 57M34 21H57M33 45 40 54M66 44 60 53"/>
      {nodes.map(([x,y],i)=><circle cx={x} cy={y} r={i%3===0?5.2:3.6} key={i} fill={i%2?"currentColor":"white"}/>)}</g>}
  </svg>
}

export function Overview(p){
  const {Icon,datasetStats,primaryOmicsGroups,speciesData,externalResources,transcriptomeSummary} = p;
  return <>
    <Hero portal={p}/>
    <div className="metrics"><div className="lm-wrap">
      {[
       ["dna","2","Reference genomes",()=>p.showLayer("genomics")],
       ["database",datasetStats.total,"Curated datasets",()=>p.showTab("datasets")],
       ["activity",transcriptomeSummary.genes.toLocaleString("en-US"),"Genes in expression atlas",()=>p.openTool("expression")],
       ["layers",NCBI_SAMPLES_DATA.length,"Sequencing runs",()=>p.showRuns(null,"")],
       ["git-branch",NCBI_SAMPLES_DATA.filter(s=>s.BioProject==="PRJNA893441").length,"Resequenced samples",()=>p.openTool("snp")]
      ].map(([icon,n,label,action])=><button key={label} onClick={action}><Icon name={icon} size={28}/><span><b>{n}</b>{label}</span></button>)}
    </div></div>
    <div className="lm-wrap">
      <section className="block-area">
        <div className="rowhead"><h2>Explore omics data</h2><button onClick={()=>p.showTab("tools")}>Analysis tools <Icon name="arrow-right" size={17}/></button></div>
        <div className="tile-grid">
          {primaryOmicsGroups.map((g,i)=><button key={g.id} className={"layer c"+i} onClick={()=>p.showLayer(g.id)}>
            <div><LayerArt index={i}/><span>{g.types.reduce((n,type)=>n+datasetStats.byOmics[type],0)} datasets</span></div>
            <h3>{g.name}<Icon name="arrow-up-right" size={19}/></h3>
            <p>{["Reference assemblies, annotations and population variation.","RNA sequencing projects and gene expression matrices.","Protein identification, abundance and phosphorylation.","Metabolite profiles, raw spectra and pathway resources."][i]}</p>
          </button>)}
        </div>
      </section>
      <section className="tool-band">
        <div className="rowhead"><h2>Research tools</h2><button onClick={()=>p.showTab("tools")}>All tools <Icon name="arrow-right" size={17}/></button></div>
        <div className="tile-grid">{["expression","snp","geneage","gokegg"].map(id=>{
          const t=p.toolsList.find(t=>t.id===id);
          return <button key={id} onClick={()=>p.openTool(id)}><Icon name={t.icon} size={22}/>{t.name}<Icon name="chevron-right" size={16}/></button>
        })}</div>
      </section>
      <section className="block-area">
        <div className="rowhead"><h2>Species and ploidy</h2><button onClick={()=>p.showTab("species")}>View profiles <Icon name="arrow-right" size={17}/></button></div>
        <div className="tile-grid">{speciesData.map(s=><button className="taxon" key={s.id} data-species={s.id} onClick={()=>p.showSpecies(s.id)}>
          {s.imageUrl
            ? <img loading="lazy" src={s.id==="chinense"?s.iconUrl:s.imageUrl} alt={s.id==="hybrid_2x"?"Hybrid tulip tree":s.name}/>
            : s.id==="hybrid_4x" && <strong className="ploidy-type" aria-hidden="true">4×</strong>}
          <div><i>{s.name}</i><span>{s.ploidy} · {s.chromosomeNumber}</span></div></button>)}</div>
        <p className="credit">The hybrid photograph illustrates the cross without confirming ploidy. <a href="https://github.com/awzh15252056628/liriodendron-multiomics-database/blob/main/IMAGE_CREDITS.md" target="_blank" rel="noopener">Photo credits</a></p>
      </section>
      <div className="outside">{externalResources.map(r=><a key={r.name} href={r.url} target="_blank" rel="noopener">{r.name}<Icon name="arrow-up-right" size={14}/></a>)}</div>
    </div>
  </>
}

export function PortalFooter({showDownloads,openTool}){
  return <footer className="foot"><div className="lm-wrap">
    <div><b>Liriodendron Multi-omics Database</b><p>LMDB v3.1 · Yang Lab, College of Life Sciences<br/>Nanjing Forestry University</p></div>
    <div><a href="https://life.njfu.edu.cn/shwyhfzswxx/list.htm" target="_blank" rel="noopener">Prof. Yang Liming</a><a href="mailto:ylming@njfu.edu.cn">ylming@njfu.edu.cn</a><a href="mailto:ylming@njfu.edu.cn?subject=LMDB%20data%20submission">Submit data</a></div>
    <div><a href={manual}>User manual</a><button onClick={showDownloads}>Download Center</button><button onClick={()=>openTool("ai")}>AI Assistant</button></div>
  </div></footer>
}
