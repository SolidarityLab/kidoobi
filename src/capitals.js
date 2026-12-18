// Capitals: name the capital city. Rounds of 10, four choices. Own data (facts).
import { store } from "./kit.js"
const DATA = {
  Europe: "Albania:Tirana|Austria:Vienna|Belgium:Brussels|Bosnia and Herzegovina:Sarajevo|Bulgaria:Sofia|Croatia:Zagreb|Cyprus:Nicosia|Czechia:Prague|Denmark:Copenhagen|Estonia:Tallinn|Finland:Helsinki|France:Paris|Germany:Berlin|Greece:Athens|Hungary:Budapest|Iceland:Reykjavik|Ireland:Dublin|Italy:Rome|Latvia:Riga|Lithuania:Vilnius|Luxembourg:Luxembourg|Malta:Valletta|Moldova:Chisinau|Montenegro:Podgorica|Netherlands:Amsterdam|North Macedonia:Skopje|Norway:Oslo|Poland:Warsaw|Portugal:Lisbon|Romania:Bucharest|Serbia:Belgrade|Slovakia:Bratislava|Slovenia:Ljubljana|Spain:Madrid|Sweden:Stockholm|Switzerland:Bern|Ukraine:Kyiv|United Kingdom:London",
  Asia: "Afghanistan:Kabul|Armenia:Yerevan|Azerbaijan:Baku|Bangladesh:Dhaka|Cambodia:Phnom Penh|China:Beijing|Georgia:Tbilisi|India:New Delhi|Indonesia:Jakarta|Iran:Tehran|Iraq:Baghdad|Israel:Jerusalem|Japan:Tokyo|Jordan:Amman|Kazakhstan:Astana|Laos:Vientiane|Lebanon:Beirut|Malaysia:Kuala Lumpur|Mongolia:Ulaanbaatar|Nepal:Kathmandu|Pakistan:Islamabad|Philippines:Manila|Qatar:Doha|Saudi Arabia:Riyadh|Singapore:Singapore|South Korea:Seoul|Sri Lanka:Sri Jayawardenepura Kotte|Thailand:Bangkok|Turkey:Ankara|United Arab Emirates:Abu Dhabi|Uzbekistan:Tashkent|Vietnam:Hanoi",
  Africa: "Algeria:Algiers|Angola:Luanda|Cameroon:Yaoundé|Egypt:Cairo|Ethiopia:Addis Ababa|Ghana:Accra|Ivory Coast:Yamoussoukro|Kenya:Nairobi|Madagascar:Antananarivo|Mali:Bamako|Morocco:Rabat|Mozambique:Maputo|Namibia:Windhoek|Nigeria:Abuja|Rwanda:Kigali|Senegal:Dakar|Somalia:Mogadishu|Sudan:Khartoum|Tanzania:Dodoma|Tunisia:Tunis|Uganda:Kampala|Zambia:Lusaka|Zimbabwe:Harare",
  Americas: "Argentina:Buenos Aires|Bolivia:Sucre|Brazil:Brasília|Canada:Ottawa|Chile:Santiago|Colombia:Bogotá|Costa Rica:San José|Cuba:Havana|Dominican Republic:Santo Domingo|Ecuador:Quito|Guatemala:Guatemala City|Honduras:Tegucigalpa|Jamaica:Kingston|Mexico:Mexico City|Nicaragua:Managua|Panama:Panama City|Paraguay:Asunción|Peru:Lima|United States:Washington, D.C.|Uruguay:Montevideo|Venezuela:Caracas",
  Oceania: "Australia:Canberra|Fiji:Suva|New Zealand:Wellington|Papua New Guinea:Port Moresby|Samoa:Apia|Tonga:Nukuʻalofa|Vanuatu:Port Vila",
}
const ALL = Object.entries(DATA).flatMap(([r, s]) => s.split("|").map(x => { const [c, k] = x.split(":"); return { r, c, k } }))
export function mountCapitals(root) {
  root.innerHTML = `
    <div class="play qz-play">
      <div class="qz-card kd-panel">
        <div class="qz-top"><span class="kd-badge cp2-r">–</span><span class="qz-n cp2-n"></span></div>
        <h2 class="qz-q cp2-q"></h2>
        <div class="qz-answers cp2-a"></div>
        <div class="qz-end cp2-end" hidden><p class="status cp2-res"></p><button class="kd-btn kd-btn-primary cp2-again">Play again</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status cp2-status">Round of 10</p>
        <div class="plo-meta"><span>Score <b class="cp2-score">0</b></span><span>Best <b class="cp2-best">0</b></span></div>
        <label class="kd-field">Region<select class="kd-select cp2-reg"><option value="">World</option>${Object.keys(DATA).map(r => `<option>${r}</option>`).join("")}</select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary cp2-new">New round</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s)
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
  let round = [], i = 0, score = 0, lock = false, best = store.get("capitals-best")
  $(".cp2-best").textContent = best
  function newRound() { const r = $(".cp2-reg").value; round = shuffle(ALL.filter(x => !r || x.r === r)).slice(0, 10); i = 0; score = 0; $(".cp2-score").textContent = 0; $(".cp2-end").hidden = true; show() }
  function show() {
    const q = round[i]; lock = false
    $(".cp2-n").textContent = `${i + 1} / ${round.length}`; $(".cp2-r").textContent = q.r; $(".cp2-q").textContent = `Capital of ${q.c}?`
    const same = ALL.filter(x => x.r === q.r && x.k !== q.k), opts = shuffle([q.k, ...shuffle(same).slice(0, 3).map(x => x.k)])
    $(".cp2-a").innerHTML = opts.map(t => `<button class="kd-btn qz-opt"></button>`).join("")
    ;[...$(".cp2-a").children].forEach((b, j) => { b.textContent = opts[j]; b.onclick = () => pick(b) })
    $(".cp2-status").textContent = "Pick an answer"
  }
  function pick(b) {
    if (lock) return; lock = true
    const q = round[i], ok = b.textContent === q.k; if (ok) score++
    $(".cp2-score").textContent = score
    ;[...$(".cp2-a").children].forEach(x => { x.disabled = true; if (x.textContent === q.k) x.classList.add("ok") }); if (!ok) b.classList.add("bad")
    $(".cp2-status").textContent = ok ? "Correct" : "Wrong"
    setTimeout(() => { if (++i < round.length) show(); else end() }, ok ? 800 : 1500)
  }
  function end() {
    $(".cp2-q").textContent = ""; $(".cp2-a").innerHTML = ""; $(".cp2-n").textContent = ""; $(".cp2-res").textContent = `${score} / ${round.length}`; $(".cp2-end").hidden = false; $(".cp2-status").textContent = "Round over"
    if (score > best) { best = score; store.set("capitals-best", best); $(".cp2-best").textContent = best }
  }
  $(".cp2-new").onclick = newRound; $(".cp2-again").onclick = newRound; $(".cp2-reg").onchange = newRound
  newRound()
}
