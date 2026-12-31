// ---- What's in each ingredient, daily amounts and known benefits (Nutrition tab) ----
// Matched on the ingredient's or supplement's name. Every daily amount and benefit comes from a page in src; checked 2026-12-22.
// has: [what, amount, daily guide] rows. day: daily amounts. good: [benefit, how sure]. mind: cautions.
const FUNRV=["Australian daily intakes (NHMRC)","https://www.nhmrc.gov.au/sites/default/files/images/Nutrient-reference-aus-nz-executive-summary.pdf"];
const FUINFO=[
  {m:/creatine/i,t:"Creatine monohydrate",has:[["Creatine monohydrate","100%"]],
    day:["3 to 5 g a day keeps muscles topped up.","Larger athletes may need 5 to 10 g.","Bulk Nutrients' own serve is 3 g."],
    good:[["More strength, reps and muscle from hard training","Strong"],["Better repeated short, hard efforts","Strong"],["Brain health","Early"]],
    mind:["It holds extra water in the body, so your weight can go up quickly at first.","If you have kidney disease, ask a doctor first."],
    src:[["Australian Institute of Sport","https://www.ais.gov.au/__data/assets/pdf_file/0007/1000501/Sport-supplement-fact-sheets-Creatine-v4.pdf"],["Sports nutrition society review","https://pmc.ncbi.nlm.nih.gov/articles/PMC5469049"],["Bulk Nutrients","https://www.bulknutrients.com.au/products/creatine-monohydrate"]]},
  {m:/grns|greens/i,t:"GRNS greens powder",per:"In one 8 g serve",dayh:"Daily intake, men / women",
    has:[["Vitamin A","500 µg","900 / 700 µg"],["Vitamin C","35 mg","45 / 45 mg"],["Vitamin K","80 µg","70 / 60 µg"],["Folate","75 µg","400 / 400 µg"],["Vitamin B12","0.6 µg","2.4 / 2.4 µg"],["Iron","4 mg","8 / 18 mg"],["Calcium","55 mg","1,000 / 1,000 mg"],["Magnesium","50 mg","420 / 320 mg"],["Potassium","380 mg","3,800 / 2,800 mg"],["Zinc","1.2 mg","14 / 8 mg"],["Iodine","24 µg","150 / 150 µg"],["Ashwagandha root","240 mg","None set"],["Rhodiola root","240 mg","None set"],["Panax ginseng","240 mg","None set"],["Lion's mane","240 mg","None set"],["Astragalus root","240 mg","None set"],["Probiotics, 3 strains","6.6 billion","None set"]],
    also:[["Greens (35%)","barley grass, spirulina, wheatgrass, alfalfa, chlorella"],["Fruit and vegetables (27%)","carrot, beetroot, kale, blueberry, spinach, broccoli, apple, ginger"],["Berries and antioxidants (11%)","cranberry, strawberry, raspberry, cherry, elderberry, acai, goji, grapeseed, matcha, pomegranate"],["Digestive enzymes (4.5%)","amylase, amyloglucosidase, proteases, cellulase, lipase, bromelain"],["Fibre","Jerusalem artichoke inulin, acacia, chicory root, flaxseed"]],
    day:["One 8 g serve a day, or two for \"high performers\", says GRNS. A 10 g scoop is 1¼ serves."],
    good:[["Tops up vitamins and minerals you may be short on","Good"],["Ashwagandha: less stress and slightly better sleep, mostly at 500 to 600 mg a day","Some"],["The blend as a whole","Not shown"]],
    mind:["Ashwagandha has been linked to liver injury in some people, and its safety past 3 months is unclear. It can affect the thyroid and interact with thyroid, diabetes, blood pressure, sedative and immune medicines.","The vitamin K matters if you take warfarin.","GRNS says it isn't for pregnancy, breastfeeding or under 16s."],
    src:[["GRNS ingredients","https://www.grns.com.au/pages/whatsinside"],["Ashwagandha, US NIH","https://ods.od.nih.gov/factsheets/Ashwagandha-Consumer/?print=1"],["Vitamin K, US NIH","https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/"],FUNRV],foot:"Amounts are from the tub's label. Daily intakes are for ages 31 to 50, from all food and drink."},
  {m:/cinnamon/i,t:"Cinnamon",has:[["Ground cinnamon bark","100%"],["Coumarin","High in cassia, low in Ceylon"]],
    day:["No recommended amount.","For cassia, the common kind, about 2 g a day is the safe limit for a 60 kg adult. ½ teaspoon is roughly 1.3 g."],
    good:[["Lower blood sugar","Unclear"]],
    mind:["Coumarin in cassia can harm the liver in sensitive people. If you have it every day, Ceylon cinnamon is the safer pick."],
    src:[["German food safety agency","https://www.bfr.bund.de/cm/349/faq-on-coumarin-in-cinnamon-and-other-foods.pdf"],["US NCCIH","https://nccih.nih.gov/health/cinnamon"]]},
  {m:/turmeric|curcumin/i,t:"Turmeric",has:[["Ground turmeric root","100%"],["Curcumin","The active part, a small share"]],
    day:["No recommended amount.","The safe limit is 3 mg of curcumin per kg of body weight a day. Normal cooking amounts generally stay under it."],
    good:[["Less knee arthritis pain and stiffness","Early"],["Anything else","Not shown"]],
    mind:["Turmeric supplements have rarely caused liver injury. Stop and see a doctor if you get dark urine, yellow skin or unusual tiredness.","Check with a doctor if you take medicines or have liver or gallbladder problems."],
    src:[["US NCCIH","https://www.nccih.nih.gov/health/turmeric"],["UK toxicity committee","https://www.gov.uk/government/publications/turmeric-and-curcumin-supplements/statement-on-the-potential-risk-to-human-health-of-turmeric-and-curcumin-supplements-lay-summary"]]},
  {m:/cayenne|chilli|chili|capsaicin/i,t:"Cayenne pepper",has:[["Ground chilli","100%"],["Capsaicin","The hot part, varies by brand"]],
    day:["No recommended amount.","Studies saw an effect on appetite from 2 mg of capsaicinoids before a meal."],
    good:[["Eating slightly less at the next meal, about 74 calories","Some"]],
    mind:["It can set off heartburn or an upset stomach."],
    src:[["Review of capsaicin and appetite","https://pubmed.ncbi.nlm.nih.gov/24246368/"]]},
  {m:/vinegar|\bacv\b/i,t:"Apple cider vinegar",has:[["Fermented apple juice","100%"],["Acetic acid","The active part"]],
    day:["No recommended amount.","Cleveland Clinic says no more than 2 tablespoons a day, always diluted."],
    good:[["Slightly lower blood sugar after a high-carb meal","Early"],["Slightly lower cholesterol","Early"],["Feeling full for about two hours","Early"]],
    mind:["The acid can wear tooth enamel and burn the throat if it isn't diluted.","It can interact with insulin, diuretics, laxatives and some blood pressure medicines."],
    src:[["Cleveland Clinic","https://health.clevelandclinic.org/exploring-the-health-benefits-of-apple-cider-vinegar"]]},
  {m:/lemon/i,t:"Lemon juice",has:[["Vitamin C","36 mg per 100 g"],["Citric acid","Main acid"]],
    day:["No recommended amount for lemon juice.","Vitamin C: 45 mg a day in Australia. One large lemon gives very roughly 20 mg."],
    good:[["Vitamin C helps make collagen, absorb iron from plants and support immunity","Strong"],["Slightly shorter colds, if you have vitamin C regularly","Some"],["Citric acid helps deter kidney stones, at about half a cup a day","Some"]],
    mind:["The acid can wear tooth enamel. A straw helps.","It can make reflux or heartburn worse."],
    src:[["Vitamin C, US NIH","https://ods.od.nih.gov/factsheets/vitaminc-consumer/?print=1"],["Lemon juice nutrition","https://patient.info/nutrition/foods/lemon-juice-fresh"],["Live Science","https://livescience.com/54282-lemon-nutrition.html"],FUNRV]},
  {m:/earth protein/i,t:"Earth Protein",per:"In one level 30 g scoop",
    has:[["Protein","22 to 23 g"],["Carbs","1.5 to 2.8 g"],["Fat","2.5 to 2.7 g"],["Sodium","83 to 153 mg"],["Energy","505 to 512 kJ"]],
    also:[["Made from","pea, fava bean and rice protein, natural flavouring, MCTs, stevia, thaumatin, xanthan gum. Chocolate flavours add cocoa, and salted caramel adds salt."]],
    day:["For people who train: 1.4 to 2 g of protein per kg of body weight a day, from all food. At 80 kg that's 112 to 160 g.","20 to 40 g in one go is the usual target."],
    good:[["Builds and keeps muscle alongside training, before or after","Strong"]],
    mind:["A heaped scoop has more than the amounts above."],
    src:[["Bulk Nutrients","https://www.bulknutrients.com.au/products/earth-protein"],["Sports nutrition society review","https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153"]]},
  {m:/nespresso|coffee|espresso/i,t:"Coffee",has:[["Caffeine in a NOLA pod","About 135 mg"]],
    day:["Up to 400 mg of caffeine a day is safe for most adults, and up to 200 mg at once, including before hard exercise.","In pregnancy or breastfeeding, up to 200 mg a day."],
    good:[["More alert and less sleepy","Strong"]],
    mind:["Even 100 mg can disturb sleep if you have it close to bedtime."],
    src:[["European Food Safety Authority","https://www.efsa.europa.eu/en/topics/topic/caffeine"],["Pod caffeine chart","https://www.takeroon.com/blog/nespresso-pod-caffeine-chart"]],foot:"The pod's caffeine figure is from a third-party chart."},
  {m:/^water$/i,t:"Water",has:[["Water","100%"]],day:["About 2.6 litres of fluids a day for men and 2.1 for women, counting all drinks."],good:[["Keeps you hydrated","Strong"]],mind:["You need more when you sweat."],
    src:[["Eat for Health, Australia","https://www.eatforhealth.gov.au/sites/default/files/2022-04/n35-water_0.pdf"]]},
  {m:/omega|fish oil/i,t:"Omega-3 fish oil",per:"In one Sports Research softgel",has:[["Fish oil","1,250 mg"],["Omega-3","1,040 mg"],["EPA + DHA","About 950 mg"]],
    day:["Sports Research's label says 1 softgel a day with food.","Australia's adequate intake is 160 mg a day for men and 90 mg for women.","The US limit for supplements is 5,000 mg of EPA + DHA a day."],
    good:[["Lower triglycerides (blood fats)","Strong"],["Fewer painkillers needed with rheumatoid arthritis","Some"],["Preventing heart disease if you're at low risk","Not shown"]],
    mind:["High doses can cause bleeding problems with warfarin and other blood thinners.","High doses are linked to irregular heartbeat in people with heart disease."],
    src:[["Omega-3, US NIH","https://ods.od.nih.gov/factsheets/omega3fattyacids-consumer/?print=1"],["Label directions","https://www.vitacost.com/products/sports-research-alaskan-omega-3-fish-oil-triple-strength-180-softgels-72037"],["German food safety agency","https://www.BFR.bund.de/cm/349/omega-3-fatty-acid-supplements-can-increase-the-risk-of-atrial-fibrillation-in-heart-patients.pdf"],FUNRV]},
  {m:/\bd3\b|vitamin d\b/i,t:"Vitamin D3 + K2",per:"In one NOW Mega D3 & MK-7 capsule",has:[["Vitamin D3","125 µg (5,000 IU)"],["Vitamin K2 (MK-7)","180 µg"]],
    day:["Vitamin D: 5 µg (200 IU) a day in Australia, 15 µg (600 IU) in the US.","Upper limit: 80 µg (3,200 IU) a day in Australia, 100 µg (4,000 IU) in the US. One capsule every other day averages 62.5 µg (2,500 IU).","Vitamin K: 70 µg a day for men, 60 µg for women. No upper limit is set."],
    good:[["Vitamin D helps you absorb calcium and supports muscles and immunity","Strong"],["Slightly stronger bones in older adults, with calcium","Some"],["K2 for bones and arteries","Unclear"]],
    mind:["Vitamin K can work against warfarin. Don't start or stop it without your doctor.","Vitamin D can interact with thiazide diuretics, statins, steroids and orlistat."],
    src:[["Vitamin D, US NIH","https://ods.od.nih.gov/factsheets/VitaminD-Consumer/"],["Vitamin K, US NIH","https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/"],FUNRV]},
  {m:/magnesium/i,t:"Magnesium",per:"In one Doctor's Best tablet",has:[["Magnesium (lysinate glycinate)","100 mg"]],
    day:["420 mg a day for men and 320 mg for women, including food.","Limit from supplements: 350 mg a day. GRNS adds about 60 mg in a 10 g scoop."],
    good:[["Needed for muscles, nerves, bone and blood pressure","Strong"],["Slightly lower blood pressure","Some"],["Fewer migraines","Early"]],
    mind:["Too much from supplements can cause diarrhoea and cramps.","Keep it apart from some antibiotics and osteoporosis medicines, and ask first if you have kidney problems."],
    src:[["Magnesium, US NIH","https://ods.od.nih.gov/pdf/factsheets/magnesium-Consumer.pdf"],["Label directions","https://www.vitacost.com/doctors-best-magnesium-high-absorption-lysinate-glycinate-200-mg-240-tablets"],FUNRV]},
];
const fuInfo=n=>FUINFO.find(x=>x.m.test(String(n||"").trim()));
const fuInfoForm=s=>{const x=fuInfo(s.n),h=(t,b)=>`<section><h3>${t}</h3>${b}</section>`,ul=l=>`<ul>${l.map(q=>`<li>${esc(q)}</li>`).join("")}</ul>`;
  const top=`<div class="bar fuibar"><h2>${esc(s.n)}</h2><button class="btn g" data-a="fuinfox">${s.back?"Back":"Close"}</button></div>`,you=s.a?`<div class="fuiy"><span>You have</span><strong>${esc(s.a)}</strong></div>`:"";
  if(!x)return top+you+`<p class="mute">There are no details for this one yet.</p>`;
  const wide=x.has.some(r=>r[2]);
  return top+`<div class="fui">${you}`
  +h("Daily amount",ul(x.day))
  +h("What's in it",`<table class="${wide?"w":""}">${x.per||wide?`<thead><tr><th>${esc(x.per||"")}</th><th></th>${wide?`<th>${esc(x.dayh)}</th>`:""}</tr></thead>`:""}<tbody>${x.has.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>${(x.also||[]).map(([a,b])=>`<p><strong>${esc(a)}:</strong> ${esc(b)}</p>`).join("")}`)
  +h("Known benefits",`<ul class="fuib">${x.good.map(([b,g])=>`<li><span>${esc(b)}</span><em>${esc(g)}</em></li>`).join("")}</ul><p class="sm mute">The label on the right is how good the evidence is.</p>`)
  +h("Worth knowing",ul(x.mind))
  +h("Sources",`<div class="fuis">${x.src.map(([n,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join("")}</div>`)
  +`<p class="sm mute">${x.foot?esc(x.foot)+" ":""}General guidance for healthy adults, not medical advice.</p></div>`};
Object.assign(acts,{
  fuinfo:d=>{S.sheet={k:"fuinfo",n:d.n,a:d.v||"",back:S.sheet||null};draw()},
  fuinfox:()=>{S.sheet=S.sheet?.back||null;draw()},
});
{const st=document.createElement("style");st.textContent=`
.furx li.i{padding:0}.fuii{flex:1;display:flex;align-items:center;gap:12px;min-height:44px;width:100%;border:0;background:none;padding:6px 0;color:var(--ink);text-align:left;font-size:15px;line-height:1.3}
.fuii span:first-child{flex:1;overflow-wrap:anywhere}.furx li .fuii .fuic{flex:none;display:grid;color:var(--mute)}.fuii .fuiv{color:var(--mute);text-align:right}
.fuibar{flex-wrap:nowrap}.fuibar h2{min-width:0;overflow-wrap:anywhere}.fuibar .btn{flex:none}
.fui{display:grid;gap:20px}.fui h3{font-size:17px;margin:0 0 8px}.fui p{margin:8px 0 0;line-height:1.45}
.fui ul{margin:0;padding:0;list-style:none;display:grid;gap:8px;line-height:1.45}
.fuib li{display:flex;justify-content:space-between;gap:16px;align-items:baseline}.fuib em{flex:none;font-style:normal;font-size:13px;color:var(--mute)}
.fuiy{display:flex;justify-content:space-between;gap:16px;align-items:baseline}.fuiy span{color:var(--mute)}.fuiy strong{font-size:20px;font-weight:500;text-align:right}
.fui table{width:100%;border-collapse:collapse;font-size:15px}.fui th{font-size:13px;font-weight:400;color:var(--mute);text-align:left;vertical-align:bottom;padding:0 0 6px}
.fui td{padding:8px 0;border-top:1px solid var(--line);vertical-align:top}.fui td+td,.fui th+th{text-align:right;padding-left:10px}.fui td+td{color:var(--mute)}
.fuis{display:grid}.fuis a{min-height:44px;display:flex;align-items:center;color:var(--ink);text-decoration:underline;text-underline-offset:3px}
`;document.head.append(st)}
