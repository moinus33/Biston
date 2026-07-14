/**
 * BISTON-BRILLETTE - Assistant de Chai
 * Fichier : js/app.js
 * Rôle : Logique métier, calculs et interface
 */

// --- 1. CONSTANTES ET CONFIGURATION ---

const cuveColors = {
    1:"#FFADAD", 2:"#FFD6A5", 3:"#FDFFB6", 4:"#CAFFBF", 5:"#9BF6FF",
    6:"#A0C4FF", 7:"#BDB2FF", 8:"#FFC6FF", 9:"#FF9AA2", 10:"#B5EAD7",
    11:"#E2F0CB", 12:"#FFB7B2", 13:"#FFDAC1", 14:"#E8DFF5", 15:"#FCE1E4",
    16:"#FCF4DD", 17:"#DDEDF4", 18:"#E8FCC2", 19:"#EBD3F8", 20:"#B9FAF8",
    21:"#B5EAD7", 23:"#E2F0CB", 24:"#FFB7B2", 25:"#FFDAC1", 26:"#E8DFF5",
    27:"#FCE1E4", 28:"#FCF4DD", 99:"#D2B48C" 
};

const FACTORY_TANK_DATA = {
    "conic-large": { capacity: 121.5, type: 'conic', zero: 8.5, hBreak: 240, vBreak: 119, coefBas: 0.460416, coefHaut: 0.029411, maxH: 325 },
    "linear-83": { capacity: 83.0, type: 'linear', zero: 5.5, coef: 0.35, maxH: 220 },
    "conic-75": { capacity: 75.0, type: 'conic', zero: 5.5, hBreak: 220, vBreak: 73.5, coefBas: 0.309090, coefHaut: 0.033333, maxH: 265 },
    "linear-46": { capacity: 46.0, type: 'linear', zero: 2.8, coef: 0.18, maxH: 240 },
    "linear-9": { capacity: 9.0, type: 'linear', zero: 0, coef: 0.05, maxH: 180 }
};

const DEFAULT_DOMAIN_NAME = "Château Biston-Brillette";

// --- 2. VARIABLES D'ÉTAT ---

let tankSettings = [];
let domainSettings = { name: DEFAULT_DOMAIN_NAME, logo: null };
let currentOrigines = [];
let currentDestinations = [];
let currentTampon = null;
let currentSurplus = 0;
let produitsOeno = []; 
let produitIdCounter = 1;
let currentEditingTank = null; 
let currentModalType = 'linear';

// --- 3. FONCTIONS UTILITAIRES DE DONNÉES ---

function getFactoryData(num) {
    num = parseInt(num);
    if ((num >= 1 && num <= 10) || (num >= 13 && num <= 20)) return FACTORY_TANK_DATA["conic-large"];
    if (num === 11 || num === 12) return FACTORY_TANK_DATA["linear-83"];
    if (num === 21) return FACTORY_TANK_DATA["conic-75"];
    if (num >= 23 && num <= 28) return FACTORY_TANK_DATA["linear-46"];
    if (num >= 29 && num <= 31) return FACTORY_TANK_DATA["linear-9"];
    return { capacity: 0, type: 'linear', zero: 0, coef: 0, maxH: 200 };
}

function getCuveData(num) {
    num = parseInt(num);
    const custom = tankSettings.find(t => t.n === num);
    if (custom) return custom;
    const factory = getFactoryData(num);
    return { ...factory, n: num, displayName: "C" + num };
}

function getCuveDisplayName(num) {
    if (num === 99) return "Barr.";
    const data = getCuveData(num);
    return data.displayName || "C" + num;
}

function hauteur(numCuve, volume) {
    const data = getCuveData(numCuve);
    if (volume <= 0) return 0;
    if (volume >= data.capacity) return data.maxH;
    if (data.type === 'conic') {
        if (volume <= data.vBreak) return (volume - data.zero) / data.coefBas;
        return data.hBreak + ((volume - data.vBreak) / data.coefHaut);
    }
    return Math.min((volume - data.zero) / data.coef, data.maxH);
}

// --- 4. GESTION DE L'INTERFACE (ONGLETS ET NAVIGATION) ---

function switchTab(tabId, button) {
    document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
    const targetPanel = document.getElementById('tab_' + tabId);
    if (targetPanel) targetPanel.classList.add('active');
    if (button) button.classList.add('active');
    const actions = document.getElementById('stickyActions');
    if (actions) actions.style.display = (tabId === 'assemblage') ? 'flex' : 'none';
}

function updateUIIdentity() {
    const nameEl = document.getElementById('appChateauName');
    const logoEl = document.getElementById('appLogo');
    const setDomainInput = document.getElementById('setDomainName');
    const previewLogoEl = document.getElementById('previewLogo');

    if (nameEl) nameEl.innerText = domainSettings.name || DEFAULT_DOMAIN_NAME;
    if (setDomainInput) setDomainInput.value = domainSettings.name || "";
    
    if (domainSettings.logo) {
        if (logoEl) logoEl.src = domainSettings.logo;
        if (previewLogoEl) previewLogoEl.src = domainSettings.logo;
    } else {
        if (logoEl) logoEl.src = "logo.png";
        if (previewLogoEl) previewLogoEl.src = "logo.png";
    }
}

// --- 5. MOTEUR DE CALCUL - ASSEMBLAGE ---

function getTankOptionsHtml(selectedNum = null) {
    let html = "";
    tankSettings.sort((a, b) => a.n - b.n).forEach(tank => {
        const isSelected = parseInt(selectedNum) === tank.n ? "selected" : "";
        html += `<option value="${tank.n}" ${isSelected}>${tank.displayName || "C"+tank.n}</option>`;
    });
    return html;
}

function genererOrigines() {
    const nbEl = document.getElementById("nbOrig");
    if (!nbEl) return;
    const nb = parseInt(nbEl.value) || 0;
    const zone = document.getElementById("origines");
    if (!zone) return;
    
    zone.innerHTML = "";
    for (let i = 1; i <= nb; i++) {
        zone.innerHTML += `
            <div class="cuve-row">
                <select id="origNum${i}" onchange="updateOrig(${i})" style="background-color: #3e1c1f; color: white; border: none; padding: 8px; border-radius: 7px; width: 100%;">
                    ${getTankOptionsHtml(i)}
                </select>
                <input id="origVol${i}" type="number" step="0.01" placeholder="Vol. hl" inputmode="decimal">
            </div>`;
        updateOrig(i);
    }
    zone.innerHTML += `
        <div class="barriques-row">
            <div style="display:flex; align-items:center; gap:10px;">
                <input id="avecBarriques" type="checkbox" style="width:20px; height:20px;" onchange="toggleBarriques()">
                <label for="avecBarriques">Inclure Barriques (225L)</label>
            </div>
            <div id="wrapperNbBarriques" style="display:none;">
                <input id="nbBarriques" type="number" value="1" min="1" style="width:90px; min-width:90px;">
            </div>
        </div>`;
}

function genererDestinations() {
    const nbEl = document.getElementById("nbDest");
    if (!nbEl) return;
    const nb = parseInt(nbEl.value) || 0;
    const zone = document.getElementById("destinations");
    if (!zone) return;
    
    zone.innerHTML = "";
    for (let i = 1; i <= nb; i++) {
        const defaultNum = i + 10;
        zone.innerHTML += `
            <div class="cuve-row">
                <select id="destNum${i}" onchange="updateDest(${i})" style="background-color: #3e1c1f; color: white; border: none; padding: 8px; border-radius: 7px; width: 100%;">
                    ${getTankOptionsHtml(defaultNum)}
                </select>
                <input id="destVol${i}" type="number" step="0.01" placeholder="Vol. souhaité" inputmode="decimal">
            </div>`;
        updateDest(i);
    }
}

function toggleBarriques() { 
    const wrapper = document.getElementById("wrapperNbBarriques");
    const check = document.getElementById("avecBarriques");
    if (wrapper && check) wrapper.style.display = check.checked ? "block" : "none"; 
}

function updateOrig(i) { 
    const el = document.getElementById(`origNum${i}`);
    const n = el ? el.value : "ELEMENT_INTROUVABLE";
    const data = getCuveData(parseInt(n));
    console.log(`Diagnostic updateOrig(${i}):`, { n, data });
    document.getElementById(`origVol${i}`).value = data.capacity; 
}

function updateDest(i) { 
    const el = document.getElementById(`destNum${i}`);
    const n = el ? el.value : "ELEMENT_INTROUVABLE";
    const data = getCuveData(parseInt(n));
    console.log(`Diagnostic updateDest(${i}):`, { n, data });
    document.getElementById(`destVol${i}`).value = data.capacity; 
}

function reorderOrig(index, direction) { 
    const target = index + direction; 
    if (target < 0 || target >= currentOrigines.length) return; 
    [currentOrigines[index], currentOrigines[target]] = [currentOrigines[target], currentOrigines[index]]; 
    renderResult(); 
}

function renderResult() {
    const resultZone = document.getElementById("result");
    if (!resultZone) return;

    const totalOrig = currentOrigines.reduce((sum, item) => sum + item.v, 0);
    if (totalOrig === 0) return;
    const ratios = currentOrigines.map(o => o.v / totalOrig);
    const lotNameInput = document.getElementById("lotName");
    const lotName = lotNameInput ? lotNameInput.value || "Sans nom" : "Sans nom";
    const dateStr = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    let html = `<div class="print-header"><h1>${domainSettings.name}</h1><p><strong>Lot : ${lotName}</strong> - ${dateStr}</p></div>`;
    html += `<h2>Plan de pompage</h2><div class="table-wrapper"><table><tr><th>Cible</th>`;
    currentOrigines.forEach((o, idx) => { html += `<th><div class="origin-header"><span>${getCuveDisplayName(o.n)}</span><div class="origin-reorder"><button type="button" onclick="reorderOrig(${idx}, -1)" ${idx === 0 ? 'disabled' : ''}>◀</button><button type="button" onclick="reorderOrig(${idx}, 1)" ${idx === currentOrigines.length - 1 ? 'disabled' : ''}>▶</button></div></div></th>`; });
    html += `<th>Total</th></tr>`;
    
    let graphs = [];
    currentDestinations.forEach(d => {
        html += `<tr><td><span class="badge-cuve" style="background:${cuveColors[d.n] || '#ccc'}">${getCuveDisplayName(d.n)}</span></td>`;
        let cumul = 0; let segments = [];
        currentOrigines.forEach((o, idx) => { 
            const volPart = d.v * ratios[idx]; 
            cumul += volPart; 
            html += `<td>${volPart.toFixed(2)}</td>`; 
            segments.push({ orig: o.n, vol: volPart, hFin: hauteur(d.n, cumul) }); 
        });
        html += `<td style="font-weight:bold">${d.v.toFixed(2)}</td></tr>`;
        graphs.push({ n: d.n, segments, total: d.v, hTot: hauteur(d.n, d.v) });
    });

    if (currentTampon) {
        const nbB = Math.ceil(currentTampon.v / 2.25);
        html += `<tr><td><div style="display:flex; flex-direction:column; align-items:center; gap:4px;"><span class="badge-cuve" style="background:#7953bc; color:white;">${getCuveDisplayName(currentTampon.n)} (T)</span><span style="font-size:0.7rem; color:var(--text-muted); font-weight:bold;">${nbB} barriques</span></div></td>`;
        let cumulT = 0; let segmentsT = [];
        currentOrigines.forEach((o, idx) => { 
            const volPart = currentTampon.v * ratios[idx]; 
            cumulT += volPart; 
            html += `<td>${volPart.toFixed(2)}</td>`; 
            segmentsT.push({ orig: o.n, vol: volPart, hFin: hauteur(currentTampon.n, cumulT) }); 
        });
        html += `<td style="font-weight:bold">${currentTampon.v.toFixed(2)}</td></tr>`;
        graphs.push({ n: currentTampon.n, segments: segmentsT, total: currentTampon.v, hTot: hauteur(currentTampon.n, currentTampon.v), isTampon: true });
    }

    if (currentSurplus > 0) {
        html += `<tr><td><span class="badge-cuve" style="background:#D2B48C">Surplus</span></td>`;
        ratios.forEach(r => html += `<td>${(currentSurplus * r).toFixed(2)}</td>`);
        html += `<td style="font-weight:bold">${currentSurplus.toFixed(2)}</td></tr>`;
    }
    html += `</table></div>`;

    html += `<h2>Hauteurs intermédiaires des jauges</h2><div class="table-wrapper"><table><tr><th>CUVE</th>`;
    currentOrigines.forEach(o => html += `<th>${getCuveDisplayName(o.n)}</th>`);
    html += `<th>FINAL</th></tr>`;
    
    graphs.forEach(g => {
        const bg = g.isTampon ? "#7953bc" : (cuveColors[g.n] || '#ccc');
        const color = g.isTampon ? "white" : "black";
        html += `<tr><td><span class="badge-cuve badge-large" style="background:${bg}; color:${color};">${getCuveDisplayName(g.n)} ${g.isTampon ? '(T)':''}</span></td>`;
        g.segments.forEach(s => html += `<td><div class="cell-volume">${s.vol.toFixed(2)} hl</div><div class="cell-height">${s.hFin.toFixed(0)} cm</div></td>`);
        html += `<td style="font-weight:bold; font-size:1.25rem; color:var(--accent-blue)"><div class="cell-final">${g.hTot.toFixed(0)} cm</div></td></tr>`;
    });
    html += `</table></div>`;

    resultZone.innerHTML = html;
    const gWrapper = document.getElementById("graph-wrapper");
    if (gWrapper) gWrapper.style.display = "block";
    const volumePourBarriques = currentSurplus > 0 ? currentSurplus : (currentTampon ? currentTampon.v : 0);
    dessiner(graphs, volumePourBarriques);
}

function calculer() {
    const alerteZone = document.getElementById("alerteZone");
    if (alerteZone) alerteZone.innerHTML = ""; 
    currentOrigines = []; currentDestinations = []; currentSurplus = 0; currentTampon = null;
    let totalOrig = 0;
    const nbOrig = parseInt(document.getElementById("nbOrig").value) || 0;
    for (let i = 1; i <= nbOrig; i++) {
        const v = parseFloat(document.getElementById(`origVol${i}`).value) || 0;
        const n = parseInt(document.getElementById(`origNum${i}`).value) || 0;
        currentOrigines.push({n, v}); totalOrig += v;
    }
    if (document.getElementById("avecBarriques").checked) {
        const nbB = parseInt(document.getElementById("nbBarriques").value) || 0;
        const vB = nbB * 2.25; currentOrigines.push({n: 99, v: vB, label: 'Barriques'}); totalOrig += vB;
    }
    const nbDest = parseInt(document.getElementById("nbDest").value) || 0;
    let totalDestPrev = 0;
    for (let i = 1; i <= nbDest; i++) {
        const v = parseFloat(document.getElementById(`destVol${i}`).value) || 0;
        const n = parseInt(document.getElementById(`destNum${i}`).value) || 0;
        currentDestinations.push({n, v}); totalDestPrev += v;
    }
    if (totalOrig === 0) return alert("Veuillez saisir des volumes en origine.");
    if (totalOrig > totalDestPrev) {
        currentSurplus = totalOrig - totalDestPrev; const nbBReq = Math.ceil(currentSurplus / 2.25);
        if (alerteZone) {
            alerteZone.innerHTML = `
                <div class="alert-card">
                    <h3>⚠️ Surplus à loger : ${currentSurplus.toFixed(2)} hl</h3>
                    <p style="margin-bottom:10px;">Voulez-vous utiliser une cuve tampon ?</p>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <input id="tamponNum" type="number" placeholder="N° Cuve" style="width:70px; text-align:center;">
                        <button onclick="appliquerTampon()" style="padding:8px 15px; font-size:0.9rem; flex:none;">Utiliser comme tampon</button>
                    </div>
                    <p style="margin-top:10px; font-size:0.85rem; opacity:0.8;">Sinon : Prévoir <strong>${nbBReq} barriques</strong> de complément.</p>
                </div>`;
        }
    } else if (totalDestPrev > totalOrig && alerteZone) {
        alerteZone.innerHTML = `
            <div class="alert-card" style="background:rgba(255,159,10,0.15); border-color:var(--warning)">
                <h3 style="color:var(--warning)">⚠️ Volume insuffisant</h3>
                <p>Il manque <strong>${(totalDestPrev - totalOrig).toFixed(2)} hl</strong> pour remplir les objectifs de destination.</p>
            </div>`;
    }
    renderResult();
}

function appliquerTampon() {
    const numInput = document.getElementById("tamponNum");
    const num = numInput ? parseInt(numInput.value) : 0;
    if (!num) return alert("Indiquez un numéro de cuve.");
    const data = getCuveData(num);
    if (currentSurplus > data.capacity) return alert(`La cuve ${num} est trop petite (${data.capacity} hl) pour le surplus de ${currentSurplus.toFixed(2)} hl.`);
    const volTampon = currentSurplus; const nbB = Math.ceil(volTampon / 2.25);
    currentTampon = { n: num, v: volTampon }; currentSurplus = 0;
    const alerteZone = document.getElementById("alerteZone");
    if (alerteZone) {
        alerteZone.innerHTML = `
            <div class="alert-card" style="background:rgba(121, 83, 188, 0.2); border-color:#7953bc;">
                <h3 style="color:#d5c8ff;">✓ Cuve tampon ${getCuveDisplayName(num)} appliquée</h3>
                <p>Volume : <strong>${volTampon.toFixed(2)} hl</strong> (soit env. <strong>${nbB} barriques</strong>).</p>
                <button class="secondary" onclick="calculer()" style="margin-top:10px; padding:5px 15px; width:auto; font-size:0.8rem;">Annuler le tampon</button>
            </div>`;
    }
    renderResult();
}

// --- 6. MOTEUR DE CALCUL - SO2 ET PRODUITS ---

function calculerToutSO2() {
    const numCuveInput = document.getElementById("numCuve");
    const hRegletInput = document.getElementById("hauteurReglet");
    const doseSO2Input = document.getElementById("doseSO2");
    const numCuve = numCuveInput ? parseInt(numCuveInput.value) || 0 : 0; 
    const hInput = hRegletInput ? hRegletInput.value : ""; 
    const isManuel = document.getElementById("checkManuel").checked; 
    const dose = doseSO2Input ? parseFloat(doseSO2Input.value) || 0 : 0; 
    const data = getCuveData(numCuve); let volVin = 0;
    const infoCuve = document.getElementById("infoCuve");

    if (isManuel) {
        volVin = parseFloat(document.getElementById("volumeManuel").value) || 0; 
        if (infoCuve) infoCuve.innerText = `Mode manuel actif | ${getCuveDisplayName(numCuve)} (Max: ${data.capacity} hl)`; 
    } else {
        if (data.capacity > 0) {
            if (hInput === "" || hInput === undefined) { 
                volVin = data.capacity; 
                if (infoCuve) infoCuve.innerText = `${getCuveDisplayName(numCuve)} Pleine | Hauteur max : ${data.maxH} cm`; 
            } else {
                const h = parseFloat(hInput) || 0; const hReelle = h > data.maxH ? data.maxH : h;
                if (data.type === 'conic') { if (hReelle <= data.hBreak) { volVin = data.zero + (hReelle * data.coefBas); } else { volVin = data.vBreak + ((hReelle - data.hBreak) * data.coefHaut); } } else { volVin = data.zero + (hReelle * data.coef); }
                if (volVin > data.capacity) volVin = data.capacity; 
                if (infoCuve) infoCuve.innerText = `${getCuveDisplayName(numCuve)} | H. max : ${data.maxH} cm | Fond inclus : ${data.zero} hl`;
            }
        } else if (infoCuve) { infoCuve.innerText = `Cuve inconnue`; }
    }
    const vRes = document.getElementById("volumeResult"); if (vRes) vRes.innerText = `${volVin.toFixed(2)} hl`;
    
    const concentrationInput = document.getElementById("concentrationSO2");
    const concentration = concentrationInput ? parseFloat(concentrationInput.value) || 10 : 10;
    
    // Calcul : Dose(g) / Concentration(%) = Volume de solution
    // Exemple : 1g / 10% = 1 / 10 = 0.1L (100ml)
    // Exemple : 1g / 18% = 1 / 18 = 0.055L (55.5ml)
    let volSO2Litre = (volVin * dose) / (concentration * 10); 
    
    const so2Res = document.getElementById("so2Result");
    if (so2Res) { if (volSO2Litre === 0) { so2Res.innerText = `0.00 L`; } else if (volSO2Litre < 1.0) { so2Res.innerText = `${Math.round(volSO2Litre * 1000)} mL`; } else { so2Res.innerText = `${volSO2Litre.toFixed(2)} L`; } }
    const summary = document.getElementById('productsSummary'); if (!summary) return; 
    const activeProducts = produitsOeno.filter(p => p.name.trim() !== '' && p.dose > 0);
    if (activeProducts.length === 0) { summary.innerText = 'Aucun produit ajouté.'; return; }
    summary.innerHTML = activeProducts.map(p => {
        const totalGr = volVin * p.dose; const totalLabel = totalGr >= 1000 ? `${(totalGr / 1000).toFixed(2)} kg` : `${totalGr.toFixed(0)} g`;
        return `<div class="result-box" style="border-style: solid; border-color: rgba(255,255,255,0.1); background-color: #1a1a1e; margin-bottom: 12px;"><span class="result-title">${p.name.toUpperCase()} (${p.dose.toFixed(1)} g/hl)</span><div class="result-value" style="font-size: 2.2rem;">${totalLabel}</div></div>`;
    }).join('');
}

function renderProductList() { const container = document.getElementById('productList'); if (container) container.innerHTML = produitsOeno.map(p => `<div class="product-row" data-id="${p.id}"><input type="text" placeholder="Nom du produit" value="${p.name}" oninput="mettreAJourProduit(${p.id}, 'name', this.value)"><input type="number" min="0" step="0.1" placeholder="Dose g/hl" value="${p.dose}" oninput="mettreAJourProduit(${p.id}, 'dose', this.value)"><button type="button" onclick="supprimerProduit(${p.id})">×</button></div>`).join(''); }
function ajouterProduit() { produitsOeno.push({ id: produitIdCounter++, name: '', dose: 0 }); renderProductList(); }
function mettreAJourProduit(id, field, val) { const p = produitsOeno.find(x => x.id === id); if (p) { if (field === 'dose') p.dose = parseFloat(val) || 0; else p[field] = val; calculerToutSO2(); } }
function supprimerProduit(id) { produitsOeno = produitsOeno.filter(p => p.id !== id); renderProductList(); calculerToutSO2(); }

// --- 7. GRAPHIQUES ET RENDU 3D ---

function dessiner(graphs, volumeBarriques) {
    const canvas = document.getElementById("graphique"); if (!canvas) return;
    const ctx = canvas.getContext("2d"); const dpr = window.devicePixelRatio || 1;
    const normalTanks = graphs.filter(g => !g.isTampon); const tamponTank = graphs.find(g => g.isTampon);
    const refCapacity = 121.5; const baseTankWidth = 90; const baseTankHeight = 220; const tankGap = 50; const groupGap = 80; const canvasHeight = 380;
    let totalWidth = 40;
    normalTanks.forEach(g => { const data = getCuveData(g.n); totalWidth += (baseTankWidth * Math.sqrt(data.capacity / refCapacity)) + tankGap; });
    if (tamponTank) { const data = getCuveData(tamponTank.n); totalWidth += groupGap + (baseTankWidth * Math.sqrt(data.capacity / refCapacity)) + tankGap; }
    if (volumeBarriques > 0) totalWidth += groupGap + 120; totalWidth += 40;
    canvas.width = totalWidth * dpr; canvas.height = canvasHeight * dpr; canvas.style.width = totalWidth + "px"; canvas.style.height = canvasHeight + "px";
    ctx.scale(dpr, dpr); ctx.clearRect(0, 0, totalWidth, canvasHeight);
    let currentX = 40; const bottomY = canvasHeight - 60;
    function drawCylinder(x, y, segments, label, numCuve, colorOverride = null) {
        const data = getCuveData(numCuve); const cap = data.capacity || 1;
        const wScale = Math.sqrt(cap / refCapacity); const hScale = cap / refCapacity;
        const w = baseTankWidth * wScale; const maxTankH = baseTankHeight * hScale; const ellipseH = 10 * wScale;
        ctx.beginPath(); ctx.rect(x, y - maxTankH, w, maxTankH); ctx.fillStyle = "rgba(255,255,255,0.03)"; ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + w/2, y, w/2, ellipseH, 0, 0, Math.PI * 2); ctx.fillStyle = "#1a0d0d"; ctx.fill(); ctx.strokeStyle = "#333"; ctx.stroke();
        let currentLevelY = y;
        segments.forEach((s) => {
            const segH = (s.vol / cap) * maxTankH; const topY = currentLevelY - segH;
            ctx.beginPath(); ctx.rect(x, topY, w, segH); ctx.fillStyle = colorOverride || cuveColors[s.orig] || "#555"; ctx.fill();
            ctx.beginPath(); ctx.ellipse(x + w/2, topY, w/2, ellipseH, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.1)"; ctx.stroke();
            if (s.hFin) { ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = "9px sans-serif"; ctx.textAlign = "left"; ctx.fillText(Math.round(s.hFin) + " cm", x + w + 6, topY + 4); }
            currentLevelY = topY;
        });
        ctx.beginPath(); ctx.ellipse(x + w/2, y - maxTankH, w/2, ellipseH, 0, 0, Math.PI * 2); ctx.strokeStyle = "#555"; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - maxTankH); ctx.moveTo(x + w, y); ctx.lineTo(x + w, y - maxTankH); ctx.strokeStyle = "#555"; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(getCuveDisplayName(numCuve), x + w/2, y + 25);
        ctx.font = "9px sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillText(cap + " hl", x + w/2, y + 40);
        return w + tankGap;
    }
    normalTanks.forEach(g => { currentX += drawCylinder(currentX, bottomY, g.segments, "", g.n); });
    if (tamponTank) { currentX += groupGap - tankGap; currentX += drawCylinder(currentX, bottomY, tamponTank.segments, "", tamponTank.n, "#7953bc"); }
    if (volumeBarriques > 0) {
        currentX += groupGap - tankGap; const nbB = Math.ceil(volumeBarriques / 2.25); const bW = 60; const bH = 40;
        ctx.beginPath(); ctx.roundRect(currentX, bottomY - bH, bW, bH, 5); ctx.fillStyle = "#3a2319"; ctx.fill(); ctx.strokeStyle = "#b38b57"; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "left"; ctx.fillText("BARRIQUES", currentX, bottomY + 25);
        ctx.font = "9px sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.fillText(nbB + " unités", currentX, bottomY + 40); ctx.fillText(volumeBarriques.toFixed(2) + " hl", currentX, bottomY + 52);
    }
}

// --- 8. RÉGLAGES UTILISATEUR ---

function initSettings() {
    const savedTanks = localStorage.getItem('biston_tank_settings');
    const savedDomain = localStorage.getItem('biston_domain_settings');
    
    if (savedDomain) {
        try { domainSettings = JSON.parse(savedDomain); } catch(e) { console.error(e); }
    }
    
    if (savedTanks) { 
        try { tankSettings = JSON.parse(savedTanks); } catch(e) { tankSettings = []; }
    }
    
    if (tankSettings.length === 0) {
        tankSettings = [];
        for (let i = 1; i <= 31; i++) {
            const data = getFactoryData(i);
            if (data.capacity > 0) { tankSettings.push({ n: i, displayName: "C" + i, ...data }); }
        }
    }
    
    // Mise à jour de l'identité visuelle
    updateUIIdentity();
    
    // Mise à jour de la liste SO2
    const so2Select = document.getElementById("numCuve");
    if (so2Select) {
        so2Select.innerHTML = getTankOptionsHtml(4); // Sélectionne la cuve 4 par défaut
    }

    renderSettingsGrid();
}

function saveDomainSettings() {
    const val = document.getElementById('setDomainName').value;
    domainSettings.name = val || DEFAULT_DOMAIN_NAME;
    localStorage.setItem('biston_domain_settings', JSON.stringify(domainSettings));
    updateUIIdentity();
}

function handleLogoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) return alert("Image trop lourde (max 500 Ko)");

    const reader = new FileReader();
    reader.onload = function(e) {
        domainSettings.logo = e.target.result;
        localStorage.setItem('biston_domain_settings', JSON.stringify(domainSettings));
        updateUIIdentity();
    };
    reader.readAsDataURL(file);
}

function renderSettingsGrid() {
    const grid = document.getElementById('settingsGrid'); if (!grid) return;
    const addBtn = grid.querySelector('.add-tank-btn'); const cards = grid.querySelectorAll('.tank-card'); cards.forEach(c => c.remove());
    tankSettings.sort((a, b) => a.n - b.n).forEach(tank => {
        const f = getFactoryData(tank.n);
        const isModified = tank.displayName !== ("C"+tank.n) || tank.capacity !== f.capacity;
        const card = document.createElement('div'); card.className = 'tank-card';
        card.innerHTML = `<div class="tank-card-header"><div style="display:flex; align-items:center; gap:8px;"><span class="tank-badge">${tank.displayName || "C"+tank.n}</span>${isModified ? '<span class="modified-badge">Modifiée</span>':''}</div><div style="display:flex; gap:8px;"><div class="btn-icon" onclick="openTankModal(${tank.n})">✏️</div><div class="btn-icon btn-delete" onclick="deleteTank(${tank.n})">🗑️</div></div></div><div class="parameter-row"><div class="parameter-label">Identifiant interne: ${tank.n}</div><div class="parameter-label">Capacité: <strong>${tank.capacity} hl</strong></div></div><div class="illustration-box"><canvas width="160" height="100"></canvas></div>`;
        if (addBtn) grid.insertBefore(card, addBtn); else grid.appendChild(card);
        const canvas = card.querySelector('canvas'); if (canvas) drawTankThumb(tank, canvas);
    });
}

function drawTankThumb(tank, canvas) {
    const ctx = canvas.getContext('2d'); const w = canvas.width; const h = canvas.height; ctx.clearRect(0, 0, w, h);
    const tankW = 50; const tankH = 60; const x = w/2 - tankW/2; const y = h - 20; const ellipseH = 6;
    ctx.beginPath(); ctx.rect(x, y - tankH, tankW, tankH); ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.fill(); ctx.strokeStyle = "#444"; ctx.stroke();
    ctx.beginPath(); ctx.rect(x, y - tankH/2, tankW, tankH/2); ctx.fillStyle = "#b12033"; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + tankW/2, y - tankH/2, tankW/2, ellipseH, 0, 0, Math.PI * 2); ctx.fillStyle = "#c93a4d"; ctx.fill();
    if (tank.type === 'conic') { ctx.beginPath(); ctx.moveTo(x, y - tankH * 0.7); ctx.lineTo(x + tankW, y - tankH * 0.7); ctx.setLineDash([2, 2]); ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.stroke(); ctx.setLineDash([]); }
}

function openTankModal(num = null) {
    const modal = document.getElementById('tankModal'); if (!modal) return;
    modal.classList.add('active'); 
    attachLiveValidation(); // Attacher les événements à l'ouverture
    
    if (num) { 
        // Création d'une COPIE temporaire pour l'édition
        const originalTank = tankSettings.find(t => t.n === num);
        currentEditingTank = JSON.parse(JSON.stringify(originalTank)); 
        
        document.getElementById('modalTitle').innerText = "Modifier " + (currentEditingTank.displayName || "Cuve "+num); 
        document.getElementById('setTankNum').value = currentEditingTank.n;
        document.getElementById('setTankName').value = currentEditingTank.displayName || "";
        document.getElementById('setTankCap').value = currentEditingTank.capacity;
        document.getElementById('setTankMaxH').value = currentEditingTank.maxH;
        document.getElementById('setTankZero').value = currentEditingTank.zero;
        selectTankType(currentEditingTank.type);
        if (currentEditingTank.type === 'linear') { document.getElementById('setTankCoef').value = currentEditingTank.coef; }
        else { document.getElementById('setTankHBreak').value = currentEditingTank.hBreak; document.getElementById('setTankVBreak').value = currentEditingTank.vBreak; document.getElementById('setTankCoefBas').value = currentEditingTank.coefBas; document.getElementById('setTankCoefHaut').value = currentEditingTank.coefHaut; }
    } else { 
        currentEditingTank = null; document.getElementById('modalTitle').innerText = "Nouvelle cuve"; 
        const ids = ['setTankNum', 'setTankName', 'setTankCap', 'setTankMaxH', 'setTankZero', 'setTankCoef', 'setTankHBreak', 'setTankVBreak', 'setTankCoefBas', 'setTankCoefHaut'];
        ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
        selectTankType('linear');
    }
    updateValidationUI(); // Validation initiale
}

function selectTankType(type) { 
    currentModalType = type; 
    document.getElementById('typeLinear').classList.toggle('active', type === 'linear'); 
    document.getElementById('typeConic').classList.toggle('active', type === 'conic'); 
    document.getElementById('paramsLinear').style.display = type === 'linear' ? 'block' : 'none'; 
    document.getElementById('paramsConic').style.display = type === 'conic' ? 'block' : 'none'; 
    updateModalIllustration(); 
}

function updateModalIllustration() {
    const canvas = document.getElementById('tankIllustration'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const w = canvas.width; const h = canvas.height; ctx.clearRect(0, 0, w, h);
    const tW = 60; const tH = 80; const x = w/2 - tW/2; const y = h - 15; const eH = 8;
    ctx.beginPath(); ctx.ellipse(x + tW/2, y - tH, tW/2, eH, 0, 0, Math.PI * 2); ctx.strokeStyle = "#63b3ff"; ctx.stroke();
    ctx.beginPath(); ctx.rect(x, y - tH, tW, tH); ctx.strokeStyle = "#444"; ctx.stroke();
    if (currentModalType === 'conic') { ctx.beginPath(); ctx.moveTo(x, y - tH * 0.6); ctx.lineTo(x + tW, y - tH * 0.6); ctx.strokeStyle = "#b12033"; ctx.setLineDash([4, 2]); ctx.stroke(); ctx.setLineDash([]); }
}

function showHelp(p) {
    const bubble = document.getElementById('helpBubble'); if (!bubble) return;
    const g = { 'maxH': "Hauteur totale de la règle.", 'zero': "Volume mort sous le 0 cm.", 'coef': "HL par cm.", 'hBreak': "Hauteur transition.", 'vBreak': "Volume transition.", 'coefBas': "Vol/cm bas.", 'coefHaut': "Vol/cm haut." };
    bubble.innerText = g[p] || ""; bubble.style.display = 'block';
}

function saveTankSettings() {
    const n = parseInt(document.getElementById('setTankNum').value); if (!n) return alert("Numéro requis");
    const dName = document.getElementById('setTankName').value || ("C"+n);
    const tank = { n, displayName: dName, capacity: parseFloat(document.getElementById('setTankCap').value), type: currentModalType, maxH: parseFloat(document.getElementById('setTankMaxH').value), zero: parseFloat(document.getElementById('setTankZero').value) };
    if (currentModalType === 'linear') tank.coef = parseFloat(document.getElementById('setTankCoef').value);
    else { tank.hBreak = parseFloat(document.getElementById('setTankHBreak').value); tank.vBreak = parseFloat(document.getElementById('setTankVBreak').value); tank.coefBas = parseFloat(document.getElementById('setTankCoefBas').value); tank.coefHaut = parseFloat(document.getElementById('setTankCoefHaut').value); }
    tankSettings = tankSettings.filter(t => t.n !== n); tankSettings.push(tank); localStorage.setItem('biston_tank_settings', JSON.stringify(tankSettings)); 
    
    // Rafraîchissement immédiat de toutes les interfaces dépendantes
    renderSettingsGrid(); 
    refreshAllSelectors();
    document.getElementById('tankModal').classList.remove('active');
}

function refreshAllSelectors() {
    // 1. Mise à jour de la liste SO2 en conservant la sélection
    const so2Select = document.getElementById("numCuve");
    if (so2Select) {
        const currentVal = so2Select.value;
        so2Select.innerHTML = getTankOptionsHtml(currentVal);
    }

    // 2. Mise à jour des sélecteurs d'origine
    const nbOrig = parseInt(document.getElementById("nbOrig").value) || 0;
    for (let i = 1; i <= nbOrig; i++) {
        const sel = document.getElementById(`origNum${i}`);
        if (sel) {
            const currentVal = sel.value;
            sel.innerHTML = getTankOptionsHtml(currentVal);
        }
    }

    // 3. Mise à jour des sélecteurs de destination
    const nbDest = parseInt(document.getElementById("nbDest").value) || 0;
    for (let i = 1; i <= nbDest; i++) {
        const sel = document.getElementById(`destNum${i}`);
        if (sel) {
            const currentVal = sel.value;
            sel.innerHTML = getTankOptionsHtml(currentVal);
        }
    }
}

function deleteTank(n) { if (confirm("Supprimer la cuve " + n + " ?")) { tankSettings = tankSettings.filter(t => t.n !== n); localStorage.setItem('biston_tank_settings', JSON.stringify(tankSettings)); renderSettingsGrid(); } }

function closeTankModal() { document.getElementById('tankModal').classList.remove('active'); }

// --- 9. MAINTENANCE ---

function exportConfig() { const data = { domain: domainSettings, tanks: tankSettings }; const blob = new Blob([JSON.stringify(data)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `biston_config.json`; a.click(); }
function importConfig(ev) {
    const file = ev.target.files[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = function(e) {
        const data = JSON.parse(e.target.result);
        if (data.domain) domainSettings = data.domain;
        if (data.tanks) tankSettings = data.tanks.map(t => ({ ...t, displayName: t.displayName || ("C"+t.n) }));
        localStorage.setItem('biston_domain_settings', JSON.stringify(domainSettings));
        localStorage.setItem('biston_tank_settings', JSON.stringify(tankSettings));
        updateUIIdentity(); renderSettingsGrid(); alert("Import réussi");
    };
    reader.readAsText(file);
}
function resetToFactoryDefaults() {
    if (confirm("Réinitialiser tout ?")) {
        localStorage.clear(); domainSettings = { name: DEFAULT_DOMAIN_NAME, logo: null }; tankSettings = []; initSettings(); alert("Restauration terminée");
    }
}

// --- 10. PARTAGE ET PDF ---

function shareResults() {
    const name = domainSettings.name; const text = document.getElementById("result").innerText;
    if (!text) return alert("Calculez d'abord.");
    navigator.clipboard.writeText(name + "\n" + text).then(() => alert("Copié !"));
}

function exportPDF() { 
    const lotInput = document.getElementById("lotName"); 
    if (lotInput && !lotInput.value) { const n = prompt("Nom du lot ?"); if (!n) return; lotInput.value = n; renderResult(); } 
    window.print(); 
}

function sauvegarderLot() {
    const lotInput = document.getElementById("lotName"); if (lotInput && !lotInput.value) { const n = prompt("Nom du lot ?"); if (!n) return; lotInput.value = n; }
    const valName = lotInput ? lotInput.value : "Assemblage";
    const data = { name: valName, domain: domainSettings.name, date: new Date().toISOString(), origines: currentOrigines, destinations: currentDestinations, tampon: currentTampon, surplus: currentSurplus };
    const saves = JSON.parse(localStorage.getItem('biston_saves') || '[]'); saves.unshift(data); localStorage.setItem('biston_saves', JSON.stringify(saves.slice(0, 20))); alert("Sauvegardé.");
}

document.addEventListener('DOMContentLoaded', () => {
    initSettings();
    genererOrigines();
    genererDestinations();
    calculerToutSO2();

    // Enregistrement du Service Worker pour la PWA
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(err => console.log('SW failed', err));
        });
    }
});

// --- 12. CALCULATRICE ---

let calcExpression = ""; // Expression complète (ex: "2.25*4+10")
let calcCurrentValue = "0"; // Valeur en cours de saisie
let calcHasResult = false; // Indique si le dernier appui était '='

function calcAction(val) {
    if (val === 'CLS') {
        calcExpression = "";
        calcCurrentValue = "0";
        calcHasResult = false;
    } else if (val === '=') {
        if (calcExpression === "" && calcCurrentValue === "0") return;
        
        try {
            // On complète l'expression avec la valeur actuelle si nécessaire
            let cleanCurrent = calcCurrentValue === "0" ? "" : calcCurrentValue;
            let finalExpr = calcExpression + cleanCurrent;
            
            // Si l'expression est vide ou finit par un opérateur, on ne fait rien
            if (finalExpr === "" || ['+', '-', '*', '/'].includes(finalExpr.slice(-1))) {
                return;
            }
            
            // Calcul avec priorité mathématique
            let result = new Function('return ' + finalExpr)();
            
            if (!isFinite(result)) throw new Error();
            
            // Formatage propre du résultat
            let formattedResult = Number(Math.round(result + 'e8') + 'e-8').toString();
            
            // Affichage complet : expression = résultat
            calcExpression = finalExpr.replace(/\*/g, "×").replace(/\//g, "÷").replace(/\./g, ",") + " = ";
            calcCurrentValue = formattedResult;
            calcHasResult = true;
        } catch (e) {
            calcCurrentValue = "Erreur";
            calcExpression = "";
            calcHasResult = true;
        }
    } else if (val === ',') {
        if (calcHasResult) {
            calcCurrentValue = "0.";
            calcExpression = "";
            calcHasResult = false;
        } else if (!calcCurrentValue.includes('.')) {
            // Si on commence par une virgule
            if (calcCurrentValue === "" || calcCurrentValue === "0") {
                calcCurrentValue = "0.";
            } else {
                calcCurrentValue += ".";
            }
        }
    } else if (['+', '-', '*', '/'].includes(val)) {
        if (calcHasResult) {
            // Continuer à partir du résultat précédent
            calcExpression = calcCurrentValue + val;
            calcCurrentValue = "0";
            calcHasResult = false;
        } else {
            // On ajoute la valeur actuelle à l'expression
            if (calcCurrentValue !== "0" && calcCurrentValue !== "") {
                calcExpression += calcCurrentValue + val;
                calcCurrentValue = "0";
            } else if (calcExpression !== "") {
                // Changer l'opérateur si on vient d'en taper un
                const lastChar = calcExpression.slice(-1);
                if (['+', '-', '*', '/'].includes(lastChar)) {
                    calcExpression = calcExpression.slice(0, -1) + val;
                }
            } else if (val === '-') {
                calcCurrentValue = "-";
            }
        }
    } else {
        // Chiffres 0-9
        if (calcHasResult) {
            calcCurrentValue = val;
            calcExpression = "";
            calcHasResult = false;
        } else {
            if (calcCurrentValue === "0") {
                calcCurrentValue = val;
            } else {
                calcCurrentValue += val;
            }
        }
    }
    updateCalcDisplay();
}

function updateCalcDisplay() {
    const historyEl = document.getElementById("calcHistory");
    const currentEl = document.getElementById("calcCurrent");
    
    if (historyEl && currentEl) {
        // L'expression visuelle est déjà formatée dans calcExpression quand on appuie sur "="
        // Sinon on la formate à la volée
        let visualExpression = calcExpression;
        if (!calcHasResult) {
            visualExpression = calcExpression.replace(/\*/g, "×").replace(/\//g, "÷").replace(/\./g, ",");
        }
        
        historyEl.innerText = visualExpression;
        currentEl.innerText = calcCurrentValue.replace(/\./g, ",");
    }
}
