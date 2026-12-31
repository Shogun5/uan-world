// 跨年煙火的時間表：純計算。每個人（和伺服器）算出來都一樣，不用一發一發廣播，晚進來也接得上。
export const LONG = 300, TIERS = [150, 184, 218, 252, 286, 320, 354, 388]; // 秀長（秒）、101 八節的屋簷高度
// 離現在最近的跨年時刻（毫秒）；tz 是那個地方比格林威治快幾小時
export function midnight(now, tz = 8) { const y = new Date(now + tz * 36e5).getUTCFullYear(), f = (v) => Date.UTC(v, 0, 1) - tz * 36e5; return now - f(y) < f(y + 1) - now ? f(y) : f(y + 1); }
export const yearOf = (T, tz = 8) => new Date(T + tz * 36e5).getUTCFullYear();
const HUES = [[1, .22, .12], [1, .62, .16], [.25, 1, .42], [.22, .55, 1], [.72, .3, 1], [1, .3, .66], [1, .86, .6], [.3, .95, 1]], GOLD = [1, .66, .24], WHITE = [1, .93, .82];
// 一發：t 秒、p 從塔中心算起的位置、k 樣子（0 球 1 環 2 垂柳 3 從塔身噴出）、c 顏色、r 多大（公尺）、L 多久、d 噴的方向
export function plan() {
  let s = 20270101; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, A = [], hue = () => HUES[Math.floor(rnd() * HUES.length)], add = (t, p, k, c, r, L, d = [0, 1, 0]) => A.push({ t, p, k, c, r, L, d });
  const jet = (t, y, a, c, r = 95, up = .5) => { const n = Math.hypot(1, up); add(t, [Math.sin(a) * 26, y, Math.cos(a) * 26], 3, c, r, 2.4, [Math.sin(a) / n, up / n, Math.cos(a) / n]); }, ball = (t, y, w, r, k = 0, c = hue(), L = 3) => { /* 開在塔的左右兩側（從交誼廳看過去），高度壓在看得到的範圍 */ const a = .856 + Math.PI / 2, u = (rnd() < .5 ? -1 : 1) * w * 1.7, d = (rnd() - .5) * 90; add(t, [Math.sin(a) * u + Math.cos(a) * d, w < 30 ? 505 : 330 + (y - 440) * .8, Math.cos(a) * u - Math.sin(a) * d], k, c, r, L); };
  // 零點：八節同時往兩邊噴，塔頂開一朵最大的
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) jet(i * .05, TIERS[i], .856 + 1.5708 + j * Math.PI, GOLD, 120, .35); ball(.5, 600, 0, 170, 0, WHITE, 3.6); ball(1.1, 520, 120, 110); ball(1.4, 540, 140, 110);
  for (let t = 3; t < LONG - 30;) { const part = Math.floor(t / 27) % 5, end = Math.min(LONG - 30, (Math.floor(t / 27) + 1) * 27);
    for (; t < end;) { const c = hue();
      if (part === 0) { /* 螺旋往上 */ const a0 = rnd() * 6.283, w = rnd() < .5 ? 1 : -1; for (let i = 0; i < 16; i++) jet(t + i * .16, TIERS[i >> 1], a0 + w * i * .7854, c, 80); ball(t + 2.8, 580, 20, 120, 0, c); t += 4.4; }
      else if (part === 1) { /* 高空大花 */ ball(t, 470 + rnd() * 190, 90 + rnd() * 130, 85 + rnd() * 55, rnd() < .25 ? 1 : 0, c); t += .34 + rnd() * .36; }
      else if (part === 2) { /* 左右對稱往上推 */ const u = rnd() < .5; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) jet(t + (u ? i : 7 - i) * .2, TIERS[i], .856 + 1.5708 + j * Math.PI, c, 85 + i * 4, .6); ball(t + 1.9, 590, 60, 105, 1, WHITE); t += 3.4; }
      else if (part === 3) { /* 金色垂柳 */ ball(t, 520 + rnd() * 120, 60 + rnd() * 120, 120 + rnd() * 30, 2, GOLD, 5); if (rnd() < .5) jet(t + .5, TIERS[Math.floor(rnd() * 8)], rnd() * 6.283, WHITE, 70); t += .8 + rnd() * .4; }
      else { /* 塔身整圈開花 */ const y = TIERS[Math.floor(rnd() * 8)], a = rnd(); for (let i = 0; i < 8; i++) jet(t, y, (i + a) * .7854, c, 75, .2); if (rnd() < .6) ball(t + .5, 480 + rnd() * 160, 150, 90); t += 1.7; } } }
  // 最後 30 秒：越來越密，金柳收尾
  for (let t = LONG - 29; t < LONG - 5;) { const f = (t - LONG + 29) / 24; ball(t, 440 + rnd() * 230, 50 + rnd() * 170, 90 + rnd() * 60, rnd() < .2 ? 1 : 0); if (rnd() < .5) jet(t + .1, TIERS[Math.floor(rnd() * 8)], rnd() * 6.283, hue(), 90); t += .62 - .32 * f; }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) jet(LONG - 5 + i * .06, TIERS[i], .856 + 1.5708 + j * Math.PI, GOLD, 125, .5); for (let i = 0; i < 5; i++) ball(LONG - 4.6 + i * .12, 560 + rnd() * 90, i ? 130 : 0, 150, 2, GOLD, 5);
  return A.sort((a, b) => a.t - b.t); }
// 每個時刻最多同時有幾發在天上
export const crowd = (A) => A.reduce((m, q) => Math.max(m, A.filter((o) => o.t <= q.t && o.t + o.L > q.t).length), 0);
// 每個時區各跨一次年：[比格林威治快幾小時, 中文, English]。12 月 31 日那天的時間（南半球正在夏令時間）
export const ZONES = [
  [14, "吉里巴斯（聖誕島）", "Kiribati (Kiritimati)"],
  [13.75, "紐西蘭查塔姆群島", "Chatham Islands (New Zealand)"],
  [13, "紐西蘭、東加、薩摩亞、托克勞", "New Zealand, Tonga, Samoa, Tokelau"],
  [12, "斐濟、吐瓦魯、馬紹爾群島、諾魯、俄羅斯堪察加", "Fiji, Tuvalu, Marshall Islands, Nauru, Kamchatka (Russia)"],
  [11, "澳洲雪梨、墨爾本、坎培拉、所羅門群島、萬那杜、新喀里多尼亞", "Sydney, Melbourne, Canberra (Australia), Solomon Islands, Vanuatu, New Caledonia"],
  [10.5, "澳洲阿得雷德", "Adelaide (Australia)"],
  [10, "澳洲布里斯本、巴布亞紐幾內亞、關島、俄羅斯海參崴", "Brisbane (Australia), Papua New Guinea, Guam, Vladivostok (Russia)"],
  [9.5, "澳洲達爾文", "Darwin (Australia)"],
  [9, "日本、韓國、北韓、帛琉、東帝汶、印尼東部", "Japan, South Korea, North Korea, Palau, Timor-Leste, eastern Indonesia"],
  [8, "台灣、香港、澳門、中國、新加坡、馬來西亞、菲律賓、蒙古、汶萊、澳洲伯斯", "Taiwan, Hong Kong, Macau, China, Singapore, Malaysia, the Philippines, Mongolia, Brunei, Perth (Australia)"],
  [7, "泰國、越南、柬埔寨、寮國、印尼雅加達", "Thailand, Vietnam, Cambodia, Laos, Jakarta (Indonesia)"],
  [6.5, "緬甸", "Myanmar"],
  [6, "孟加拉、不丹、吉爾吉斯", "Bangladesh, Bhutan, Kyrgyzstan"],
  [5.75, "尼泊爾", "Nepal"],
  [5.5, "印度、斯里蘭卡", "India, Sri Lanka"],
  [5, "巴基斯坦、哈薩克、烏茲別克、馬爾地夫", "Pakistan, Kazakhstan, Uzbekistan, Maldives"],
  [4.5, "阿富汗", "Afghanistan"],
  [4, "阿拉伯聯合大公國、阿曼、喬治亞、亞美尼亞、亞塞拜然、模里西斯", "United Arab Emirates, Oman, Georgia, Armenia, Azerbaijan, Mauritius"],
  [3.5, "伊朗", "Iran"],
  [3, "俄羅斯莫斯科、土耳其、沙烏地阿拉伯、卡達、肯亞、衣索比亞", "Moscow (Russia), Türkiye, Saudi Arabia, Qatar, Kenya, Ethiopia"],
  [2, "希臘、芬蘭、烏克蘭、以色列、埃及、南非", "Greece, Finland, Ukraine, Israel, Egypt, South Africa"],
  [1, "法國、德國、義大利、西班牙、荷蘭、波蘭、奈及利亞", "France, Germany, Italy, Spain, the Netherlands, Poland, Nigeria"],
  [0, "英國、愛爾蘭、葡萄牙、冰島、迦納、塞內加爾", "United Kingdom, Ireland, Portugal, Iceland, Ghana, Senegal"],
  [-1, "維德角、葡萄牙亞速群島", "Cape Verde, the Azores (Portugal)"],
  [-2, "格陵蘭努克、巴西費爾南多迪諾羅尼亞、南喬治亞島", "Nuuk (Greenland), Fernando de Noronha (Brazil), South Georgia"],
  [-3, "巴西、阿根廷、智利、烏拉圭、巴拉圭", "Brazil, Argentina, Chile, Uruguay, Paraguay"],
  [-3.5, "加拿大紐芬蘭", "Newfoundland (Canada)"],
  [-4, "委內瑞拉、玻利維亞、波多黎各、多明尼加、加拿大哈利法克斯", "Venezuela, Bolivia, Puerto Rico, Dominican Republic, Halifax (Canada)"],
  [-5, "美國紐約、加拿大多倫多、古巴、哥倫比亞、秘魯、厄瓜多", "New York (USA), Toronto (Canada), Cuba, Colombia, Peru, Ecuador"],
  [-6, "美國芝加哥、墨西哥、瓜地馬拉、哥斯大黎加", "Chicago (USA), Mexico, Guatemala, Costa Rica"],
  [-7, "美國丹佛、鳳凰城、加拿大卡加利", "Denver, Phoenix (USA), Calgary (Canada)"],
  [-8, "美國洛杉磯、舊金山、西雅圖、加拿大溫哥華", "Los Angeles, San Francisco, Seattle (USA), Vancouver (Canada)"],
  [-9, "美國阿拉斯加", "Alaska (USA)"],
  [-9.5, "法屬玻里尼西亞馬克薩斯群島", "Marquesas Islands (French Polynesia)"],
  [-10, "美國夏威夷、大溪地、庫克群島", "Hawaii (USA), Tahiti, Cook Islands"],
  [-11, "美屬薩摩亞、紐埃", "American Samoa, Niue"],
  [-12, "貝克島、豪蘭島（無人島，地球上最後跨年的地方）", "Baker and Howland Islands (uninhabited, the last places on Earth)"]];
export const utc = (h) => "UTC" + (h < 0 ? "−" : "+") + Math.floor(Math.abs(h)) + (Math.abs(h) % 1 ? ":" + String(Math.round(Math.abs(h) % 1 * 60)).padStart(2, "0") : "");
// 今年這一輪跨年：每個時區一場，照時間先後
export const yearFor = (now) => new Date(now + 30 * 864e5).getUTCFullYear(); // 十二月就算明年的
export function shows(now) { const Y = yearFor(now); return ZONES.map((z) => ({ T: Date.UTC(Y, 0, 1) - z[0] * 36e5, z, Y })).sort((a, b) => a.T - b.T); }
// 正在放的那一場；沒有就是下一場
export function pick(now) { const L = shows(now); return L.find((e) => now >= e.T && now < e.T + (LONG + 60) * 1000) ?? L.find((e) => e.T > now) ?? null; }
