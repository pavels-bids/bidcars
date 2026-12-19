/* Sample data for the BidCars home page. Replace with API responses in production. */
window.BIDCARS_DATA = (function () {
  'use strict';

  var D = 86400, H = 3600;

  /* Make logos are loaded from the live site. Makes not listed here show their initials,
     unless a file exists at assets/makes/<slug>.png. */
  var MAKE_LOGO_BASE = 'https://bid.cars/img/upd/car_logos/';
  var MAKE_LOGOS = {
    'Acura': 'acura.svg',
    'Alfa Romeo': 'alfaromeo.svg',
    'Aston Martin': 'aston-martin.svg',
    'Audi': 'audi.svg',
    'Bentley': 'bentley.svg',
    'BMW': 'bmw.svg',
    'Cadillac': 'cadillac.svg',
    'Chevrolet': 'chevrolet.svg',
    'Chrysler': 'chrysler.svg',
    'Dodge': 'dodge.svg',
    'Ferrari': 'ferrari.svg',
    'Fiat': 'fiat.svg',
    'Ford': 'ford.svg',
    'GMC': 'gmc.svg',
    'Honda': 'honda.svg',
    'Hyundai': 'hyundai.svg',
    'Infiniti': 'infiniti.svg',
    'Jaguar': 'jaguar.svg',
    'Jeep': 'jeep.svg',
    'KIA': 'kia.svg',
    'Lamborghini': 'lamborghini.svg',
    'Land Rover': 'landrover.svg',
    'Lexus': 'lexus.svg',
    'Maybach': 'maybach.svg',
    'Mazda': 'mazda.svg',
    'Mclaren': 'mclaren.svg',
    'Mercedes-Benz': 'mercedes.svg',
    'Mini': 'mini.svg',
    'Mitsubishi': 'mitsubishi.svg',
    'Nissan': 'nissan.svg',
    'Porsche': 'porsche.svg',
    'Rolls-Royce': 'rollsroyce.svg',
    'Smart': 'smart.svg',
    'Subaru': 'subaru.svg',
    'Suzuki': 'suzuki-logo.svg',
    'Tesla': 'tesla.svg',
    'Toyota': 'toyota.svg',
    'Triumph': 'triumph_m.svg',
    'Volkswagen': 'volkswagen.svg',
    'Volvo': 'volvo.svg',
    'Harley-Davidson': 'harleydavidson.svg',
    'Renault': 'renault.svg',
    'Aprilia': 'aprilia_m.svg',
    'Ducati': 'ducati_m.svg',
    'Kawasaki': 'kawasaki_m.svg',
    'KTM': 'ktm-racing.svg',
    'Yamaha': 'yamaha_m.svg',
    'Arctic Cat': 'arctic_cat.svg',
    'Can-Am': 'can_am.svg',
    'Polaris': 'polaris_m.svg'
  };

  var MAKES = ['Acura', 'Alfa Romeo', 'American Motors', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Bugatti', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler', 'Datsun', 'Dodge', 'Eagle', 'Ferrari', 'Fiat', 'Fisker', 'Ford', 'Genesis', 'GEO', 'GMC', 'Honda', 'Hummer', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'KIA', 'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Lotus', 'Maserati', 'Maybach', 'Mazda', 'Mclaren', 'Mercedes-Benz', 'Mercury', 'MG', 'MGB', 'Mini', 'Mitsubishi', 'Nissan', 'Oldsmobile', 'Packard', 'Plymouth', 'Polestar', 'Pontiac', 'Porsche', 'RAM', 'Rolls-Royce', 'Saab', 'Saturn', 'Scion', 'Smart', 'Studebaker', 'Subaru', 'Suzuki', 'Tesla', 'Toyota', 'Triumph', 'Volkswagen', 'Volvo'];

  var POPULAR = ['BMW', 'Ford', 'Toyota', 'Chevrolet', 'Mercedes-Benz', 'Tesla', 'Audi', 'Honda', 'Jeep', 'Porsche', 'Land Rover', 'Lexus'];

  var MODELS = {
    'BMW': { pop: ['X5', '3 Series', '5 Series', 'X3', 'M4'], all: ['2 Series', '3 Series', '4 Series', '5 Series', '7 Series', '8 Series', 'i3', 'i4', 'iX', 'M2', 'M3', 'M4', 'M5', 'X1', 'X3', 'X4', 'X5', 'X6', 'X7', 'Z4'] },
    'Ford': { pop: ['Mustang', 'F-150', 'Bronco', 'Explorer'], all: ['Bronco', 'Bronco Sport', 'Edge', 'Escape', 'Expedition', 'Explorer', 'F-150', 'F-250', 'Fusion', 'Maverick', 'Mustang', 'Mustang Mach-E', 'Ranger', 'Transit'] },
    'Toyota': { pop: ['Camry', 'RAV4', 'Tacoma', 'Highlander'], all: ['4Runner', 'Camry', 'Corolla', 'Highlander', 'Land Cruiser', 'Prius', 'RAV4', 'Sequoia', 'Sienna', 'Supra', 'Tacoma', 'Tundra'] },
    'Tesla': { pop: ['Model 3', 'Model Y'], all: ['Cybertruck', 'Model 3', 'Model S', 'Model X', 'Model Y'] },
    'Porsche': { pop: ['911', 'Cayenne', 'Macan', 'Taycan'], all: ['718 Boxster', '718 Cayman', '911', 'Cayenne', 'Macan', 'Panamera', 'Taycan'] },
    'Mercedes-Benz': { pop: ['C-Class', 'E-Class', 'GLE', 'G-Class'], all: ['A-Class', 'C-Class', 'CLA', 'E-Class', 'EQS', 'G-Class', 'GLA', 'GLC', 'GLE', 'GLS', 'S-Class', 'Sprinter'] },
    'Chevrolet': { pop: ['Camaro', 'Corvette', 'Silverado 1500', 'Tahoe'], all: ['Blazer', 'Camaro', 'Colorado', 'Corvette', 'Equinox', 'Malibu', 'Silverado 1500', 'Suburban', 'Tahoe', 'Traverse'] },
    'Audi': { pop: ['A4', 'Q5', 'Q7', 'A6'], all: ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'e-tron', 'Q3', 'Q5', 'Q7', 'Q8', 'RS 5', 'S4'] },
    'Land Rover': { pop: ['Range Rover Sport', 'Defender', 'Range Rover'], all: ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Evoque', 'Range Rover Sport', 'Range Rover Velar'] },
    'Jeep': { pop: ['Wrangler', 'Grand Cherokee', 'Gladiator'], all: ['Cherokee', 'Compass', 'Gladiator', 'Grand Cherokee', 'Renegade', 'Wrangler'] },
    'Honda': { pop: ['Accord', 'Civic', 'CR-V'], all: ['Accord', 'Civic', 'CR-V', 'HR-V', 'Odyssey', 'Pilot', 'Ridgeline'] },
    'Lexus': { pop: ['RX', 'ES', 'GX'], all: ['ES', 'GX', 'IS', 'LX', 'NX', 'RX', 'UX'] }
  };

  var VEHICLE_TYPES = [['auto', 'Automobile'], ['moto', 'Motorcycle'], ['atv', 'ATV']];
  var MORE_TYPES = [['personal-watercraft', 'Personal Watercraft'], ['snowmobile', 'Snowmobile'], ['boat', 'Boat'], ['trailer', 'Trailer'], ['travel-trailer', 'Travel Trailer'], ['motor-home', 'Motor Home'], ['emergency-equipment', 'Emergency Equipment'], ['heavy-equipment', 'Heavy Equipment'], ['farm-equipment', 'Farm Equipment'], ['forestry-equipment', 'Forestry Equipment'], ['bus', 'Bus'], ['truck', 'Truck']];

  /* Generations per make and model: [name, first year, last year]. Models without an entry
     fall back to the generic year quick picks. */
  var GENERATIONS = {
    'BMW': {
      'M3': [['E30', 1986, 1991], ['E36', 1992, 1999], ['E46', 2000, 2006], ['E90, E91, E92, E93', 2008, 2013], ['F30, F31, F80', 2015, 2018], ['G20, G21', 2021, 2025], ['Following', 2026, 2026]],
      'X5': [['E53', 2000, 2006], ['E70', 2007, 2013], ['F15', 2014, 2018], ['G05', 2019, 2026]]
    },
    'Porsche': { '911': [['996', 1999, 2004], ['997', 2005, 2012], ['991', 2012, 2019], ['992', 2020, 2026]] },
    'Ford': { 'Mustang': [['SN95', 1994, 2004], ['S197', 2005, 2014], ['S550', 2015, 2023], ['S650', 2024, 2026]] },
    'Land Rover': { 'Range Rover Sport': [['L320', 2005, 2013], ['L494', 2014, 2022], ['L461', 2023, 2026]] }
  };

  /* "Popular makes" section: [make, lots available] per vehicle type. Counts are sample numbers. */
  var POPULAR_MAKES = {
    auto: [['Acura', 1204], ['Alfa Romeo', 212], ['Aston Martin', 38], ['Audi', 3120], ['Bentley', 74], ['BMW', 6418], ['Cadillac', 1530], ['Chevrolet', 12840], ['Chrysler', 1105], ['Dodge', 5260],
      ['Ferrari', 41], ['Fiat', 186], ['Ford', 15970], ['GMC', 3015], ['Honda', 9880], ['Hyundai', 6240], ['Infiniti', 1488], ['Jaguar', 402], ['Jeep', 5730], ['KIA', 5905],
      ['Lamborghini', 29], ['Land Rover', 1362], ['Lexus', 2674], ['Maybach', 12], ['Mazda', 2390], ['Mclaren', 17], ['Mercedes-Benz', 5512], ['Mini', 640], ['Mitsubishi', 1144], ['Nissan', 9126],
      ['Porsche', 918], ['Renault', 9], ['Rolls-Royce', 21], ['Smart', 33], ['Subaru', 3350], ['Suzuki', 96], ['Tesla', 4208], ['Toyota', 13460], ['Volkswagen', 3890], ['Volvo', 1276]],
    moto: [['Aprilia', 44], ['Ducati', 168], ['Harley-Davidson', 2140], ['Honda', 890], ['Kawasaki', 742], ['KTM', 205], ['Suzuki', 518], ['Triumph', 176], ['Yamaha', 804]],
    atv: [['Arctic Cat', 62], ['Can-Am', 418], ['Honda', 233], ['Kawasaki', 150], ['Polaris', 640], ['Yamaha', 187]]
  };

  /* Logistics gallery: photos are loaded from the live site. They run as an endless slideshow; clicking one opens the viewer. [file, caption] */
  var GALLERY_BASE = 'https://bid.cars/img/upd/home/';
  var GALLERY = [
    ['img14.jpg', 'Container unloading'], ['img22.jpg', 'Road transport'], ['img13.jpg', 'Loading cars into the container'], ['img19.jpg', 'Our car carriers'],
    ['img17.jpg', 'Car carrier on the road'], ['img16.jpg', ''], ['img23.jpg', 'BidCars at a motor show'], ['img12.jpg', ''], ['img11.jpg', ''],
    ['img10.jpg', 'BidCars at an event'], ['img15.jpg', ''], ['img18.jpg', ''], ['img24.jpg', 'BidCars at a motor show']
  ];

  /* Makes shown as large tiles at the top of the Popular makes section, per vehicle type.
     Everything else in POPULAR_MAKES goes into the A-Z list below them. */
  var FEATURED_MAKES = {
    auto: ['Ford', 'Toyota', 'Chevrolet', 'Honda', 'Nissan', 'BMW', 'Hyundai', 'KIA', 'Mercedes-Benz', 'Tesla', 'Volkswagen', 'Audi', 'Volvo', 'Porsche'],
    moto: ['Harley-Davidson', 'Honda', 'Yamaha', 'Kawasaki'],
    atv: ['Polaris', 'Can-Am', 'Honda']
  };

  var RECENT = [
    { make: 'Porsche', model: '911', from: 2012, to: 2019, gen: '991' },
    { make: 'BMW', model: 'X5', from: 2019, to: 2023 },
    { make: 'Land Rover', model: 'Range Rover Sport', from: 2020, to: null },
    { make: 'Ford', model: 'Mustang', from: 2015, to: 2020 }
  ];

  /* id: [title, auction, seconds left, bid, buy now, photo folder (5 photos) or null,
          damage, run status, location, odometer, fuel/gearbox, engine/drive, video, 360] */
  var L = {
    monte: ['1985 Chevrolet Monte Carlo', 'Copart', 8 * D + 3 * H + 566, '$525', '$10,000', null, 'Rear end', 'Run & drive', 'Dallas, TX', '84,210 mi', 'Gas · Automatic', '5.0L V8 · RWD', true, false],
    f100: ['1971 Ford F-100', 'IAAI', D + 5 * H + 1067, '$1,950', null, null, 'Minor dents', 'Stationary', 'Phoenix, AZ', '112,480 mi', 'Gas · Manual', '5.0L V8 · RWD', false, true],
    charger: ['1969 Dodge Charger', 'Copart', D + 4 * H + 566, '$12,200', null, null, 'All over', 'Stationary', 'Atlanta, GA', '67,300 mi', 'Gas · Automatic', '7.2L V8 · RWD', true, false],
    bronco: ['1974 Ford Bronco', 'IAAI', 3 * D + 2 * H + 900, '$12,300', null, null, 'Normal wear', 'Run & drive', 'Denver, CO', '98,115 mi', 'Gas · Manual', '5.0L V8 · 4WD', false, true],
    mgb: ['1974 MGB Roadster', 'Copart', D + 5 * H + 2867, '$9,800', null, null, 'Front end', 'Stationary', 'Miami, FL', '54,020 mi', 'Gas · Manual', '1.8L I4 · RWD', false, false],
    flhx: ['2025 Harley-Davidson FLHX', 'IAAI', D + 2 * H + 566, '$4,650', '$7,500', null, 'Side', 'Run & drive', 'Orlando, FL', '1,204 mi', 'Gas · Manual', '1.9L V-twin', true, false],
    flhtk12: ['2012 Harley-Davidson FLHTK', 'Copart', 3 * H + 566, '$3,900', null, null, 'Front end', 'Stationary', 'Houston, TX', '31,870 mi', 'Gas · Manual', '1.7L V-twin', false, false],
    flhtk20: ['2020 Harley-Davidson FLHTK', 'IAAI', D + 2 * H + 1067, '$1,650', null, null, 'All over', 'Stationary', 'Nashville, TN', '12,655 mi', 'Gas · Manual', '1.9L V-twin', false, false],
    flsl: ['2020 Harley-Davidson FLSL', 'Copart', 3 * D + 3 * H + 566, '$1,400', '$3,375', null, 'Minor dents', 'Run & drive', 'San Diego, CA', '8,410 mi', 'Gas · Manual', '1.7L V-twin', false, false],
    fxlrs: ['2024 Harley-Davidson FXLRS', 'IAAI', 2 * D + 2 * H + 566, '$2,150', null, null, 'Rear end', 'Run & drive', 'Tampa, FL', '2,960 mi', 'Gas · Manual', '1.9L V-twin', false, true],
    ff: ['2016 Ferrari FF', 'Copart', 5 * H + 566, '$51,000', null, null, 'Front end', 'Run & drive', 'Los Angeles, CA', '22,145 mi', 'Gas · Automatic', '6.3L V12 · AWD', true, true],
    huracan: ['2019 Lamborghini Huracan', 'IAAI', 7 * D + 3 * H + 566, '$45,250', null, null, 'Front end', 'Stationary', 'Miami, FL', '9,870 mi', 'Gas · Automatic', '5.2L V10 · AWD', true, false],
    aventador: ['2018 Lamborghini Aventador', 'Copart', 9 * H + 300, '$32,750', null, null, 'Side', 'Stationary', 'Las Vegas, NV', '14,302 mi', 'Gas · Automatic', '6.5L V12 · AWD', false, true],
    urus: ['2019 Lamborghini Urus', 'IAAI', 2 * D + 23 * H + 2366, '$35,250', '$58,000', null, 'Front end', 'Run & drive', 'Newark, NJ', '38,560 mi', 'Gas · Automatic', '4.0L V8 · AWD', true, true],
    mclaren: ['2023 Mclaren GT', 'Copart', 4 * D + 566, '$0', '$72,000', null, 'Rear end', 'Run & drive', 'Chicago, IL', '4,118 mi', 'Gas · Automatic', '4.0L V8 · RWD', true, false],
    m3: ['2026 BMW M3 Competition xDrive', 'IAAI', D + 3 * H + 572, '$8,100', '$49,575', 'bmw-m3', 'Side', 'Run & drive', 'Dallas, TX', '3,420 mi', 'Gas · Automatic', '3.0L I6 · AWD', true, true],
    g63: ['2027 Mercedes-Benz G-Class 63 AMG', 'Copart', D + 5 * H + 2355, '$81,000', null, 'mercedes-g63', 'Front end', 'Stationary', 'Fort Worth, TX', '1,150 mi', 'Gas · Automatic', '4.0L V8 · AWD', true, false]
  };

  var LOTS = {};
  Object.keys(L).forEach(function (id) {
    var a = L[id];
    LOTS[id] = { id: id, title: a[0], auction: a[1], left: a[2], bid: a[3], buyNow: a[4], photoDir: a[5], photoCount: a[5] ? 5 : 0, damage: a[6], run: a[7], location: a[8], odometer: a[9], fuel: a[10], engine: a[11], video: a[12], view360: a[13] };
  });

  var SECTIONS = [
    { id: 'popular', title: 'Most popular', count: null, periods: { today: ['huracan', 'm3', 'urus', 'flhx', 'g63', 'aventador'], week: ['ff', 'mclaren', 'monte', 'huracan', 'fxlrs', 'bronco'] } },
    { id: 'classics', title: 'American Classic Cars', count: '486', lots: ['monte', 'f100', 'charger', 'bronco', 'mgb'] },
    { id: 'harley', title: 'Motorcycle Harley-Davidson', count: '404', lots: ['flhx', 'flhtk12', 'flhtk20', 'flsl', 'fxlrs'] },
    { id: 'supercars', title: 'Supercars', count: null, lots: ['ff', 'huracan', 'aventador', 'urus', 'mclaren'] },
    { id: 'thursday', title: 'Auction Thursday', count: '41 555', lots: ['f100', 'flhtk12', 'urus', 'mgb', 'flhtk20', 'aventador'] },
    { id: 'buynow', title: 'Buy Now Inventory', count: '36 023', lots: ['monte', 'mclaren', 'flhx', 'm3', 'urus', 'flsl'] }
  ];

  /* Vehicles delivered, shown in the hero counter. Only the 2026 figure is real; the other periods are SAMPLE numbers to replace. */
  var DELIVERED = [
    { id: '2026', label: 'in 2026', n: 4463 },
    { id: '2025', label: 'in 2025', n: 3912 },
    { id: '2024', label: 'in 2024', n: 3187 },
    { id: 'all', label: 'all time', n: 14850 }
  ];

  return { DELIVERED: DELIVERED, TOTAL: '129 376', MAKE_LOGO_BASE: MAKE_LOGO_BASE, MAKE_LOGOS: MAKE_LOGOS, MAKES: MAKES, POPULAR: POPULAR, MODELS: MODELS, GALLERY_BASE: GALLERY_BASE, GALLERY: GALLERY, POPULAR_MAKES: POPULAR_MAKES, FEATURED_MAKES: FEATURED_MAKES, GENERATIONS: GENERATIONS, VEHICLE_TYPES: VEHICLE_TYPES, MORE_TYPES: MORE_TYPES, RECENT: RECENT, LOTS: LOTS, SECTIONS: SECTIONS };
})();
