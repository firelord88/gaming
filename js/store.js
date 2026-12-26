/* LIFE SENTENCE — the commissary. Items and prices follow the unit price list the player supplied (12-17-26).
   Where the list gives a range, the lowest price is used. The women's section is left out: this is a men's unit. */
(function () {
  'use strict';
  const G = window.G, $ = function (id) { return document.getElementById(id); };
  const el = function (t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  G.usd = function (n) { n = Math.round(n * 100) / 100; return '$' + (n % 1 ? n.toFixed(2) : n); };
  // [tab, heading, what it is for, items]. One item per line: name | price | note
  const LIST = [
    ['Food', 'Packaged meat', 'meal', `Tuna In Water-4.23 oz|2.00
Tuna w/ Jalapenos-3.53 oz|1.25
Low Sodium Chili w/Beans-8 oz|2.35
Low Sodium Chili No Beans-8 oz|2.35
Chicken Chili w/Beans-8 oz|1.90
Pink Salmon|2.50
Sardines-3.53 oz|0.90
Mackerel-Sriracha-3.53 oz|0.90
Chunk Chicken-4.5 oz|2.20
Turkey Deli Bite Snackers-4 oz|2.75
Mackerel-Fillet-3.53 oz|1.90
Buffalo Chicken Sausage Bites|3.00
Tuna Lemon Pepper|1.70
Tuna Herb & Garlic|1.50
Beef Taco Filling|3.70
Beef Taco Filling Hot & Spicy|3.00
Beef Tips & Gravy|3.75
Shredded Beef Ribs|3.65
Beef Luncheon Loaf|1.90
Vienna Sausage Regular|1.60
Vienna Sausage Hot|1.60
Hot Beef & Jalapeno Stick|1.85
Beef & Chedder Stick|1.85
Klements Sausage Original|2.60`],
    ['Food', 'Instant foods', 'meal', `Pasta-Instant-9 oz|2.60
Refried Beans-Instant-15 oz|2.30
Low Sodium Ramen Noodles|0.40
Thai Chili Noodle|1.35
Potatoes-4 Cheese-4 oz|2.85
White Rice-Instant-8 oz|1.60
Oatmeal Variety (10 Pk)-12.4 oz|2.40
Cereal-Assorted Flavors-20 oz|4.05
Precooked Brown Rice|1.75`],
    ['Food', 'Condiments', 'cond', `Strawberry Preserves-19 oz|2.05
Grape Jelly-19 oz|2.05
Creamy Peanut Butter-18 oz|2.95
Onion Powder Spice-1.75 oz|1.25
Stevia Sweetener|1.40
Garlic Powder Spice-1.75 oz|1.25
Hot Sauce-8 oz|0.95
Ranch Dressing Pack-2 oz|0.50
Salsa-Medium-15 oz|4.50
BBQ Sauce-24 oz|2.25
Sandwich Spread-15 oz|2.20
Mustard-14 oz|1.25
Ketchup-14 oz|1.50
Salt/Pepper Shaker-4.5 oz|1.85
Cream Cheese Packet-2 oz|0.45
Sweetener (115 pks)|1.60
Non-Dairy Creamer-12 oz|2.10
Seasoning Blend/Salt Free|1.45
Jalap. Cheese Squeeze-16 oz|3.25
Chili Con Queso|2.35
Smoked Gouda Cheese|2.35
No-Sugar Added Grape Jelly|4.50
Hazelnut Spread|5.50`],
    ['Food', 'Snacks', 'snack', `Potato Chips-2 oz|0.65
Whole Shabang Chips-8 oz|1.80
Spicy Snack Mix-16 oz|3.00
Spicy Pork Skins-2.75 oz|1.20
Jalapeno Potato Chips-8 oz|2.15
BBQ Chips-8 oz|1.80
Tortilla Chips-16 oz|2.55
Corn Chips-16 oz|2.70
Garlic Bagel Chips|3.00
Potato Skins|1.85
Sunflower Kernels-6 oz|1.60
Energizer Mix-4 oz|0.80
Salted Peanuts-2 oz|0.45
Saltine Cracker-4 oz|0.60
Golden Round Crackers-10.58 oz|1.30
Vanilla Wafers|2.15
Cookies-Assorted-Crème 14.6 oz|1.90
Almonds-5 oz|2.50
Trail Mix-Mega Omega 8 oz|3.25
Pretzels|1.85
Cream Cheese Pound Cake|1.30
Cookies-Marias|0.65
Cookies-Buds 8 oz|1.50
Cookies-Assorted 12-16 oz|1.85
Mini Moon Pies-Variety|1.80
Jalapeno Cheese Puffs|2.20
Nacho Cheese Chip|0.65
Salsa Verda Chip|1.30
Cheese Curl Chip|1.00
Muffin-Blueberry/Banana|1.75
Danish Cream Cheese|1.05
Sweet & Salty Trail Mix|1.00
Granola Bars Box|1.50
Assorted Crackers|0.35`],
    ['Food', 'Other food items', 'snack', `Flour Tortilla (10 pk)|1.60
Jalapeno Peppers-Whole-2 oz|0.40
Dill Pickle-15 oz|1.00`],
    ['Food', 'Ice cream', 'ice', `Blue Bell Pints-Asst Flavors|3.80
Chocolate Fudge Bar|0.80
Krunch Bar|0.80
Moo Bar|0.80
Vanilla Ice Cream Sandwich|0.80
Cookies & Cream I/C/S|0.80`],
    ['Food', 'Beverages', 'drink', `Diet Dr. Pepper-12 oz|0.60
Diet Coca Cola-12 oz|0.60
Coca Cola-12 oz|0.60
Coke Zero-12 oz|0.60
Sprite-12 oz|0.60
Root Beer-12 oz|0.60
Mountain Dew-12 oz|0.60
Dr Pepper-12 oz|0.60
Dr Pepper Zero-12 oz|0.60
Big Red-12 oz|0.60
Fanta Orange-12 oz|0.60
Fanta Pineapple-12 oz|0.60
Water-16.9 oz|0.15
Orange Juice-11.5 oz|1.40
Cranberry Juice-11.5 oz|1.40
V-8 Juice-11.5 oz|0.95
Diet Peach Tea 16.9 oz|1.25
Hydrocore Electrolyte Beverage|0.90
V8-Splash|1.40`],
    ['Food', 'Instant drink mixes', 'drink', `Tea Bags (100 bags)|3.60
Sugar Free Drink Mix-8 pk|0.85
Columbian Coffee-4.5 oz|4.75
Regular Back Country Coffee|1.90
Milk-Instant Nonfat-4 oz|1.15
Hot Chocolate-10 oz|1.95
Meal Replacement Shake|0.95
Electrolyte Mix-Asst Flavors|0.15
Cappuccino-Asst Flavors|2.15
Sugar Free Hot Chocolate|1.95
Nutrition Shake 11 oz|3.25`],
    ['Food', 'Candy', 'candy', `Sugar Free Jolly Rancher Candy|3.50
S/F Pecan Delights|3.15
Tootsie Pops (8 pk)|1.65
Chick-o-Stick-.7 oz|0.25
Cinnamon Jawbreaker-10 oz|1.60
Lemon Jawbreaker-4 oz|0.70
M&M Plain 1.69 oz|1.50
M&M Peanut-1.74 oz|1.50
Twix Candy Bar-1.79 oz|1.50
Peppermint Stick-1 oz|0.15
Fruit Filled Hard Candy-22 oz|2.60
Rainbow Fruit Stick-1 oz|0.15
Hostess Hard Candy Mix|1.75
Hostess Asst. Fruit Slices|1.60
Kit Kat Bar|1.50
Snickers Candy Bar-1.86 oz|1.50`],
    ['Food', 'Kosher items', 'meal', `Matzo Crackers-10 oz|4.50
Cheese Ravioli-12 oz|6.00
Stuffed Chicken-12 oz|9.50
Beef Stuffed Cabbage|6.75
Eggplant Parmesan|5.50
Instant Chili w/ Beans-12 oz|3.75`],
    ['Food', 'Holiday items', 'snack', `Beef Summer Sausage|2.95
Candy Popcorn Hot Chocolate|4.50
Candy Popcorn Snicker|4.50
Cappuccino Multipack Mix|2.75
Fudge Stripped Cookies|4.50
Holiday Shortbread Cookies|1.40
Pecan Pie-Individually Wrap|1.25
Tiny Bites S'mores Waffle Cone|3.50
Tiny Bites Salted Caramel Cone|3.50`],
    ['Hygiene', 'Hygiene', 'hyg', `Afta After Shave-3 oz|4.50
Magic Shave Cream-6 oz|7.00
Razor Disposable (10pk)|1.20
Dental Floss Picks|1.15
Mouthwash-Alc Free-8-16 oz|1.35
Toothbrush-3"|0.50
Denture Adhesive .85 oz|1.75
Denture Adhesive 2.4 oz|3.95
Efferdent (102 Tablets)|8.25
Colgate Toothpaste-6 oz|3.00
Ad Seg Colgate-1 oz|1.00
Sensodyne Toothpaste-4 oz|10.50
Antibacterial Soap-1.25 oz|0.20
Dial Soap-1.25 oz|0.40
Medicated Powder|2.10
White Rain 2-1 Shampoo & Cond.|1.50
Shampoo-15 oz|1.35
Dandruff Shampoo-12 oz|2.25
Conditioner-15 oz|1.35
Body Wash-15 oz|1.40
Pocket Comb|0.30
Hair Brush-No Handle|1.25
Fixodent Denture|5.00
Blue Magic Hair Cond-12 oz|3.75
Hair Gel-15 oz|2.15
Petroleum Jelly-4 oz|1.75
Aloe Lotion 15 oz|2.15
Cocoa Butter Lotion-15 oz|1.95
Ambi Skin Fade Cream|9.25
Bump Stopper 2 Double Stren|4.80
Barbasol Shave Cream|5.00
Antibacterial Lotion-4 oz|1.60
Toilet Tissue (roll)|0.85
Antifungal Foot Powder-3.5 oz|3.25
Lubriderm Lotion|6.00
Medi/Cleanse Cream-8 oz|2.00
Nail Clippers|0.25
Cotton Swabs (100 Ct)|1.00
Bergamot-Blue Magic Hair|2.65
Ad Seg Shampoo-4 oz|0.55
Ad Seg Fresh Scent 3 in 1|1.00
White Rain 2pk 4oz Soap|1.40
White Rain Aloe Lotion|1.30
White Rain Coco Butter Lotion|1.30
Spa Naturals Lotion|2.50
Baby Powder|2.80
Soap Dish-Plastic|0.55
Ponytail Holders (10 pk)|1.40`],
    ['Hygiene', 'Male only', 'hyg', `Hygiene Pack (3 piece)|8.50
Mennen Deodorant-3 oz|1.90
Mennen Antiperspirant-3 oz|3.00`],
    ['Clothes', 'Shoes', 'own', `Work Boots|30.00|Easier mornings on the hoe squad
Men & Women Athletic|30.00|You run faster
Rawlings sz 16-18 4E|27.50|You run faster
Hightop Reebok|63.00|You run fastest
Shower Shoes|9.00|Showers do you more good`],
    ['Clothes', 'Clothing', 'own', `T-Shirts|7.75
Gym Shorts|12.00|Workouts build more
Socks|1.65
Boxer Shorts|7.65
Thermal Shirts/Pants|8.00|Sleep better
Cooling T-Shirts|5.00|Easier mornings on the hoe squad`],
    ['Clothes', 'Jewelry / religious', 'faith', `Hat-White Solid|1.25
Chain/Lanyard|0.55
Medallions|5.75
Medicine Bag|2.00
Wood Rune Set|5.25
Prayer Oil-4 oz|21.00
Hat-White Knitted|8.00`],
    ['Cell', 'Electrical', 'own', `Multi Outlet (2 plug)|10.00
LED Light Bulb|4.50
Clip On Lamp-Plastic|13.00|Reading helps more
Radio/Clock-Clear Tech|20.00|Easier nights
Headphones|10.00|Easier nights, with the radio
Coax Cable|2.75
Dipole Antenna-FM T-Style|4.25
Adaptor-75/300 ohm|1.50
Adaptor-1/8"-1/4" headphone|1.50
Earbud-Stereo|3.25|Easier nights, with the radio
Alarm Clock|7.50
Watches|22.00
Fan 9" Electric|23.00|Sleep better in the heat
Hot Pot w/Insert|24.50|Hot meals, and you can cook a spread
Typewriter-Swintec|360.00|Letters home mean more
Swintec Printwheel-Pica|40.00
Olympia/Clear Tech Ribbon|5.95
ClearTech Lift Off|1.35
Swintec Ribbon-Black|7.25
Lift Off Correction Ribbon|2.00
Ribbon-Smith Corona H Series|10.00
Calculator TI-30xs 16 Digit|22.00
Solar Calculator|4.50
GED Series Calculator|13.50`],
    ['Cell', 'Miscellaneous', 'own', `Cooling Towel|2.00|Easier mornings on the hoe squad
Shave Mirror|7.50|More warning when officers come during a tattoo
Jersey Gloves-Cotton|0.85|Easier mornings on the hoe squad
Mug-Plastic|2.50
Bowl-Plastic|0.80
Spoon-Plastic|0.35
Battery AAA|0.55
ID Badge|0.65
Detergent-Simline|1.90
Detergent Crystal Clean|3.10
Padlock w/Key|17.00|Nobody gets into your locker
Handkerchief|1.50
Ear Plugs|0.20|Easier nights
Battery AA|1.95
Photo Album (18/20 sheet)|0.50|Easier nights, if you have family writing
Laces-54 inch White|1.80
Laces-45 inch White|1.50
Laces-Boot-54 inch Tan|1.40
Wash Cloths|1.45
Insoles-Double Thick Air Foam|3.80
Commissary Mesh Bag|4.00
Batteries-Asst Sizes|0.60
Reading Glasses-Asst Strength|3.25|Reading helps more`],
    ['Mail & art', 'Correspondence', 'write', `Stamps-Assorted|2.40|With envelopes. One letter home
Typing Paper (50 sheets)|4.50
Carbon Paper (25 sheets)|7.00
Writing Tablet 8x11 (50 sheet)|2.50
Bound Notebk 8x11 (80 sheet)|4.25
Mini Bound Notebk (100 sheet)|3.50
Pastel Memo (50 sheet)|5.00
Pen-Black "Property"|0.30
Pencil-Lead|0.15
Folder w/Pockets-Color (5pk)|4.50
Pencil Sharpener|0.75
Eraser-Pencil/Ink|2.00
Envelope-#10 Business|0.05
Manilla Envelope-Writ (2 pk)|1.25
Jumbo Envelope 18x23|1.75
Folder Storage 10x15|1.40
Dictionary (English)|7.50|Reading helps more
Dictionary (Spanish/English)|6.50|Reading helps more
Greeting Cards-Assorted|1.00|Send one home for a stamp`],
    ['Mail & art', 'Art supplies', 'art', `Adult Coloring Book (50 pg)|8.50
Mini Colored Pencils (24 pk)|2.40
Watercolor Pad 9 X 12|6.75
Illustration Boards (2 pk)|5.75
Drawing Pad 9 X 12|3.40
Protractor Ruler|0.75
Watercolor Paints (16 colors)|3.85
Colored Pencils (12 pk)|4.50`],
    ['Mail & art', 'Games', 'own', `Chess Set|9.00|Play in your own cell
Domino|7.45|Play in your own cell`],
    ['Medicine', 'OTC medications, vitamins, etc', 'med', `Vitamin-Calcium (100 tabs)|3.00
Vitamin-D|2.30
Vitamin-E 200 IU (100 tabs)|5.00
Vitamin-Multi No Iron (100 tabs)|3.25
Vitamin-C500 Complex (100 tabs)|2.75
Vitamin-Omega 3 (120 tabs)|7.50
Vitamin-Amino Acid (100 tabs)|5.95
Vitamin-Garlic/Oil (100 tabs)|3.50
Milk Thistle (60 tabs)|5.50
Chlorphen Tabs (24 tabs)|1.00
Ibutab-Ibuprofen (24 tabs)|3.50
Aspirin (24 tabs)|1.80
Cough Drops|1.25
Diamode-Anti Diarrheal (6 pks)|1.50
Artificial Tears Eye Drops-.5 oz|2.80
Laxative-Bisacodyl (25 tabs)|1.85
Hemorrhoid Ointment-2 oz|4.45
Triple Antibiotic Ointment-1 oz|2.10
Hydrocortisone Cream-1 oz|1.85
Omeprazole Acid Reduce (14 tab)|6.25
Calamine Lotion-6 oz|2.75
Stool Softener (25 tabs)|1.85
Acne Benzoyl 10%-1.5 oz|5.00
Loratadine Allergy (30 tabs)|2.50
Earwax Drops-15 ml|2.25
Monistat|10.00
Milk of Magnesia-4 oz|4.25
Pepto Bismuth (30 tabs)|2.75
Fiber Lax (90 tabs)|7.00
Tolnaftate Antifungal Cream-.5 oz|1.20
Simethicone Anti/Gas (36 tabs)|2.30
Nasal Moisturizing Spray-1.5 oz|2.00
Aspirin Free-APAP (24 tabs)|1.75
Terbinafine Antifungal Crm-.5 oz|8.25
Clotrimazole Antifungal Cream|1.25
Cetirizine Allergy (14 tabs)|2.50
Alcalak Antacid (24 tabs)|1.95
Nasacort Nasal Spray|20.00
Insect Repellent Lotion|5.50
Blistex Medicated Lip Balm|2.80
Cold-Eze Lozenges|10.50
Pepcid AC Acid Reducer 10mg|3.25
Advanced Probiotic Vitiman|8.50
Mentstrual Complete (Midol)|2.25
Sunscreen-SPF 50-8 oz|9.00`],
  ];
  // these five are money on the block, so they live in the old locker slots
  const CLASSIC = { 'Low Sodium Ramen Noodles': 'ramen', 'Columbian Coffee-4.5 oz': 'coffee', 'Tuna In Water-4.23 oz': 'tuna', 'White Rain 2pk 4oz Soap': 'soap', 'Stamps-Assorted': 'stamps' };
  const STREET = { ramen: 'Food, and the unofficial dollar', coffee: 'Everybody wants it', tuna: 'Muscle food', soap: 'Hygiene is respect in here' };
  const USES = { hyg: 7, med: 6, cond: 5, art: 8, write: 8 };
  // how much of the lock box one takes up
  function size(i) {
    const n = i.id, m = n.match(/(\d*\.?\d+) ?oz/), oz = m ? +m[1] : 0; if (i.kind === 'ice') return 0; if (/^Fan 9/.test(n)) return 14; if (/Typewriter/.test(n)) return 20; if (/Hot Pot/.test(n)) return 9; if (/^Radio/.test(n)) return 6; if (/Clip On Lamp|Chess Set|Thermal/.test(n)) return 4; if (i.cat === 'Shoes') return 7;
    if (/Paper \(50|Tablet|Notebk|Dictionary|Folder|Pad 9|Boards|Coloring|T-Shirts|Shorts|Mesh Bag|^Domino$/.test(n)) return 2; if (/100 bags/.test(n) || i.cat === 'Snacks' && oz >= 8) return 3; if (i.cat === 'Beverages') return 1; return oz >= 15 ? 3 : oz >= 8 ? 2 : 1;
  }
  const OUT = /^Fan 9|Typewriter|Hot Pot|^Radio|Clip On Lamp/; // one of each may stand on your shelf
  const ITEMS = [], BY = {}; LIST.forEach(function (c) { c[3].split('\n').forEach(function (l) { const p = l.split('|'), id = p[0], k = CLASSIC[id], it = { id: id, p: Math.round(+p[1] * 100), cat: c[1], tab: c[0], kind: c[2], note: p[2] || (k && STREET[k]) || '', inv: k || null }; if (/Dictionary/.test(id)) it.kind = 'own'; if (/Greeting/.test(id)) it.kind = 'card'; if (/Bags|Mix-|Milk-I|Hot Choc.*oz|Cappuccino-|Back Country|Sugar Free (Hot|Drink)/.test(id) && it.kind === 'drink') it.uses = 5; if (/1[0-9](\.\d+)? oz|20 oz|\(10 Pk\)|22 oz/.test(id) && /meal|snack|candy/.test(it.kind)) it.uses = 2; it.uses = it.uses || USES[it.kind] || 1; it.sz = size(it); ITEMS.push(it); BY[id] = it; }); });
  G.STORE = { items: ITEMS, by: BY };

  G.Store = function (x, A) {
    const S = x.S, C = {}, adj = x.adj, narr = x.narr, say = x.say, choose = x.choose, usd = G.usd;
    const goods = C.goods = function () { const s = S(); return s.goods || (s.goods = {}); }, has = C.has = function (re) { const g = goods(); return Object.keys(g).some(function (k) { return g[k] > 0 && re.test(k); }); };
    const left = function (id) { return Math.ceil((goods()[id] || 0) / BY[id].uses); }, use = function (id, n) { const g = goods(); g[id] -= n || 1; if (!(g[id] > 0)) delete g[id]; C.sync(); };
    C.count = function () { return Object.keys(goods()).reduce(function (a, k) { return a + (BY[k] ? left(k) : 0); }, 0); };
    // shoes you own set your speed
    C.sync = function () { const g = goods(); Object.keys(g).forEach(function (k) { if (!BY[k]) delete g[k]; }); G.shoes = has(/Hightop/) ? 1.12 : has(/Athletic|Rawlings/) ? 1.07 : 1; };
    const BOX = C.BOX = 100, INV = { ramen: 1, coffee: 2, tuna: 1, soap: 1, stamps: 0 };
    // space used: the shoes and shirt you wear and one of each appliance do not count
    C.space = function (cart) {
      let t = 0, worn = 0; const inv = S().inv, g = goods(), n = {}; for (const k in INV) t += (inv[k] || 0) * INV[k]; for (const k in g) if (BY[k]) n[k] = left(k); if (cart) for (const k in cart) { if (BY[k].inv) t += cart[k] * INV[BY[k].inv]; else n[k] = (n[k] || 0) + cart[k]; }
      for (const k in n) { const i = BY[k]; let c = n[k]; if (OUT.test(k)) c--; else if (i.cat === 'Shoes' && !worn && !/Shower/.test(k)) { worn = 1; c--; } else if (/^T-Shirts|^Cooling T|^Boxer|^Socks|^Gym/.test(k)) c--; t += Math.max(0, c) * i.sz; } return t;
    };
    const out = function (it) { if (it.inv || it.id === 'Colgate Toothpaste-6 oz') return false; let h = Math.floor(S().day / 7) * 131 + 7; for (let i = 0; i < it.id.length; i++) h = (h * 31 + it.id.charCodeAt(i)) % 9973; return h % 100 < 8; };
    C.storeDay = function () { return S().day % 7 === 3; }; C.ordered = function () { return S().ordered === S().day; };

    // ------------------------------------------------------------ the window
    // Resolves true if you bought something.
    C.open = function () {
      return new Promise(function (res) {
        const cart = {}, rows = $('shop-rows'), tabs = $('shop-tabs'), q = $('shop-q'), lv = A.custody.eff(), seg = lv === 'SEG', money = Math.round(S().money * 100); let tab = seg ? 'Hygiene' : 'Food', warn = '';
        const list = ITEMS.filter(function (i) { return !seg || /Hygiene|Medicine|Mail/.test(i.tab) && i.kind !== 'art' && !/Game/.test(i.cat); }).filter(function (i) { return lv !== 'G5' || i.cat !== 'Electrical' && i.kind !== 'ice'; }), names = list.reduce(function (a, i) { if (a.indexOf(i.tab) < 0) a.push(i.tab); return a; }, []);
        const total = function () { let t = 0; for (const k in cart) t += cart[k] * BY[k].p; return t; }, count = function () { let t = 0; for (const k in cart) t += cart[k]; return t; };
        const own = function (i) { return i.inv ? S().inv[i.inv] : goods()[i.id] ? left(i.id) : 0; };
        const row = function (i) {
          const n = cart[i.id] || 0, gone = out(i), r = el('div', 'pl' + (n ? ' in' : '') + (gone ? ' gone' : '')), nm = el('span', 'pn', i.id), h = own(i); if (i.note || h) nm.appendChild(el('small', '', (i.note || '') + (h ? (i.note ? '. ' : '') + 'You have ' + h : ''))); r.append(nm, el('span', 'pp', (i.p / 100).toFixed(2))); if (gone) { r.appendChild(el('span', 'po', 'Out')); return r; }
          const st = el('span', 'ps'), mk = function (t, lab, f) { const b = el('button', 'q', t); b.type = 'button'; b.setAttribute('aria-label', lab + ' ' + i.id); b.onclick = f; return b; }, num = el('b', '', n); num.setAttribute('aria-live', 'polite');
          const set = function (d) { const v = (cart[i.id] || 0) + d; if (v < 0) return; if (d > 0) { const t = total() + i.p; if (t > money) { warn = 'You are ' + usd((t - money) / 100) + ' short for that.'; G.sfx.bad(); return foot(); } } if (v) cart[i.id] = v; else delete cart[i.id]; num.textContent = v; r.classList.toggle('in', v > 0); foot(); };
          st.append(mk('−', 'less', function () { set(-1); }), num, mk('+', 'more', function () { set(1); })); r.appendChild(st); return r;
        };
        const foot = function () { const t = total(), box = $('shop-total'); box.textContent = ''; [['On your books', usd(money / 100)], ['This order', usd(t / 100) + (count() ? ' (' + count() + ')' : '')], ['Left after', usd((money - t) / 100)], ['Lock box', C.space(cart) + ' of ' + BOX]].forEach(function (z) { const e = el('div'); e.append(el('span', '', z[0]), el('b', '', z[1])); box.appendChild(e); }); const sp = C.space(cart); box.lastChild.classList.toggle('over', sp > BOX); $('shop-warn').textContent = warn || (sp > BOX ? 'This won\'t all fit in your lock box. Anything left out can get you a case.' : ''); warn = ''; $('shop-buy').textContent = t ? 'Check out · ' + usd(t / 100) : 'Leave with nothing'; };
        const draw = function () {
          const s = q.value.trim().toLowerCase(), show = tab === 'Order' ? list.filter(function (i) { return cart[i.id]; }) : list.filter(function (i) { return s ? (i.id + ' ' + i.cat).toLowerCase().indexOf(s) >= 0 : i.tab === tab; }); rows.textContent = ''; let cat = null, box = null; show.forEach(function (i) { if (i.cat !== cat) { cat = i.cat; box = el('section', 'pc-cat'); box.appendChild(el('h4', '', cat)); rows.appendChild(box); } box.appendChild(row(i)); }); if (!show.length) rows.appendChild(el('p', 'none', tab === 'Order' && !s ? 'Your order slip is blank.' : 'Nothing on the list matches that.'));
          tabs.textContent = ''; names.concat('Order').forEach(function (n) { const b = el('button', 'tb' + (n === tab && !s ? ' on' : ''), n === 'Order' ? 'Your order' : n); b.type = 'button'; b.setAttribute('aria-pressed', n === tab && !s); b.onclick = function () { tab = n; q.value = ''; G.sfx.blip(); draw(); $('shop-list').scrollTop = 0; }; tabs.appendChild(b); }); foot();
        };
        q.value = ''; q.oninput = function () { if (tab === 'Order') tab = names[0]; draw(); }; $('shop-lead').textContent = 'One order a week. Whatever you buy has to fit in your lock box. Some items are not available at every commissary.'; draw(); $('shop').hidden = false; G.gameKey = function () { return true; };
        $('shop-buy').onclick = function () {
          const t = total(), any = t > 0; for (const k in cart) { const i = BY[k]; if (i.inv) S().inv[i.inv] += cart[k]; else goods()[k] = (goods()[k] || 0) + cart[k] * i.uses; } S().money = (money - t) / 100; if (any) S().ordered = S().day; C.sync(); if (any && C.space() > BOX) x.caption('Your lock box won\'t close. Eat it, give it away or sell it before an officer sees it.', 7000); G.gameKey = null; $('shop').hidden = true; x.hud(); res(any);
        };
      });
    };
    // men who can't walk to the window fill out a slip in the cell
    C.slip = async function () { x.closeDialog(); const any = await C.open(); if (any) await narr(A.custody.eff() === 'G4' ? `You hand the slip to the officer. The bag comes back an hour later, stapled shut, with your number on it.` : `The slip goes out through the slot. After supper a paper bag comes in through it, one item at a time.`); };

    // ------------------------------------------------------------ the locker
    const eat = function (kind, h, m) { const d = S().done, n = d['e_' + kind] = (d['e_' + kind] || 0) + 1, f = [1, 0.5, 0.25][n - 1] || 0, a = Math.round(h * f), b = Math.round(m * f); if (a) adj('health', a); if (b) adj('mind', b); if (!a && !b) x.toast('You are full', ''); };
    const HOT = function () { return has(/Hot Pot/) ? 1 : 0; }, once = function (k) { const d = S().done; if (d['g_' + k]) return false; d['g_' + k] = true; return true; };
    const ACT = { meal: 'Eat', snack: 'Eat', candy: 'Eat', ice: 'Eat', drink: 'Drink', cond: '', hyg: 'Use', med: 'Take', art: 'Draw', write: 'Write', card: 'Send', own: '', faith: '' };
    async function consume(id) {
      const i = BY[id], k = i.kind; if (k === 'meal') { use(id); S().done.ate = true; eat('meal', 5 + HOT(), 2); } if (k === 'snack') { use(id); eat('snack', 1, 3); } if (k === 'candy') { use(id); eat('candy', 0, 3); } if (k === 'ice') { use(id); eat('ice', 0, 6); } if (k === 'drink') { use(id); eat('drink', 1, /Coffee|Cappuccino/.test(id) ? 3 + HOT() : 2); }
      if (k === 'hyg') { const n = S().done.hyg = (S().done.hyg || 0) + 1; use(id); if (n <= 2) adj('trust', 1); else x.toast('You are as clean as you are going to get', ''); } if (k === 'med') { const vit = /Vitamin|Thistle|Vitiman|Fiber/.test(id); if (!once(vit ? 'vit' : 'med')) return x.toast('That is enough for one day', ''); use(id); adj('health', vit ? 2 : S().stats.health < 60 ? 6 : 3); }
      if (k === 'write') { if (!once('write')) return x.toast('You have written enough today', ''); use(id); adj('mind', 2); } if (k === 'art') { if (!once('art')) return x.toast('Your hand is tired. Tomorrow', ''); use(id); adj('mind', 3); if (Math.random() < 0.45) { const n = 2 + (Math.random() * 4 | 0); x.item('ramen', n); C.closeLocker(); await narr(`Somebody sees it over your shoulder and wants one of his daughter, from a photograph. ${n} soups.`); return true; } }
      if (k === 'card') { if (S().inv.stamps < 1) return x.toast('You need a stamp', 'bad'); use(id); x.item('stamps', -1); S().flags.family = (S().flags.family || 0) + 1; adj('mind', 6); }
    }
    C.closeLocker = function () { A.ui.closeSheet(); $('g-body').className = ''; };
    const spread = function () { const g = goods(), f = function (t) { return Object.keys(g).find(function (k) { return g[k] > 0 && t(BY[k]); }); }; return { meat: S().inv.tuna > 0 ? '*tuna' : f(function (i) { return i.cat === 'Packaged meat'; }), chip: f(function (i) { return /Chips|Pork Skins|Cracker|Tortilla|Cheese Puffs|Cheese Curl|Potato Skins/.test(i.id); }), sauce: f(function (i) { return i.kind === 'cond' && /Hot Sauce|Cheese|Queso|Salsa|BBQ|Ranch|Garlic|Onion|Seasoning/.test(i.id); }) }; };
    C.locker = function () {
      return new Promise(function (res) {
        const inv = S().inv, d = S().done;
        const end = function () { G.gameKey = null; C.closeLocker(); res(); };
        const draw = function () {
          A.ui.sheet('YOUR LOCK BOX'); const b = $('g-body'); b.className = 'lk'; const sp = C.space(), mt = el('div', 'boxm' + (sp > BOX ? ' over' : '')), fl = el('i'); fl.appendChild(el('b')).style.width = Math.min(100, sp / BOX * 100) + '%'; mt.append(el('span', '', sp > BOX ? 'Over by ' + (sp - BOX) + '. It won\'t close' : sp + ' of ' + BOX + ' full'), fl); b.appendChild(mt); const g = goods(), add = function (h) { const s = el('section', 'pc-cat'); s.appendChild(el('h4', '', h)); b.appendChild(s); return s; }, row = function (s, name, n, note, act, f) { const r = el('div', 'pl'), nm = el('span', 'pn', name); if (note) nm.appendChild(el('small', '', note)); r.append(nm, el('span', 'pp', '×' + n)); if (act) { const a = el('button', 'use', act); a.type = 'button'; a.setAttribute('aria-label', act + ' ' + name); a.onclick = f; r.appendChild(a); } else r.appendChild(el('span', 'use off', 'Kept')); s.appendChild(r); };
          const c = [['ramen', 'Ramen', 'Eat'], ['coffee', 'Coffee', 'Drink'], ['tuna', 'Tuna in water', 'Eat'], ['soap', 'Soap', 'Wash up'], ['stamps', 'Stamps and envelopes', '']].filter(function (k) { return inv[k[0]] > 0; });
          if (c.length) { const s = add('Good as money'); c.forEach(function (k) { row(s, k[1], inv[k[0]], '', d['u_' + k[0]] ? '' : k[2], async function () { if (k[0] === 'tuna') { x.item('tuna', -1); d.ate = true; eat('meal', 5, 1); } else { d['u_' + k[0]] = true; x.item(k[0], -1); if (k[0] === 'ramen') adj('health', 3 + HOT()); if (k[0] === 'coffee') adj('mind', 3 + HOT()); if (k[0] === 'soap') adj('trust', 2); } draw(); }); }); }
          let cat = null, s = null; ITEMS.forEach(function (i) { if (!g[i.id]) return; if (i.cat !== cat) { cat = i.cat; s = add(cat); } row(s, i.id, left(i.id), i.note, i.kind === 'cond' ? '' : ACT[i.kind], async function () { if (await consume(i.id) === true) return res(); draw(); }); }); if (!c.length && !s) A.ui.line('Empty. A steel box with your number on it.');
          const z = spread(), can = has(/Hot Pot/) && inv.ramen > 0 && z.meat && z.chip && !d.spread, bx = $('g-btns'), mk = function (t, f) { const q = el('button', 'choice', t); q.type = 'button'; q.onclick = f; bx.appendChild(q); }; if (can) mk('Cook a spread: soup, ' + (z.meat === '*tuna' ? 'tuna' : z.meat.split('-')[0].toLowerCase()) + ' and ' + z.chip.split('-')[0].toLowerCase() + (z.sauce ? ', with ' + z.sauce.split('-')[0].toLowerCase() : ''), async function () { d.spread = d.ate = true; x.item('ramen', -1); if (z.meat === '*tuna') x.item('tuna', -1); else use(z.meat); use(z.chip); if (z.sauce) use(z.sauce); C.closeLocker(); G.gameKey = null; await narr(`Crushed, soaked, mixed in the hot pot and turned out on a clean bag. It smells like somebody's kitchen. Two men appear at your door holding spoons.`); const r = A.custody.locked() ? 'alone' : await choose([{ id: 'share', t: 'Share it' }, { id: 'alone', t: 'Eat it all yourself' }]); adj('health', 6); adj('mind', z.sauce ? 7 : 5); if (r === 'share') { adj('trust', 3); if (A.custody.home().house === 'blk') S().bond.raymond = Math.min(100, S().bond.raymond + 1); } res(); }); mk('Close the box', end); G.gameKey = function (e) { if (e.code === 'Escape') end(); return true; };
        }; draw();
      });
    };
    // an officer looks in every so often. What doesn't fit is a case, and it goes with him
    C.inspect = async function (sure) {
      const over = C.space() - BOX; if (over <= 0 || !sure && Math.random() > Math.min(0.85, 0.3 + over / 90)) return; await narr(x.pick([`"Reed. What's all this on your bunk?" The lid of your lock box is standing open on its own.`, `Compliance check. One officer, one clipboard, and a rule: if it doesn't fit in the box, you don't own it.`]));
      const c = await choose([{ id: 'a', t: 'Let him take what doesn\'t fit' }, { id: 'b', t: '"Man, that\'s all paid for."' }]); const lost = [], g = goods(); for (let n = 0; n < 600 && C.space() > BOX; n++) { // always whatever frees the most room
        const now = C.space(); let best = null, bv = 0; if (S().inv.ramen > 0) { best = '*'; bv = 1; } Object.keys(g).forEach(function (k) { const h = g[k], u = Math.min(h, BY[k] ? BY[k].uses : h); if (h - u > 0) g[k] = h - u; else delete g[k]; const f = now - C.space(); g[k] = h; if (f > bv) { bv = f; best = k; } }); if (!best) break;
        if (best === '*') { const q = Math.min(S().inv.ramen, now - BOX); S().inv.ramen -= q; lost.push(q + ' soups'); } else { use(best, Math.min(g[best], BY[best].uses)); if (lost.indexOf(best) < 0) lost.push(best); }
      }
      x.hud(); await narr(`He bags it up: ${lost.slice(0, 3).map(function (l) { return l.split('-')[0]; }).join(', ')}${lost.length > 3 ? ' and more' : ''}.`); A.custody.case('Excess property', 1); if (c === 'b') { await narr(`"Then you paid for a case, too."`); adj('heat', 3); }
    };
    // -------------------------------------------- what your things do for you
    C.night = function () { let m = 0; if (has(/^Radio/)) m += 1 + (has(/Headphones|Earbud/) ? 1 : 0); if (has(/Ear Plugs/)) m++; if (has(/Photo Album/) && S().flags.family) m++; const g = goods(); if (Object.keys(g).some(function (k) { return BY[k] && BY[k].kind === 'faith'; })) m++; if (m) adj('mind', Math.min(3, m)); if (has(/^Fan |Thermal/)) adj('health', 1); Object.keys(g).forEach(function (k) { if (BY[k] && BY[k].kind === 'ice') delete g[k]; }); };
    C.read = function () { return (has(/Clip On Lamp/) ? 1 : 0) + (has(/Reading Glasses/) ? 1 : 0) + (has(/Dictionary/) ? 1 : 0); }; C.field = function () { return Math.min(2, (has(/Work Boots/) ? 1 : 0) + (has(/Cooling|Jersey Gloves/) ? 1 : 0)); };

    // --------------------------------------------- giving and selling to men
    const edible = function () { const g = goods(); return Object.keys(g).filter(function (k) { return BY[k] && ['meal', 'snack', 'candy', 'drink', 'cond', 'hyg', 'med', 'art', 'own', 'faith', 'ice'].indexOf(BY[k].kind) >= 0; }); };
    const pickItem = function (title, tag) { return new Promise(function (res) { A.ui.sheet(title); const b = $('g-body'); b.className = 'lk'; let cat = null, s = null; ITEMS.forEach(function (i) { if (edible().indexOf(i.id) < 0) return; if (i.cat !== cat) { cat = i.cat; s = el('section', 'pc-cat'); s.appendChild(el('h4', '', cat)); b.appendChild(s); } const r = el('div', 'pl'), a = el('button', 'use', tag(i)); a.type = 'button'; a.onclick = function () { C.closeLocker(); G.gameKey = null; res(i); }; r.append(el('span', 'pn', i.id), el('span', 'pp', '×' + left(i.id)), a); s.appendChild(r); }); A.ui.buttons([{ id: 0, t: 'Never mind' }]).then(function () { C.closeLocker(); res(null); }); }); };
    const soups = function (i) { return Math.max(1, Math.min(40, Math.floor(i.p / 40 * 0.8))); };
    C.opts = function (k) { if (!edible().length || k === 'cutter' && S().flags.enemy) return []; const a = []; if (!S().done['gift_' + k]) a.push({ id: 'G_gift', t: 'Give him something from your locker' }); if (!S().done['gs_' + k]) a.push({ id: 'G_sell', t: 'Sell him something from your locker' }); return a; };
    C.act = async function (k, c) {
      const N = A.ledger.nameOf(k), sell = c === 'G_sell', i = await pickItem((sell ? 'SELL TO ' : 'GIVE TO ') + N.toUpperCase(), function (z) { return sell ? soups(z) + (soups(z) === 1 ? ' soup' : ' soups') : 'Give'; }); if (!i) return; use(i.id, Math.min(goods()[i.id], i.uses)); S().done[(sell ? 'gs_' : 'gift_') + k] = true;
      if (sell) { const n = soups(i); x.item('ramen', n); x.toast('+' + n + (n === 1 ? ' soup' : ' soups'), 'good'); await say(N, x.pick([`That'll do.`, `You always got the good stuff.`, `Pleasure.`])); return; }
      A.ledger.trust(k, Math.max(2, Math.min(12, Math.round(i.p / 60)))); if (k === 'nathan' || k === 'raymond') S().bond[k] = Math.min(100, S().bond[k] + Math.max(1, Math.min(4, Math.round(i.p / 200)))); await say(N, x.pick([`What do I owe you?`, `For me? Huh.`, `You didn't have to do that. I'm taking it, though.`])); if (Math.random() < 0.4) await say('Stefan', `Nothing. Eat it.`);
    };
    // the cellmate and the board you bought
    C.games = async function () { const c = await choose([{ id: 'chess', t: 'Chess', if: has(/^Chess Set/) }, { id: 'dominoes', t: 'Dominoes', if: has(/^Domino$/) }, { id: 'no', t: 'Leave it' }]); if (c === 'no') return; const alone = A.custody.home().house !== 'blk'; await x.spend(async function () { const r = await A.tables[c](alone ? 'Next door' : 'Raymond', { soft: true }); A.ui.closeSheet(); A.bump('cards'); A.gain('cards', 'mind', r > 0 ? 6 : 4); if (!alone) S().bond.raymond = Math.min(100, S().bond.raymond + 1); }); };
    return C;
  };
})();
