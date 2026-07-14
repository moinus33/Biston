/**
 * Logique de l'onglet Réglages - Aide et Validations
 */

const PEDAGOGICAL_GUIDE = {
    'displayName': {
        title: "Nom affiché",
        text: "Le nom qui apparaîtra dans les menus et les tableaux (ex: 'Cuve Inox 1')."
    },
    'capacity': {
        title: "Capacité",
        text: "Volume total maximal de vin que peut contenir la cuve (en hectolitres)."
    },
    'maxH': {
        title: "Hauteur totale",
        text: "Distance entre le fond de la cuve et le haut de la règle de mesure (en cm)."
    },
    'zero': {
        title: "Volume sous zéro",
        text: "Quantité de vin déjà présente dans la cuve lorsque la règle affiche 0 cm."
    },
    'hBreak': {
        title: "Hauteur de transition",
        text: "Niveau précis où la cuve change de forme (fin de la partie droite, début du cône)."
    },
    'vBreak': {
        title: "Volume à la transition",
        text: "Quantité totale de vin présente exactement au niveau de la transition."
    },
    'coef': {
        title: "Volume par centimètre",
        text: "Quantité de vin ajoutée pour chaque centimètre supplémentaire sur la règle."
    },
    'coefBas': {
        title: "Remplissage partie basse",
        text: "Vitesse de remplissage dans la partie large (cylindrique) de la cuve."
    },
    'coefHaut': {
        title: "Remplissage partie haute",
        text: "Vitesse de remplissage dans la partie rétrécie (cône) de la cuve."
    }
};

function showPedagogicalHelp(key, event) {
    const guide = PEDAGOGICAL_GUIDE[key];
    if (!guide) return;
    
    // Fermer les autres bulles si elles sont ouvertes
    const existingBubbles = document.querySelectorAll('.dynamic-info-bubble');
    existingBubbles.forEach(b => b.remove());

    const bubble = document.createElement('div');
    bubble.className = 'info-bubble dynamic-info-bubble';
    bubble.innerHTML = `<strong>${guide.title}</strong>${guide.text}`;
    
    // Insérer la bulle après le parent du déclencheur (le container du champ)
    const trigger = event.currentTarget;
    const parentRow = trigger.closest('.parameter-row') || trigger.closest('.config-block');
    
    if (parentRow) {
        parentRow.appendChild(bubble);
    }

    // Empêcher la propagation pour ne pas fermer immédiatement la bulle
    event.stopPropagation();
    
    // Fermer au clic ailleurs
    const closeHandler = () => {
        bubble.remove();
        document.removeEventListener('click', closeHandler);
    };
    setTimeout(() => document.addEventListener('click', closeHandler), 10);
}

function verifierGeometrieCuve(tank) {
    const errors = [];

    // 1. Paramètres Généraux
    if (!tank.displayName || tank.displayName.trim() === "") errors.push("Le nom de la cuve est requis.");
    if (tank.capacity <= 0) errors.push("La capacité doit être > 0.");
    if (tank.maxH <= 0) errors.push("La hauteur totale doit être > 0.");
    if (tank.zero < 0) errors.push("Le volume mort ne peut pas être négatif.");
    if (tank.zero >= tank.capacity) errors.push("Le volume mort doit être inférieur à la capacité.");

    // 2. Paramètres Spécifiques
    if (tank.type === 'conic') {
        if (tank.coefBas <= 0) errors.push("Le coefficient bas doit être > 0.");
        if (tank.hBreak < 0 || tank.hBreak >= tank.maxH) errors.push("H transition doit être entre 0 et H totale.");
        
        // Validation du Volume à Transition (calculé ou saisi)
        // Note: Dans notre logique actuelle, vBreak est calculé à partir de coefBas et hBreak
        if (tank.vBreak <= tank.zero) errors.push("Le volume à transition est trop faible (vérifiez coef bas/H break).");
        if (tank.vBreak >= tank.capacity) errors.push("Le volume à transition dépasse la capacité (vérifiez coef bas/H break).");

        // Calcul du volume total théorique pour vérification
        const hCone = tank.maxH - tank.hBreak;
        const volCylindre = tank.vBreak - tank.zero;
        const volCone = tank.capacity - tank.vBreak;

        if (volCone <= 0) errors.push("Le volume de la partie conique doit être positif.");
        
    } else {
        // Linéaire
        if (tank.coef <= 0) errors.push("Le coefficient Vol/cm doit être > 0.");
        
        // Vérification cohérence Capacité / Coefficient
        const volTheoriqueTotal = tank.zero + (tank.maxH * tank.coef);
        const tolerance = tank.capacity * 0.05; // 5% de tolérance
        if (Math.abs(volTheoriqueTotal - tank.capacity) > tolerance) {
            errors.push(`Incohérence : À ${tank.maxH}cm, le volume serait de ${volTheoriqueTotal.toFixed(1)}hl (attendu: ${tank.capacity}hl).`);
        }
    }

    if (errors.length > 0) {
        return { valide: false, niveau: "error", message: "⚠️ " + errors.join(" | ") };
    }

    return { valide: true, niveau: "ok", message: "✓ Géométrie cohérente" };
}

function updateValidationUI() {
    const statusEl = document.getElementById('validationStatus');
    const saveBtn = document.getElementById('saveTankBtn');
    if (!statusEl || !saveBtn) return;

    // Récupération des valeurs actuelles (Lecture seule du DOM pour ne pas modifier l'objet réel)
    const tank = {
        displayName: document.getElementById('setTankName').value,
        capacity: parseFloat(document.getElementById('setTankCap').value) || 0,
        maxH: parseFloat(document.getElementById('setTankMaxH').value) || 0,
        zero: parseFloat(document.getElementById('setTankZero').value) || 0,
        type: currentModalType
    };

    if (currentModalType === 'conic') {
        tank.coefBas = parseFloat(document.getElementById('setTankCoefBas').value) || 0;
        tank.hBreak = parseFloat(document.getElementById('setTankHBreak').value) || 0;
        // On simule le calcul de vBreak pour la validation
        tank.vBreak = tank.zero + (tank.hBreak * tank.coefBas);
    } else {
        tank.coef = parseFloat(document.getElementById('setTankCoef').value) || 0;
    }

    const check = verifierGeometrieCuve(tank);
    
    statusEl.style.display = 'block';
    statusEl.innerText = check.message;
    
    // Mise à jour visuelle du bandeau
    statusEl.style.borderRadius = '8px';
    statusEl.style.padding = '10px';
    statusEl.style.fontSize = '0.85rem';
    statusEl.style.border = '1px solid';

    if (!check.valide) {
        statusEl.style.background = 'rgba(215, 59, 64, 0.15)';
        statusEl.style.borderColor = 'var(--danger)';
        statusEl.style.color = '#ff6b6b';
        saveBtn.disabled = true;
        saveBtn.style.opacity = '0.5';
    } else {
        statusEl.style.background = 'rgba(40, 167, 69, 0.15)';
        statusEl.style.borderColor = '#28a745';
        statusEl.style.color = '#71d48d';
        saveBtn.disabled = false;
        saveBtn.style.opacity = '1';
    }
}

function updateLiveIllustration() {
    const canvas = document.getElementById('tankIllustration');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const type = currentModalType;
    const cap = parseFloat(document.getElementById('setTankCap').value) || 120;
    const maxH = parseFloat(document.getElementById('setTankMaxH').value) || 300;
    const hBreak = parseFloat(document.getElementById('setTankHBreak').value) || 200;
    
    // Proportions
    const tankW = 60;
    const tankH = 80;
    const x = w/2 - tankW/2;
    const y = h - 20;
    const eH = 8;

    // 1. Dessin de la structure (Gris inox)
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1;
    
    if (type === 'linear') {
        // Cylindre simple
        ctx.beginPath();
        ctx.ellipse(x + tankW/2, y - tankH, tankW/2, eH, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(x, y - tankH, tankW, tankH);
    } else {
        // Cylindro-conique
        const breakY = y - (hBreak / maxH) * tankH;
        // Partie haute (cône)
        ctx.beginPath();
        ctx.moveTo(x + 10, y - tankH);
        ctx.lineTo(x + tankW - 10, y - tankH);
        ctx.lineTo(x + tankW, breakY);
        ctx.lineTo(x, breakY);
        ctx.closePath();
        ctx.stroke();
        // Partie basse (cylindre)
        ctx.strokeRect(x, breakY, tankW, y - breakY);
        
        // Ligne de transition
        ctx.beginPath();
        ctx.setLineDash([2, 2]);
        ctx.moveTo(x - 10, breakY);
        ctx.lineTo(x + tankW + 10, breakY);
        ctx.strokeStyle = "#b12033";
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#b12033";
        ctx.font = "8px sans-serif";
        ctx.fillText("TRANSITION", x + tankW + 12, breakY + 3);
    }

    // Légendes Hauteur
    ctx.strokeStyle = "#63b3ff";
    ctx.beginPath();
    ctx.moveTo(x - 15, y);
    ctx.lineTo(x - 15, y - tankH);
    ctx.stroke();
    ctx.fillStyle = "#63b3ff";
    ctx.fillText("H. TOTALE", x - 60, y - tankH/2);
}

// Attacher les événements de mise à jour en temps réel sur les inputs de la modale
function attachLiveValidation() {
    const inputs = ['setTankCap', 'setTankMaxH', 'setTankZero', 'setTankCoef', 'setTankHBreak', 'setTankCoefBas'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.oninput = () => {
                updateModalIllustration(); 
                updateLiveIllustration();
                updateValidationUI();
            };
        }
    });
}
