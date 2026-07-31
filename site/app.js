const participants = [
  { id:'SX-1042', site:'Toronto', sessions:14, target:20, adherence:93, status:'On track', lastSession:'Today, 09:10', sleepDelta:1.2, symptomDelta:-18, maskId:'MASK-1042-C' },
  { id:'SX-1088', site:'Toronto', sessions:9, target:20, adherence:82, status:'Review', lastSession:'Yesterday, 16:30', sleepDelta:0.4, symptomDelta:-7, maskId:'MASK-1088-B' },
  { id:'SX-1103', site:'Singapore', sessions:17, target:20, adherence:96, status:'On track', lastSession:'Today, 11:45', sleepDelta:1.6, symptomDelta:-22, maskId:'MASK-1103-A' },
  { id:'SX-1127', site:'Singapore', sessions:6, target:20, adherence:74, status:'Paused', lastSession:'3 days ago', sleepDelta:-0.2, symptomDelta:2, maskId:'MASK-1127-A' },
  { id:'SX-1151', site:'Melbourne', sessions:11, target:20, adherence:88, status:'On track', lastSession:'Yesterday, 10:20', sleepDelta:0.9, symptomDelta:-11, maskId:'MASK-1151-D' }
]

const doseEntries = [
  { id:'DL-8814', participantId:'SX-1042', protocol:'SX-P01 v1.3', date:'2026-07-31 09:10', scheduledMinutes:20, deliveredMinutes:19.7, interruptions:1, responseQuality:91, comfort:4, verification:'Verified', signedBy:'Dr A. Chen' },
  { id:'DL-8813', participantId:'SX-1103', protocol:'SX-P01 v1.3', date:'2026-07-31 08:45', scheduledMinutes:20, deliveredMinutes:20, interruptions:0, responseQuality:94, comfort:4, verification:'Verified', signedBy:'J. Lim, PT' },
  { id:'DL-8812', participantId:'SX-1088', protocol:'SX-P01 v1.3', date:'2026-07-30 16:30', scheduledMinutes:20, deliveredMinutes:16.4, interruptions:3, responseQuality:68, comfort:3, verification:'Review', signedBy:'Pending review' },
  { id:'DL-8811', participantId:'SX-1151', protocol:'SX-P01 v1.3', date:'2026-07-30 10:20', scheduledMinutes:20, deliveredMinutes:20, interruptions:0, responseQuality:89, comfort:5, verification:'Verified', signedBy:'M. Patel, RN' },
  { id:'DL-8810', participantId:'SX-1127', protocol:'SX-P01 v1.3', date:'2026-07-28 14:00', scheduledMinutes:20, deliveredMinutes:8.2, interruptions:4, responseQuality:51, comfort:2, verification:'Incomplete', signedBy:'Safety hold' }
]

const auditEntries = [
  { timestamp:'09:31:22', actor:'system', action:'Dose record sealed', object:'DL-8814', result:'Success' },
  { timestamp:'09:30:07', actor:'Dr A. Chen', action:'Clinical verification', object:'SX-1042', result:'Success' },
  { timestamp:'09:28:45', actor:'device-sim-04', action:'Telemetry upload', object:'DL-8814', result:'Success' },
  { timestamp:'08:58:12', actor:'monitoring-engine', action:'Protocol deviation detected', object:'SX-1088', result:'Flagged' },
  { timestamp:'08:55:03', actor:'research-admin', action:'Export generated', object:'Study SX-P01', result:'Success' }
]

const navItems = [
  ['Overview','▦'],['Participant','♡'],['Clinician','✚'],['Research','⚗'],['Dose ledger','◫'],['Evidence','◉']
]

let activePage = 'Overview'
let sessionState = 'ready'
let checks = [true,true,false,false]

const $ = selector => document.querySelector(selector)
const app = $('#app')
const sidebar = $('#sidebar')
const toast = $('#toast')

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[char]))
}

function statusPill(value) {
  const lower = value.toLowerCase()
  const kind = lower.includes('track') || lower.includes('verified') || lower.includes('success') ? 'good' : lower.includes('review') || lower.includes('flag') ? 'warn' : 'neutral'
  return `<span class="status-pill ${kind}">${escapeHtml(value)}</span>`
}

function metricCard(label,value,note,icon,trend='') {
  return `<article class="metric-card"><div class="metric-head"><span>${label}</span><i>${icon}</i></div><div class="metric-value">${value}</div><div class="metric-note">${note}${trend?`<strong>${trend}</strong>`:''}</div></article>`
}

function trendChart(values,label,unit='',inverse=false) {
  const width=420,height=150,min=Math.min(...values),max=Math.max(...values),range=max-min||1
  const points=values.map((value,index)=>{
    const x=16+index*((width-32)/(values.length-1)); const normal=(value-min)/range
    const y=18+(inverse?normal:1-normal)*(height-42); return `${x},${y}`
  }).join(' ')
  const dots=values.map((value,index)=>{const [x,y]=points.split(' ')[index].split(',');return `<circle cx="${x}" cy="${y}" r="3.5"><title>${value}${unit}</title></circle>`}).join('')
  return `<div class="chart-card"><div class="section-title"><div><span class="eyebrow">Longitudinal signal</span><h3>${label}</h3></div><span class="chart-value">${values.at(-1)}${unit}</span></div><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${label} trend"><line x1="16" x2="${width-16}" y1="${height-24}" y2="${height-24}" class="chart-axis"/><polyline points="${points}" class="chart-line"/>${dots}</svg><div class="chart-foot"><span>Baseline</span><span>Week 4</span></div></div>`
}

function participantTable() {
  return `<div class="table-wrap"><table><thead><tr><th>Participant</th><th>Site</th><th>Progress</th><th>Adherence</th><th>Status</th><th>Last session</th></tr></thead><tbody>${participants.map(p=>`<tr><td><strong>${p.id}</strong></td><td>${p.site}</td><td><div class="progress-label"><span>${p.sessions}/${p.target}</span><div class="progress"><i style="width:${p.sessions/p.target*100}%"></i></div></div></td><td>${p.adherence}%</td><td>${statusPill(p.status)}</td><td>${p.lastSession}</td></tr>`).join('')}</tbody></table></div>`
}

function overview() {
  const active=participants.filter(p=>p.status!=='Paused').length
  const adherence=Math.round(participants.reduce((s,p)=>s+p.adherence,0)/participants.length)
  const scheduled=doseEntries.reduce((s,d)=>s+d.scheduledMinutes,0)
  const delivered=doseEntries.reduce((s,d)=>s+d.deliveredMinutes,0)
  const integrity=Math.round(delivered/scheduled*100)
  return `<section class="hero-panel"><div><span class="eyebrow">Facial-FES research infrastructure</span><h2>Make every supervised session reconstructable.</h2><p>SerotoniX™ connects protocol fidelity, simulated device telemetry, participant experience and clinical outcomes—without making treatment claims.</p><div class="hero-actions"><button class="primary" data-page="Dose ledger">Open dose ledger</button><button class="secondary" data-page="Evidence">Review evidence boundary</button></div></div><div class="signal-orbit"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><b>EMTL</b><span>afferent signal</span></div></section>
  <section class="metrics-grid">${metricCard('Active participants',active,'Across 3 simulated sites','◎','+2 this month')}${metricCard('Mean adherence',`${adherence}%`,'Completed scheduled visits','✓','+4.1%')}${metricCard('Dose integrity',`${integrity}%`,'Delivered / scheduled time','◴')}${metricCard('Open safety flags','2','Require human review','!')}</section>
  <section class="two-column">${trendChart([36,34,32,30,28,25,23,22],'Mean symptom score','',true)}${trendChart([5.1,5.4,5.6,5.8,6.0,6.3,6.5,6.7],'Mean nightly sleep',' h')}</section>
  <section class="panel"><div class="section-title"><div><span class="eyebrow">Cohort operations</span><h3>Participant status</h3></div><button class="text-button" data-page="Clinician">Open clinician console →</button></div>${participantTable()}</section>`
}

function participant() {
  const checklist=['Identity and consent confirmed','Mask ID matches assignment','Skin check completed','Clinician joined supervision room']
  const allReady=checks.every(Boolean)
  const title=sessionState==='ready'?'Readiness checks':sessionState==='running'?'Session simulation active':'Session record complete'
  const subtitle=sessionState==='running'?'12:48 remaining':sessionState==='complete'?'Dose ledger entry DL-8815 created':'Complete all four checks to begin'
  const action=sessionState==='ready'?`<button class="primary" id="beginSession" ${allReady?'':'disabled'}>▶ Begin simulation</button>`:sessionState==='running'?`<button class="danger" id="completeSession">◷ Complete session</button>`:`<button class="secondary" id="resetSession">Start another demo</button>`
  return `<div class="participant-layout"><section class="panel participant-session"><span class="eyebrow">Participant SX-1042 · Session 15 of 20</span><h2>Today’s supervised research session</h2><p class="muted">This interface simulates workflow and telemetry. It does not operate a stimulation device.</p><div class="session-visual ${sessionState}"><div class="face-outline"><span class="eye left"></span><span class="eye right"></span><span class="smile"></span></div><div><strong>${title}</strong><span>${subtitle}</span></div></div><div class="checklist">${checklist.map((item,index)=>`<label><input type="checkbox" data-check="${index}" ${checks[index]?'checked':''}/><span><i>✓</i>${item}</span></label>`).join('')}</div><div class="session-actions">${action}<button class="secondary" id="contactTeam">Contact study team</button></div></section><aside class="stack"><section class="panel compact"><span class="eyebrow">Protocol guardrail</span><h3>No participant programming</h3><p>Participants cannot select amplitude, frequency, pulse width, waveform or channel configuration.</p></section><section class="panel compact"><span class="eyebrow">Today’s capture</span><div class="capture-list"><span><i>≋</i>Connection and timing</span><span><i>ϟ</i>Simulated telemetry</span><span><i>✓</i>Safety and comfort</span><span><i>▣</i>Signed audit record</span></div></section></aside></div>`
}

function clinician() {
  const p=participants[1]
  return `<section class="metrics-grid three">${metricCard('Sessions today','8','6 complete · 2 upcoming','◷')}${metricCard('Review queue','3','1 safety · 2 protocol','!')}${metricCard('Median setup','7m 42s','Down 54 seconds','◴')}</section><section class="clinician-grid"><div class="panel"><div class="section-title"><div><span class="eyebrow">Prioritised worklist</span><h3>Needs review</h3></div></div><div class="review-cards"><button class="review-card selected"><div>${statusPill('Review')}<strong>SX-1088</strong><span>3 interruptions · response quality 68%</span></div><b>!</b></button><button class="review-card"><div>${statusPill('Paused')}<strong>SX-1127</strong><span>Low comfort report · safety hold</span></div><b>✓</b></button><button class="review-card"><div>${statusPill('Review')}<strong>SX-1194</strong><span>Missing post-session questionnaire</span></div><b>□</b></button></div></div><div class="panel participant-detail"><div class="section-title"><div><span class="eyebrow">Selected participant</span><h3>${p.id}</h3></div>${statusPill(p.status)}</div><div class="detail-grid"><div><span>Mask</span><strong>${p.maskId}</strong></div><div><span>Protocol</span><strong>SX-P01 v1.3</strong></div><div><span>Adherence</span><strong>${p.adherence}%</strong></div><div><span>Last session</span><strong>${p.lastSession}</strong></div></div><div class="telemetry-strip"><span>Delivered time<strong>16.4 / 20 min</strong></span><span>Response quality<strong>68%</strong></span><span>Comfort<strong>3 / 5</strong></span></div><div class="alert-box"><b>!</b><div><strong>Protocol deviation</strong><p>Three interruptions and facial-response quality below the study review threshold. Human adjudication required.</p></div></div><div class="session-actions"><button class="primary" data-toast="Review marked complete in demo audit log">Complete review</button><button class="secondary" data-toast="Safety follow-up added to queue">Schedule follow-up</button></div></div></section>`
}

function research() {
  return `<section class="metrics-grid">${metricCard('Sites','3','Toronto · Singapore · Melbourne','⌖')}${metricCard('Enrolled','42','34 active · 8 completed','◎')}${metricCard('Data completeness','96.8%','Across required fields','◫')}${metricCard('Masked allocation','100%','Role separation intact','▣')}</section><section class="research-grid"><div class="panel"><div class="section-title"><div><span class="eyebrow">Study architecture</span><h3>SX-P01 · protocol v1.3</h3></div>${statusPill('Active')}</div><div class="timeline"><div class="done"><span>1</span><div><strong>Screening</strong><p>Eligibility and baseline capture</p></div></div><div class="done"><span>2</span><div><strong>Calibration</strong><p>Mask and response reference</p></div></div><div class="current"><span>3</span><div><strong>Intervention period</strong><p>20 remotely supervised sessions</p></div></div><div><span>4</span><div><strong>Follow-up</strong><p>Durability and maintenance</p></div></div></div></div><div class="panel"><div class="section-title"><div><span class="eyebrow">Blinding integrity</span><h3>Operational controls</h3></div></div><div class="control-list"><div><i>✓</i><span><strong>Role partitioning</strong>Assessors cannot view allocation data.</span></div><div><i>✓</i><span><strong>Signed protocol packages</strong>Assignments are versioned and immutable.</span></div><div><i>✓</i><span><strong>Sham credibility capture</strong>Participant guesses recorded separately.</span></div><div><i>!</i><span><strong>One pending query</strong>Site 03 requires central adjudication.</span></div></div><button class="secondary wide" data-toast="Monitoring report generated">Generate monitoring report</button></div></section><section class="panel"><div class="section-title"><div><span class="eyebrow">Immutable audit trail</span><h3>Recent events</h3></div></div><div class="audit-list">${auditEntries.map(a=>`<div><code>${a.timestamp}</code><span>${a.actor}</span><strong>${a.action}</strong><span>${a.object}</span>${statusPill(a.result)}</div>`).join('')}</div></section>`
}

function doseLedger() {
  const delivered=doseEntries.reduce((s,d)=>s+d.deliveredMinutes,0).toFixed(1)
  return `<section class="panel"><div class="section-title"><div><span class="eyebrow">Therapy Dose Ledger</span><h2>Reconstructable session records</h2><p class="muted">Synthetic demonstration data only.</p></div><button class="primary" id="exportCsv">⇩ Export CSV</button></div><div class="ledger-summary"><div><span>Records</span><strong>${doseEntries.length}</strong></div><div><span>Delivered</span><strong>${delivered} min</strong></div><div><span>Verified</span><strong>${doseEntries.filter(d=>d.verification==='Verified').length}</strong></div><div><span>Needs review</span><strong>${doseEntries.filter(d=>d.verification!=='Verified').length}</strong></div></div><div class="table-wrap"><table><thead><tr><th>Record</th><th>Participant</th><th>Protocol</th><th>Delivered</th><th>Interruptions</th><th>Response</th><th>Comfort</th><th>Verification</th><th>Signature</th></tr></thead><tbody>${doseEntries.map(d=>`<tr><td><strong>${d.id}</strong><small>${d.date}</small></td><td>${d.participantId}</td><td>${d.protocol}</td><td>${d.deliveredMinutes}/${d.scheduledMinutes} min</td><td>${d.interruptions}</td><td>${d.responseQuality}%</td><td>${d.comfort}/5</td><td>${statusPill(d.verification)}</td><td>${d.signedBy}</td></tr>`).join('')}</tbody></table></div></section>`
}

function evidence() {
  return `<section class="hero-panel evidence-hero"><div><span class="eyebrow">Evidence boundary</span><h2>Promising feasibility is not proven efficacy.</h2><p>SerotoniX™ is designed to improve research fidelity while preserving uncertainty about clinical benefit.</p></div><div class="evidence-symbol">⚗</div></section><section class="evidence-grid"><article class="panel evidence-card"><div class="evidence-score high">High</div><h3>What is supported</h3><ul><li>Target facial muscles can be activated under supervision.</li><li>Small studies indicate short-term feasibility and tolerability.</li><li>Home-use standardisation and electrode positioning are genuine translation problems.</li></ul></article><article class="panel evidence-card"><div class="evidence-score low">Low</div><h3>What remains uncertain</h3><ul><li>Superiority over credible sham intervention.</li><li>Durability, optimal dose and responder phenotype.</li><li>Whether proposed neural mechanisms mediate clinical change.</li></ul></article><article class="panel evidence-card"><div class="evidence-score stop">Prohibited</div><h3>What this build does not claim</h3><ul><li>Diagnosis or treatment of depression.</li><li>Inference of internal emotion from facial video.</li><li>Autonomous stimulation programming or clinical decision-making.</li></ul></article></section><section class="panel"><div class="section-title"><div><span class="eyebrow">Product doctrine</span><h3>Research first, claims later</h3></div></div><blockquote>“The system should make it possible to prove what was delivered, whether the intended response occurred, how safely it was administered and whether changes persisted.”</blockquote><p class="muted">Commercial therapeutic claims require controlled clinical evidence, regulatory review, quality-system controls and appropriate IP rights.</p></section>`
}

const renderers={Overview:overview,Participant:participant,Clinician:clinician,Research:research,'Dose ledger':doseLedger,Evidence:evidence}

function renderNavigation() {
  $('#navigation').innerHTML=navItems.map(([label,icon])=>`<button data-page="${label}" class="${label===activePage?'active':''}"><i>${icon}</i><span>${label}</span></button>`).join('')
}

function render() {
  $('#pageTitle').textContent=activePage
  renderNavigation()
  app.innerHTML=renderers[activePage]()
  app.focus({preventScroll:true})
  bindEvents()
}

function navigate(page) {
  if(!renderers[page]) return
  activePage=page; sidebar.classList.remove('open'); render()
}

function showToast(message) {
  toast.textContent=`✓ ${message}`; toast.classList.add('show')
  clearTimeout(showToast.timer); showToast.timer=setTimeout(()=>toast.classList.remove('show'),2600)
}

function csvEscape(value){return `"${String(value).replaceAll('"','""')}"`}
function exportCsv(){
  const headers=Object.keys(doseEntries[0]); const csv=[headers.join(','),...doseEntries.map(row=>headers.map(h=>csvEscape(row[h])).join(','))].join('\n')
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}); const url=URL.createObjectURL(blob); const a=document.createElement('a')
  a.href=url;a.download=`serotonix-dose-ledger-${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(url);showToast('CSV export created')
}

function bindEvents() {
  document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.page)))
  document.querySelectorAll('[data-toast]').forEach(el=>el.addEventListener('click',()=>showToast(el.dataset.toast)))
  document.querySelectorAll('[data-check]').forEach(el=>el.addEventListener('change',()=>{checks[Number(el.dataset.check)]=el.checked;render()}))
  $('#beginSession')?.addEventListener('click',()=>{sessionState='running';render()})
  $('#completeSession')?.addEventListener('click',()=>{sessionState='complete';doseEntries.unshift({id:'DL-8815',participantId:'SX-1042',protocol:'SX-P01 v1.3',date:new Date().toISOString().replace('T',' ').slice(0,16),scheduledMinutes:20,deliveredMinutes:20,interruptions:0,responseQuality:92,comfort:4,verification:'Verified',signedBy:'Simulation record'});render();showToast('Session sealed in the simulated dose ledger')})
  $('#resetSession')?.addEventListener('click',()=>{sessionState='ready';checks=[true,true,false,false];render()})
  $('#contactTeam')?.addEventListener('click',()=>showToast('Research coordinator notified'))
  $('#exportCsv')?.addEventListener('click',exportCsv)
}

$('#openMenu').addEventListener('click',()=>sidebar.classList.add('open'))
$('#closeMenu').addEventListener('click',()=>sidebar.classList.remove('open'))
window.addEventListener('keydown',event=>{if(event.key==='Escape')sidebar.classList.remove('open')})

render()
