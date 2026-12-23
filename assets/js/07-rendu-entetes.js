"use strict";
/* ==============================================================
   RENDER · Main content
============================================================== */
/* ==============================================================
   TRADUCTION DES EN-TETES DE VUE
   Le dictionnaire I18N couvre l'ossature : barre laterale, barre
   d'outils, libelles de navigation. Le contenu analytique des
   soixante-dix pages est ecrit en francais dans le corps de chaque
   vue et ne passe pas par lui. En anglais comme en arabe, le titre
   et le surtitre de page restaient donc en francais, ce qui est la
   premiere chose que lit un visiteur.
   Cette table les porte, appliquee au rendu et non vue par vue,
   pour qu'aucune des soixante-dix fonctions n'ait a etre reecrite.
   Le corps des pages reste en francais et l'ecran le dit.
============================================================== */
const VUE_TITRES = {
  "cousp-sitrep":   { en: "Cholera outbreak · situation report", ar: "وباء الكوليرا · تقرير الوضع" },
  "cousp-alert":    { en: "Active cholera clusters", ar: "بؤر الكوليرا النشطة" },
  "cousp-surv":     { en: "Cholera response", ar: "الاستجابة للكوليرا" },
  "cousp-deepdive": { en: "In-depth analysis of the episode", ar: "تحليل معمّق للحدث الوبائي" },
  "vacc-apercu":    { en: "Programme overview", ar: "نظرة عامة على البرنامج" },
  "vacc-deepdive":  { en: "Where immunisation is lost, and why", ar: "أين يُفقد التطعيم ولماذا" },
  "vacc-couv":      { en: "Immunisation coverage · provincial map", ar: "التغطية التطعيمية · خريطة المقاطعات" },
  "vacc-zd":        { en: "Zero-dose · where immunisation does not reach the child", ar: "الأطفال بلا جرعة · حيث لا يصل التطعيم" },
  "vacc-surv":      { en: "Vaccine-preventable diseases", ar: "الأمراض التي يمكن الوقاية منها باللقاح" },
  "vacc-intrants":  { en: "Vaccines and supplies", ar: "اللقاحات والمستلزمات" },
  "vacc-cold":      { en: "Cold chain functionality", ar: "أداء سلسلة التبريد" },
  "vacc-super":     { en: "What sustains coverage between campaigns", ar: "ما يحافظ على التغطية بين الحملات" },
  "vacc-sup-effet": { en: "Supervision of health centres", ar: "الإشراف على المراكز الصحية" },
  "vacc-coord":     { en: "Coordination bodies and partner commitments", ar: "هيئات التنسيق والتزامات الشركاء" },
  "vacc-palu":      { en: "Malaria vaccine · scale-up", ar: "لقاح الملاريا · التوسع في التطبيق" },
  "vacc-pda":       { en: "MoA · Memorandum of Agreement (Immunisation)", ar: "مذكرة الاتفاق · مكوّن التطعيم" },
  "dsr-explo":      { en: "Indicator explorer", ar: "مستكشف المؤشرات" },
  "dsr-deepdive":   { en: "Where the continuum of care breaks", ar: "أين تنقطع سلسلة الرعاية" },
  "dsr-mat":        { en: "Maternal health · continuum of care", ar: "صحة الأم · سلسلة الرعاية" },
  "dsr-neonat":     { en: "Newborn health", ar: "صحة المواليد" },
  "dsr-sraj":       { en: "Adolescent health", ar: "صحة المراهقين" },
  "dsr-pf":         { en: "Family planning", ar: "تنظيم الأسرة" },
  "dsr-stock":      { en: "Reproductive health commodity stocks", ar: "مخزون منتجات الصحة الإنجابية" },
  "dsr-com":        { en: "Community health worker activity", ar: "نشاط العاملين الصحيين المجتمعيين" },
  "prog-palu":      { en: "Malaria · provincial map", ar: "الملاريا · خريطة المقاطعات" },
  "prog-nut":       { en: "Nutrition · provincial map", ar: "التغذية · خريطة المقاطعات" },
  "prog-vih":       { en: "HIV · provincial map", ar: "فيروس نقص المناعة · خريطة المقاطعات" },
  "prog-soins":     { en: "Curative care · provincial map", ar: "الرعاية العلاجية · خريطة المقاطعات" },
  "prog-recouv":    { en: "Cost recovery · provincial map", ar: "استرداد التكاليف · خريطة المقاطعات" },
  "prog-tb":        { en: "Detection, treatment and co-infection", ar: "الكشف والعلاج والعدوى المشتركة" },
  "rh-apercu":      { en: "What the health system has to work with", ar: "ما يتوفر للنظام الصحي" },
  "rh-repart":      { en: "Where the resource is missing", ar: "أين ينقص المورد البشري" },
  "rh-statut":      { en: "What rests outside the State budget", ar: "ما يقوم خارج ميزانية الدولة" },
  "rh-form":        { en: "Who is coming, and for which programme", ar: "من سيلتحق ولأي برنامج" },
  "rh-metier":      { en: "The staff behind each service", ar: "الكوادر خلف كل خدمة" },
  "rh-service":     { en: "What the resource changes", ar: "ما الذي يغيّره المورد البشري" },
  "diem-apercu":    { en: "State of the facility stock", ar: "حالة المنشآت الصحية" },
  "diem-prov":      { en: "State of the facility stock by province", ar: "حالة المنشآت حسب المقاطعة" },
  "diem-equip":     { en: "Equipment and mobility", ar: "التجهيزات ووسائل التنقل" },
  "diem-fonct":     { en: "Service functionality in district hospitals", ar: "أداء خدمات مستشفيات المقاطعات" },
  "diem-dd":        { en: "What the state of the facilities requires", ar: "ما تستوجبه حالة المنشآت" },
  "dpml-dispo":     { en: "End-of-month medicine stocks", ar: "مخزون الأدوية في نهاية الشهر" },
  "dpml-rupt":      { en: "Facilities in stock-out", ar: "المنشآت التي نفد مخزونها" },
  "dpml-perim":     { en: "Expired and near-expiry products", ar: "المنتجات المنتهية والقريبة من الانتهاء" },
  "dpsis-comp":     { en: "Reporting completeness and timeliness", ar: "اكتمال التبليغ وتوقيته" },
  "dpsis-explo":    { en: "Reporting explorer", ar: "مستكشف التبليغ" },
  "dpsis-qual":     { en: "Data quality alert centre", ar: "مركز بلاغات جودة البيانات" },
  "dpsis-pev-qual": { en: "What the data says about how it is produced", ar: "ما تكشفه البيانات عن طريقة إنتاجها" },
  "dpsis-dsr-qual": { en: "Half the reproductive health indicators cannot be steered as they stand", ar: "نصف مؤشرات الصحة الإنجابية غير قابلة للتوجيه بحالتها الراهنة" },
  "dpsis-carte":    { en: "National registry of health facilities", ar: "السجل الوطني للمنشآت الصحية" },
  "drh-vacance":    { en: "Vacant posts by category", ar: "الوظائف الشاغرة حسب الفئة" },
  "drh-effectifs":  { en: "Health workforce numbers", ar: "أعداد الكوادر الصحية" },
  "explor-comp":    { en: "Province comparator", ar: "أداة مقارنة المقاطعات" },
  "explor-alert":   { en: "Register of active alerts", ar: "سجل الإنذارات النشطة" },
  "explor-rech":    { en: "Cross-cutting search", ar: "بحث شامل" },
  "explor-dd":      { en: "What alerts and gaps say together", ar: "ما تقوله الإنذارات والفجوات مجتمعة" },
  "explor-mdo":     { en: "Provincial distribution of notifiable diseases", ar: "التوزيع الإقليمي للأمراض الخاضعة للترصد" },
  "fonc-vue":       { en: "What makes a programme work", ar: "ما الذي يجعل البرنامج يعمل" },
  "fonc-carte":     { en: "Where functionality can be established", ar: "أين يمكن إثبات الأداء" },
  "fonc-suivi":     { en: "How long the question has been under review", ar: "منذ متى والمسألة قيد الدراسة" },
  "fonc-dd":        { en: "What is missing, and who to ask for it", ar: "ما هو الناقص ومن يُطلب منه" },
  "cadre-suivi":    { en: "Indicators retained by directorate", ar: "المؤشرات المعتمدة حسب الإدارة" },
  "vacc-scenario":  { en: "What each decision would produce", ar: "ما الذي سينتج عن كل قرار" },
  "inference":      { en: "Six decision questions, six tests", ar: "ستة أسئلة قرار وستة اختبارات" },
  "econometrie":    { en: "What the series support as a conclusion", ar: "ما تدعمه السلاسل الزمنية من استنتاج" },
  "simu-dd":        { en: "Which targets can be met, and by whom", ar: "أي الأهداف يمكن بلوغها ومن يبلغها" },
  "sao-league":     { en: "Sao Health Challenge", ar: "تحدي ساو الصحي" },
  "diem-cdf":       { en: "What keeps the temperature, and where", ar: "ما الذي يحفظ درجة الحرارة وأين" },
  "diem-cdf-renouv": { en: "What will need replacing, and when", ar: "ما الذي سيلزم استبداله ومتى" },
  "rh-qualif":      { en: "Which profession behind each staff member", ar: "أي مهنة خلف كل موظف" },
  "c10-traj":       { en: "172 health facilities, four years delivered", ar: "172 منشأة صحية · أربع سنوات مُنجزة" },
  "c10-compo":      { en: "What the 172 facilities comprise", ar: "ما تتكوّن منه المنشآت الـ172" },
  "c10-moyens":     { en: "A health centre without staff is a building", ar: "مركز صحي بلا كادر هو مجرّد مبنى" }
};

/* Surtitres : ils nomment la direction ou le domaine, et se repetent
   d'une page a l'autre. La table est donc indexee sur le libelle. */
const VUE_SURTITRES = {
  "Rapport de situation · COUSP": { en: "Situation report · PHEOC", ar: "تقرير الوضع · مركز عمليات الطوارئ" },
  "Foyers actifs · COUSP": { en: "Active clusters · PHEOC", ar: "البؤر النشطة · مركز عمليات الطوارئ" },
  "Riposte au choléra · COUSP": { en: "Cholera response · PHEOC", ar: "الاستجابة للكوليرا · مركز عمليات الطوارئ" },
  "Analyse approfondie · COUSP": { en: "In-depth analysis · PHEOC", ar: "تحليل معمّق · مركز عمليات الطوارئ" },
  "Programme Élargi de Vaccination · DLMVSE": { en: "Expanded Programme on Immunisation · DLMVSE", ar: "البرنامج الموسع للتحصين · إدارة مكافحة الأمراض" },
  "Programme Élargi de Vaccination · DLMVSE et DGPML": { en: "Expanded Programme on Immunisation · DLMVSE and DGPML", ar: "البرنامج الموسع للتحصين · إدارة مكافحة الأمراض والصيدلة" },
  "Équité vaccinale · enfants non atteints": { en: "Immunisation equity · children not reached", ar: "الإنصاف في التطعيم · أطفال لم يُبلغوا" },
  "Surveillance des MEV · IDS": { en: "VPD surveillance · IDSR", ar: "ترصد الأمراض التي يمكن الوقاية منها باللقاح" },
  "Chaîne du froid · DLMVSE": { en: "Cold chain · DLMVSE", ar: "سلسلة التبريد · إدارة مكافحة الأمراض" },
  "Programme Élargi de Vaccination · grille de supervision": { en: "Expanded Programme on Immunisation · supervision checklist", ar: "البرنامج الموسع للتحصين · استمارة الإشراف" },
  "Coordination · PEV": { en: "Coordination · EPI", ar: "التنسيق · البرنامج الموسع للتحصين" },
  "Vaccin antipaludique · R21 / RTS,S": { en: "Malaria vaccine · R21 / RTS,S", ar: "لقاح الملاريا · R21 / RTS,S" },
  "Sous-composante Immunisation · PDA": { en: "Immunisation sub-component · MoA", ar: "مكوّن التطعيم · مذكرة الاتفاق" },
  "Santé de la reproduction · DSR": { en: "Reproductive health · DSR", ar: "الصحة الإنجابية · إدارة الصحة الإنجابية" },
  "Direction de la Santé de la Reproduction · DSR": { en: "Directorate of Reproductive Health · DSR", ar: "إدارة الصحة الإنجابية" },
  "Santé maternelle · DSR": { en: "Maternal health · DSR", ar: "صحة الأم · إدارة الصحة الإنجابية" },
  "Santé néonatale · DSR": { en: "Newborn health · DSR", ar: "صحة المواليد · إدارة الصحة الإنجابية" },
  "Santé des adolescents et des jeunes · DSR": { en: "Adolescent and youth health · DSR", ar: "صحة المراهقين والشباب · إدارة الصحة الإنجابية" },
  "Planification familiale · DSR": { en: "Family planning · DSR", ar: "تنظيم الأسرة · إدارة الصحة الإنجابية" },
  "Stocks SR · DSR": { en: "RH commodity stocks · DSR", ar: "مخزون الصحة الإنجابية" },
  "Santé communautaire · DSR": { en: "Community health · DSR", ar: "الصحة المجتمعية · إدارة الصحة الإنجابية" },
  "Programme National de Lutte contre le Paludisme": { en: "National Malaria Control Programme", ar: "البرنامج الوطني لمكافحة الملاريا" },
  "Direction de la Nutrition": { en: "Directorate of Nutrition", ar: "إدارة التغذية" },
  "Programme Sectoriel de Lutte contre le Sida": { en: "National AIDS Control Programme", ar: "البرنامج القطاعي لمكافحة الإيدز" },
  "Soins curatifs · DHIS2": { en: "Curative care · DHIS2", ar: "الرعاية العلاجية · DHIS2" },
  "Recouvrement des coûts · DHIS2": { en: "Cost recovery · DHIS2", ar: "استرداد التكاليف · DHIS2" },
  "PNLT · Tuberculose": { en: "NTP · Tuberculosis", ar: "البرنامج الوطني لمكافحة السل" },
  "Ressources humaines · DRH": { en: "Human resources · DRH", ar: "الموارد البشرية · إدارة الموارد البشرية" },
  "Ressources humaines · allocation": { en: "Human resources · allocation", ar: "الموارد البشرية · التوزيع" },
  "Ressources humaines · continuité": { en: "Human resources · continuity", ar: "الموارد البشرية · الاستمرارية" },
  "Ressources humaines · formation": { en: "Human resources · training", ar: "الموارد البشرية · التكوين" },
  "Ressources humaines · services": { en: "Human resources · services", ar: "الموارد البشرية · الخدمات" },
  "Ressources humaines · effet sur le service": { en: "Human resources · effect on service", ar: "الموارد البشرية · الأثر على الخدمة" },
  "Direction des Infrastructures, des Équipements et de la Maintenance · DIEM": { en: "Directorate of Infrastructure, Equipment and Maintenance · DIEM", ar: "إدارة المنشآت والتجهيزات والصيانة" },
  "Infrastructures sanitaires · DIEM": { en: "Health infrastructure · DIEM", ar: "المنشآت الصحية · إدارة المنشآت" },
  "Analyse approfondie · Infrastructures": { en: "In-depth analysis · Infrastructure", ar: "تحليل معمّق · المنشآت" },
  "Logistique · DGPML": { en: "Supply chain · DGPML", ar: "اللوجستيك · إدارة الصيدلة" },
  "Ruptures de stock · DGPML": { en: "Stock-outs · DGPML", ar: "نفاد المخزون · إدارة الصيدلة" },
  "DGPML · Gestion des péremptions": { en: "DGPML · Expiry management", ar: "إدارة الصيدلة · تدبير الصلاحية" },
  "Rapportage de routine · DPSIS": { en: "Routine reporting · DPSIS", ar: "التبليغ الروتيني · إدارة نظم المعلومات" },
  "Qualité des données · DPSIS": { en: "Data quality · DPSIS", ar: "جودة البيانات · إدارة نظم المعلومات" },
  "Accompagnement des directions · CID": { en: "Support to directorates · CID", ar: "مواكبة الإدارات · مركز ذكاء البيانات" },
  "Carte sanitaire · DPSIS": { en: "Health facility map · DPSIS", ar: "الخريطة الصحية · إدارة نظم المعلومات" },
  "Postes vacants · DRH": { en: "Vacant posts · DRH", ar: "الوظائف الشاغرة · إدارة الموارد البشرية" },
  "Ressources Humaines · DRH": { en: "Human Resources · DRH", ar: "الموارد البشرية · إدارة الموارد البشرية" },
  "Vue en cours d'instrumentation": { en: "View still being instrumented", ar: "شاشة قيد التجهيز" },
  "Explorateur · CID": { en: "Explorer · CID", ar: "المستكشف · مركز ذكاء البيانات" },
  "Alertes · CID": { en: "Alerts · CID", ar: "الإنذارات · مركز ذكاء البيانات" },
  "Recherche · CID": { en: "Search · CID", ar: "البحث · مركز ذكاء البيانات" },
  "Analyse approfondie · Explorateur": { en: "In-depth analysis · Explorer", ar: "تحليل معمّق · المستكشف" },
  "Surveillance intégrée · CID": { en: "Integrated surveillance · CID", ar: "الترصد المتكامل · مركز ذكاء البيانات" },
  "Fonctionnalité · UPS-Santé": { en: "Functionality · UPS-Santé", ar: "الأداء · وحدة تسريع الأداء" },
  "Fonctionnalité · lecture provinciale": { en: "Functionality · provincial reading", ar: "الأداء · القراءة الإقليمية" },
  "Fonctionnalité · suivi": { en: "Functionality · follow-up", ar: "الأداء · المتابعة" },
  "Analyse approfondie · Fonctionnalité": { en: "In-depth analysis · Functionality", ar: "تحليل معمّق · الأداء" },
  "Cadre d'indicateurs · UPS-Santé": { en: "Indicator framework · UPS-Santé", ar: "إطار المؤشرات · وحدة تسريع الأداء" },
  "Aide à la décision · UPS-Santé": { en: "Decision support · UPS-Santé", ar: "دعم القرار · وحدة تسريع الأداء" },
  "Méthodes quantitatives · UPS-Santé": { en: "Quantitative methods · UPS-Santé", ar: "الأساليب الكمية · وحدة تسريع الأداء" },
  "Analyse approfondie · Simulation": { en: "In-depth analysis · Simulation", ar: "تحليل معمّق · المحاكاة" },
  "Classement de performance": { en: "Performance ranking", ar: "ترتيب الأداء" },
  "Chaîne du froid · DIEM et DLMVSE": { en: "Cold chain · DIEM and DLMVSE", ar: "سلسلة التبريد · إدارة المنشآت وإدارة مكافحة الأمراض" },
  "Chaîne du froid · renouvellement du parc": { en: "Cold chain · fleet renewal", ar: "سلسلة التبريد · تجديد الأسطول" },
  "Ressources humaines · qualifications": { en: "Human resources · qualifications", ar: "الموارد البشرية · المؤهلات" },
  "Infrastructures sanitaires · Chantier 10": { en: "Health infrastructure · Workstream 10", ar: "المنشآت الصحية · الورش العاشر" },
  "Ressources humaines · Chantier 10": { en: "Human resources · Workstream 10", ar: "الموارد البشرية · الورش العاشر" }
};

/* Avertissement porte sur chaque page hors francais : le commentaire
   d'analyse, les intitules de colonne et les notes de bas de figure
   restent en francais. Le dire vaut mieux que le laisser decouvrir. */
const VUE_HERO = {
  "min-overview": {
    titre: { en: "Minister's dashboard", ar: "لوحة قيادة الوزير" },
    kicker: { en: "Delivery Unit · Ministry of Public Health and Prevention",
              ar: "وحدة تسريع الأداء · وزارة الصحة العامة والوقاية" }
  },
  "dsr-apercu": {
    titre: { en: "Programme overview", ar: "نظرة عامة على البرنامج" },
    kicker: { en: "Directorate of Reproductive Health · Ministry of Public Health and Prevention",
              ar: "إدارة الصحة الإنجابية · وزارة الصحة العامة والوقاية" }
  }
};

const VUE_AVIS = {
  en: "Page headings are translated. Analytical commentary, table headers and figure notes remain in French.",
  ar: "عناوين الصفحات مترجمة. أما التعليق التحليلي وعناوين الجداول وملاحظات الرسوم فتبقى بالفرنسية."
};

/* Application au rendu. Une substitution ciblee sur les deux blocs
   d'en-tete evite de reecrire soixante-dix fonctions de vue. */
function cidTraduireEntete(html, subId) {
  const lg = (typeof state !== "undefined" && state.lang) ? state.lang : "fr";
  if (lg === "fr") return html;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const hero = VUE_HERO[subId];
  if (hero) {
    if (hero.titre && hero.titre[lg]) {
      html = html.replace(/(<div class="ck2-hero-titre">)([\s\S]*?)(<\/div>)/,
        (m, a, txt, b) => a + esc(hero.titre[lg]) + b);
    }
    if (hero.kicker && hero.kicker[lg]) {
      html = html.replace(/(<div class="ck2-hero-kicker">)([\s\S]*?)(<\/div>)/,
        (m, a, txt, b) => a + esc(hero.kicker[lg]) + b);
    }
  }
  const tt = VUE_TITRES[subId];
  if (tt && tt[lg]) {
    html = html.replace(/(<div class="ph-title">)([\s\S]*?)(<\/div>)/,
      (m, a, txt, b) => a + esc(tt[lg]) + b);
  }
  html = html.replace(/(<div class="ph-tag">)([\s\S]*?)(<\/div>)/, function (m, a, txt, b) {
    const s = VUE_SURTITRES[txt.trim()];
    return a + (s && s[lg] ? esc(s[lg]) : txt) + b;
  });
  const avis = VUE_AVIS[lg];
  if (avis && html.indexOf("cid-avis-langue") < 0) {
    const bloc = '<div class="cid-avis-langue">' + esc(avis) + '</div>';
    const avant = html;
    html = html.replace(/(<div class="ph-sub">[\s\S]*?<\/div>)/, "$1" + bloc);
    /* Deux pages n'ont pas de chapeau : l'avis se pose alors sous le
       titre, faute de quoi elles seraient les seules a n'en porter aucun. */
    if (html === avant) {
      html = html.replace(/(<div class="ph-title">[\s\S]*?<\/div>)/, "$1" + bloc);
    }
    if (html === avant) {
      html = html.replace(/(<div class="ck2-srcs">[\s\S]*?<\/div>)/, "$1" + bloc);
    }
  }
  return html;
}

/* Onglets internes d'une section. Les familles declarees sur les
   sous-sections servent deja a ranger la barre laterale ; elles servent ici
   a se deplacer sans y remonter, ce qui epargne un aller-retour a chaque
   changement de page a l'interieur d'une meme famille. Une section sans
   famille n'affiche rien. */
function cidRail(progId, subId) {
  const p = (typeof PROGRAMS !== "undefined" ? PROGRAMS : []).filter(x => x.id === progId)[0];
  if (!p || !p.sub) return "";
  const cur = p.sub.filter(s => s.id === subId)[0];
  if (!cur || !cur.g) return "";
  const fams = [];
  p.sub.forEach(s => { if (s.g && fams.indexOf(s.g) < 0) fams.push(s.g); });
  if (fams.length < 2) return "";
  const lib = s => s.i18n_key ? t(s.i18n_key) : s.label;
  const pages = p.sub.filter(s => s.g === cur.g);
  return '<nav class="cid-rail" aria-label="Navigation de section">'
    + '<div class="cid-rail-f">' + fams.map(function (f) {
        const prem = p.sub.filter(s => s.g === f)[0];
        return '<button class="cid-rail-fb' + (f === cur.g ? " on" : "") + '"'
          + ' onclick="selectSub(\'' + progId + '\',\'' + prem.id + '\')">' + f + '</button>';
      }).join("") + '</div>'
    + (pages.length > 1 ? '<div class="cid-rail-s">' + pages.map(function (s) {
        return '<button class="cid-rail-sb' + (s.id === subId ? " on" : "") + '"'
          + ' onclick="selectSub(\'' + progId + '\',\'' + s.id + '\')">' + lib(s) + '</button>';
      }).join("") + '</div>' : "")
    + '</nav>';
}

/* Ecriture francaise des nombres : toute decimale affichee prend la virgule.
   Applique au rendu et a chaque mise a jour partielle d'une vue, sans toucher aux valeurs. */
const DECIMALE_POINT = /(?<![\d.,\/])(\d+)\.(\d+)(?![\d.]|\s*(?:px|csv))/g;
function virgulesDecimales(racine) {
  const marche = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let n = marche.nextNode(); n; n = marche.nextNode()) {
    const p = n.parentElement;
    if (!p || p.closest("script, style, textarea, [contenteditable]")) continue;
    if (n.nodeValue.indexOf(".") < 0) continue;
    const t = n.nodeValue.replace(DECIMALE_POINT, "$1,$2");
    if (t !== n.nodeValue) n.nodeValue = t;
  }
}
(function () {
  const zone = document.getElementById("main");
  if (!zone || typeof MutationObserver !== "function") return;
  new MutationObserver(lots => {
    for (const lot of lots) {
      if (lot.type === "characterData") { if (lot.target.parentElement) virgulesDecimales(lot.target.parentElement); }
      else lot.addedNodes.forEach(n => { if (n.nodeType === 1) virgulesDecimales(n); else if (n.nodeType === 3 && n.parentElement) virgulesDecimales(n.parentElement); });
    }
  }).observe(zone, { childList: true, subtree: true, characterData: true });
})();
function renderMainNoyau() {
  const view = VIEWS[state.sub] || (() => placeholderView(state.sub));
  const v = view(state);
  /* Le rail se glisse en tete du contenu, sous le titre de page. Les vues
     qui portent deja leur propre fil ne le recoivent pas : deux barres de
     navigation superposees se genent. */
  try { v.html = cidTraduireEntete(v.html, state.sub); } catch (e) { console.error("Traduction :", e); }
  try {
    const rail = cidRail(state.program, state.sub);
    if (rail && v.html.indexOf("fn-fil") < 0) {
      const i = v.html.indexOf('<div class="content">');
      if (i >= 0) v.html = v.html.slice(0, i + 21) + rail + v.html.slice(i + 21);
    }
  } catch (e) { console.error("Rail :", e); }
  // If province filter is set, append province name to the breadcrumb
  if (state.provinceFilter) {
    const p = PROVINCES.find(x => x.id === state.provinceFilter);
    if (p && !v.crumbs[v.crumbs.length - 1].includes(p.name)) {
      v.crumbs[v.crumbs.length - 1] = v.crumbs[v.crumbs.length - 1] + ' · ' + p.name;
    }
  }
  document.getElementById("main").innerHTML = `<div class="fade-in" data-vue="${state.sub}">${renderTopbar(v)}${renderProvinceBanner()}${v.html}</div>`;
  // Animate bars
  requestAnimationFrame(() => {
    document.querySelectorAll(".bar-fill[data-w]").forEach(b => {
      const w = b.dataset.w;
      b.style.width = "0%";
      setTimeout(() => { b.style.width = w + "%"; }, 30);
    });
    document.querySelectorAll(".pda-prov-bar-fill[data-w]").forEach(b => {
      const w = b.dataset.w;
      b.style.width = "0%";
      setTimeout(() => { b.style.width = w + "%"; }, 30);
    });
  });
  // Bind pan/zoom/pinch interactions to any newly-rendered SVG maps
  if (typeof setupMapInteractions === "function") setupMapInteractions();
  // Wire scroll-overflow affordance + autoscroll active tab on .pda-tabs
  if (typeof setupScrollableTabs === "function") setupScrollableTabs();
}

function renderProvinceBanner() {
  if (!state.provinceFilter) return '';
  const p = PROVINCES.find(x => x.id === state.provinceFilter);
  if (!p) return '';
  const isPda = PDA_PROVINCES.includes(p.id);
  return `
    <div class="prov-banner ${isPda ? 'pda' : ''}">
      <div class="prov-banner-icon"></div>
      <div class="prov-banner-text">
        <div class="prov-banner-tag">${isPda ? t("prov_banner_pda") : t("prov_banner_default")}</div>
        <div class="prov-banner-name">${p.name}${isPda ? " · " + t("prov_banner_pda_suffix") : ""}</div>
      </div>
      <button class="prov-banner-clear" onclick="setProvinceFilter(null)">${t("prov_banner_clear")}</button>
    </div>
  `;
}

function renderTopbar(v) {
  const modes = [
    {v:"month",   l:t("mode_month")},
    {v:"quarter", l:t("mode_quarter")},
  ];

  const inPdaMode = (state.sub === "vacc-pda");

  const optionProvince = (p) =>
    `<option value="${p.id}" ${state.provinceFilter === p.id ? 'selected' : ''}>${PDA_PROVINCES.includes(p.id) ? "* " : ""}${p.name}</option>`;
  let provinceOptions;
  if (inPdaMode) {
    provinceOptions = `
      <option value="" ${!state.provinceFilter ? 'selected' : ''}>${t("pda_aggregate")}</option>
      ${PDA_PROVINCES.map(pId => optionProvince(PROVINCES.find(x => x.id === pId))).join("")}
    `;
  } else {
    provinceOptions = `
      <option value="" ${!state.provinceFilter ? 'selected' : ''}>${t("national_view")}</option>
      ${PROVINCES.slice().sort((a, b) => a.name.localeCompare(b.name, "fr")).map(optionProvince).join("")}
    `;
  }

  const langs = [
    {v:"fr", l:"FR", full:"Français"},
    {v:"en", l:"EN", full:"English"},
    {v:"ar", l:"AR",  full:"العربية"},
  ];

  // Translate known crumbs (FR keys → i18n key)
  const CRUMB_MAP = {
    "Aperçu ministériel": "prog_min",
    "Tableau de bord 10 KPI": "sub_min_overview",
    "Vaccination · PEV": "prog_vacc",
    "Santé Reproductive": "prog_dsr",
    "Programmes verticaux": "prog_prg",
    "Logistique · Intrants": "prog_log",
    "Ressources Humaines": "prog_rh",
    "Surveillance · COUSP": "prog_cousp",
    "Système d'Information": "prog_dpsis",
    "Vue d'ensemble": "sub_vacc_overview",
    "Couverture vaccinale": "sub_vacc_couv",
    "Zéro-dose": "sub_vacc_zd",
    "Surveillance épidémiologique": "sub_vacc_surv",
    "Surveillance épidémio.": "sub_vacc_surv",
    "Vaccins & intrants": "sub_vacc_intrants",
    "Chaîne du froid": "sub_vacc_cold",
    "Coordination": "sub_vacc_coord",
    "PDA · Protocole d'Accord": "sub_vacc_pda",
    "Planification familiale": "sub_dsr_pf",
    "Santé communautaire": "sub_dsr_com",
    "Santé maternelle": "sub_dsr_mat",
    "Stocks produits SR": "sub_dsr_stocks",
    "Foyers actifs": "sub_cousp_alerts",
    "Riposte au choléra": "sub_cousp_surv",
    "Rapport de situation": "sub_cousp_sitrep",
    "Analyse approfondie": "sub_cousp_dd",
    "Complétude & promptitude": "sub_dpsis_comp",
    "Qualité des données": "sub_dpsis_qual",
    "Couverture & Impact": "sec_a",
    "Surveillance & Urgences": "sec_b",
    "Pilotage & Engagements": "sec_c",
  };
  const trCrumb = (c) => {
    // Try direct match first
    if (CRUMB_MAP[c]) return t(CRUMB_MAP[c]);
    // Otherwise split off any " · ProvinceName" suffix appended by renderMain
    const idx = c.lastIndexOf(" · ");
    if (idx === -1) return c;
    const base = c.substring(0, idx);
    const tail = c.substring(idx + 3);
    const key = CRUMB_MAP[base];
    const translated = key ? t(key) : base;
    return `${translated} · ${tail}`;
  };

  return `
    <div class="topbar">
      <div class="breadcrumb">
        ${v.crumbs.map((c, i) => {
          const isLast = i === v.crumbs.length - 1;
          return `<span class="${isLast ? 'crumb-current' : ''}">${trCrumb(c)}</span>${!isLast ? '<span class="sep">›</span>' : ''}`;
        }).join("")}
      </div>

      <div class="tb-actions">
        <button class="tb-btn${document.body.classList.contains("mural") ? " tb-btn-principal" : ""}" id="btn-mural" onclick="basculerMural()" title="Agrandir la typographie et renforcer les contrastes pour une projection en salle">Mural</button>
        <button class="tb-btn" onclick="ouvrirSeuils()" title="Définir les seuils vert / jaune / orange / rouge">Seuils</button>
        <button class="tb-btn" onclick="ouvrirExportPDF()" title="Exporter en PDF · tout ou partie du tableau de bord">PDF</button>
      </div>
    </div>
  `;
}

function ouvrirSeuils() {
  if (document.querySelector(".seuils-overlay")) return;
  const n = SEUILS.normal, iv = SEUILS.inverse;
  const metriques = Object.keys(SEUILS.par_metrique).sort();
  const lignes = metriques.map(m => {
    const s = SEUILS.par_metrique[m];
    const libelle = (typeof DR !== "undefined" && DR.metriques[m]) ? DR.metriques[m] : "";
    return `<tr class="seuils-ligne" data-metric="${m}">
      <td title="${libelle.replace(/"/g, "&quot;")}"><code>${m}</code></td>
      <td><select data-champ="sens">
        <option value="croissant" ${s.sens !== "decroissant" ? "selected" : ""}>croissant</option>
        <option value="decroissant" ${s.sens === "decroissant" ? "selected" : ""}>décroissant</option>
      </select></td>
      <td><input data-champ="vert" type="number" step="any" value="${s.vert}"></td>
      <td><input data-champ="jaune" type="number" step="any" value="${s.jaune}"></td>
      <td><input data-champ="orange" type="number" step="any" value="${s.orange}"></td>
    </tr>`;
  }).join("");
  const boite = document.createElement("div");
  boite.className = "seuils-overlay";
  boite.innerHTML = `
    <div class="seuils-panel">
      <div class="seuils-titre">Seuils vert / jaune / orange / rouge</div>
      <div class="seuils-note">Les seuils par indicateur ci-dessous sont des valeurs suggérées, modifiables librement ;
      vos réglages restent propres à ce navigateur, les défauts institutionnels du dépôt ne changent pas.
      Croissant : vert au-dessus du seuil vert. Décroissant (ruptures, abandons, décès) : vert en dessous.
      Le rouge s'applique au-delà du dernier seuil. Un indicateur absent de la liste suit le réglage général.</div>
      <div class="seuils-sous">Seuils par indicateur (valeurs absolues)</div>
      <div class="seuils-defile">
        <table class="seuils-table">
          <tr><th>Indicateur</th><th>Sens</th><th>Vert</th><th>Jaune</th><th>Orange</th></tr>
          ${lignes}
        </table>
      </div>
      <div class="seuils-sous" style="margin-top:10px;">Réglage général (proportion de la cible, pour les indicateurs hors liste)</div>
      <div class="seuils-grille">
        <div class="seuils-col"><div class="seuils-sous">Croissants</div>
          <label>Vert si ≥ cible ×<input id="sn-v" type="number" step="0.05" value="${n.vert}"></label>
          <label>Jaune si ≥ cible ×<input id="sn-j" type="number" step="0.05" value="${n.jaune}"></label>
          <label>Orange si ≥ cible ×<input id="sn-o" type="number" step="0.05" value="${n.orange}"></label>
        </div>
        <div class="seuils-col"><div class="seuils-sous">Décroissants</div>
          <label>Vert si ≤ cible ×<input id="si-v" type="number" step="0.05" value="${iv.vert}"></label>
          <label>Jaune si ≤ cible ×<input id="si-j" type="number" step="0.05" value="${iv.jaune}"></label>
          <label>Orange si ≤ cible ×<input id="si-o" type="number" step="0.05" value="${iv.orange}"></label>
        </div>
      </div>
      <div class="seuils-actions">
        <button class="tb-btn" onclick="reinitialiserSeuils()">Réinitialiser aux valeurs du dépôt</button>
        <button class="tb-btn" onclick="fermerSeuils()">Fermer</button>
        <button class="tb-btn tb-btn-principal" onclick="appliquerSeuils()">Appliquer</button>
      </div>
      <div class="seuils-note">Pour changer les défauts institutionnels ou ajouter un indicateur à la liste : seuils_rag.json dans le dépôt, sans modification du code.</div>
    </div>`;
  boite.addEventListener("click", e => { if (e.target === boite) fermerSeuils(); });
  document.body.appendChild(boite);
}
function fermerSeuils() { const o = document.querySelector(".seuils-overlay"); if (o) o.remove(); }
function appliquerSeuils() {
  const g = id => parseFloat(document.getElementById(id).value);
  SEUILS.normal  = { vert: g("sn-v"), jaune: g("sn-j"), orange: g("sn-o") };
  SEUILS.inverse = { vert: g("si-v"), jaune: g("si-j"), orange: g("si-o") };
  document.querySelectorAll(".seuils-ligne").forEach(tr => {
    const m = tr.dataset.metric;
    const c = ch => tr.querySelector(`[data-champ="${ch}"]`);
    SEUILS.par_metrique[m] = {
      vert: parseFloat(c("vert").value),
      jaune: parseFloat(c("jaune").value),
      orange: parseFloat(c("orange").value),
      sens: c("sens").value,
    };
  });
  sauverSeuilsLocaux(); fermerSeuils(); renderMain();
}
function reinitialiserSeuils() {
  if (SEUILS_DEPOT) SEUILS = JSON.parse(JSON.stringify(SEUILS_DEPOT));
  else {
    SEUILS.normal  = { vert: 1.0, jaune: 0.85, orange: 0.65 };
    SEUILS.inverse = { vert: 1.0, jaune: 1.25, orange: 1.5 };
  }
  try { localStorage.removeItem("cid_seuils"); } catch (e) {}
  fermerSeuils(); renderMain();
}

function ouvrirExportPDF() {
  if (document.querySelector(".export-overlay")) return;
  const groupes = PROGRAMS.filter(p => !p.masque).map(p => `
    <div class="export-groupe">
      <label class="export-prog"><input type="checkbox" class="export-case-prog" data-prog="${p.id}" onchange="cocherProgramme(this)"> <strong>${p.label}</strong></label>
      <div class="export-sousliste">
        ${p.sub.map(s => `<label><input type="checkbox" class="export-case" data-vue="${s.id}" data-prog="${p.id}" ${s.id === state.sub ? "checked" : ""}> ${s.label}</label>`).join("")}
      </div>
    </div>`).join("");
  const boite = document.createElement("div");
  boite.className = "seuils-overlay export-overlay";
  boite.innerHTML = `
    <div class="seuils-panel">
      <div class="seuils-titre">Exporter en PDF</div>
      <div class="seuils-note">Choisissez les sections à inclure : la vue courante seule, une sélection, ou le tableau de bord entier.
      Chaque section commence sur une nouvelle page, datée de la période courante (${periodLabel()}).
      La vue exécutive s'exporte avec ses trois volets.</div>
      <div class="export-liste">${groupes}</div>
      <div class="seuils-sous" style="margin-top:10px;">Orientation</div>
      <div class="export-orientation">
        <label><input type="radio" name="orientation-pdf" value="paysage" checked> Paysage (recommandé : cartes et graphiques côte à côte)</label>
        <label><input type="radio" name="orientation-pdf" value="portrait"> Portrait</label>
      </div>
      <div class="seuils-actions">
        <button class="tb-btn" onclick="toutSelectionnerExport(true)">Tout le tableau de bord</button>
        <button class="tb-btn" onclick="toutSelectionnerExport(false)">Aucune</button>
        <button class="tb-btn" onclick="fermerExport()">Fermer</button>
        <button class="tb-btn tb-btn-principal" onclick="genererPDF()">Générer le PDF</button>
      </div>
    </div>`;
  boite.addEventListener("click", e => { if (e.target === boite) fermerExport(); });
  document.body.appendChild(boite);
}
function fermerExport() { const o = document.querySelector(".export-overlay"); if (o) o.remove(); }
function toutSelectionnerExport(etat) {
  document.querySelectorAll(".export-case, .export-case-prog").forEach(c => { c.checked = etat; });
}
function cocherProgramme(caseProg) {
  document.querySelectorAll(`.export-case[data-prog="${caseProg.dataset.prog}"]`).forEach(c => { c.checked = caseProg.checked; });
}
let _impressionEnCours = false;
function genererPDF() {
  if (_impressionEnCours) return;
  const vues = [...document.querySelectorAll(".export-case:checked")].map(c => c.dataset.vue);
  if (!vues.length) return;
  const paysage = (document.querySelector('input[name="orientation-pdf"]:checked') || {}).value !== "portrait";
  fermerExport();
  _impressionEnCours = true;
  let orientation = document.getElementById("orientation-impression");
  if (!orientation) { orientation = document.createElement("style"); orientation.id = "orientation-impression"; document.head.appendChild(orientation); }
  orientation.textContent = `@page { size: A4 ${paysage ? "landscape" : "portrait"}; margin: 10mm; }`;
  document.body.classList.toggle("impression-paysage", paysage);
  const memoire = { sub: state.sub, minSection: state.minSection, scope: state.scope, pdaDomain: state.pdaDomain };
  let zone = document.getElementById("zone-impression");
  if (!zone) { zone = document.createElement("div"); zone.id = "zone-impression"; document.body.appendChild(zone); }
  const entete = `<div class="entete-imprimee"><span>Centre d'Intelligence des Données · MSPP · République du Tchad</span><span>${periodLabel()}</span></div>`;
  const sections = [];
  const rendreVue = (id) => {
    try { return VIEWS[id]().html; }
    catch (e) {
      console.error("Section non exportee :", id, e);
      return `<div style="padding:24px;color:var(--muted);">Section « ${id} » indisponible à l'export.</div>`;
    }
  };
  vues.forEach(id => {
    if (!VIEWS[id]) return;
    if (id === "min-overview") {
      ["A", "B", "C"].forEach(s => { state.minSection = s; sections.push(rendreVue(id)); });
    } else {
      state.sub = id;
      if (id === "vacc-pda") { state.scope = "pda"; state.pdaDomain = state.pdaDomain || "overview"; }
      sections.push(rendreVue(id));
    }
  });
  state.sub = memoire.sub; state.minSection = memoire.minSection;
  state.scope = memoire.scope; state.pdaDomain = memoire.pdaDomain;
  zone.innerHTML = sections.map(html => `<section class="page-imprimee">${entete}${html}</section>`).join("");
  _impressionEnCours = false;
  ouvrirAtelier(paysage);
}
