/** A place shown on the map. */
export type MapOffice = {
  /** Shown in bold in the hover card, for example "Melbourne, Australia". */
  name: string;
  /** The lines under the name. */
  address?: string[];
  lat: number;
  lon: number;
};

/** The world, drawn as dots. 1 means land. The map is 190 dots wide and 74 dots tall. */
export const MAP_COLS = 190;
export const MAP_ROWS = 74;
/** The latitude of the top row, and how many degrees one dot covers. */
export const MAP_LAT_TOP = 83;
export const MAP_STEP = 360 / MAP_COLS;

/** One row per line, written in hex (4 dots per character) to keep this file small. */
const LAND_HEX = [
  '000000000001fff9fdfd8000000000000000000000000000',
  '00000000000fffdffffff80000f800800000e00000000000',
  '0000000000597efffffff80003a0000000000c0000000000',
  '000000032426483ffffff00000000000e0001fc000000000',
  '000000001000c0007ffff8000000000c000fff8000000000',
  '00000007727cf0003fffe000000000101a3fffffe0700000',
  '001e00007f0cffc02ffff000000e00083bffffffffffe000',
  '01ffffffdc0731e00fff800000ffe011dfffffffffffff7c',
  'f07ffffffffff0fc1ff8000003fffafffbfffffffffffffc',
  '31ffffffffffa3f01fc01f0007cfaffffffffffffffffffc',
  '04fffffffffe00680f8000001fbffffffffffffffffffffc',
  '00fefffffff80380070000003f3fffffffffffffffffd7c0',
  '007c07fffff803c800000000378ffffffffffffffffd8800',
  '000e00fffffc03fc0000000c0f2fffffffffffffff803800',
  '0040007fffffc3fe0000000c143ffffffffffffffe007000',
  '0000001ffffff7ff800000361fffffffffffffffff807000',
  '0000001ffffff7ff8000002f7fffffffffffffffffa00000',
  '0000000ffffffff0c0000001ffffffffffffffffffa00000',
  '00000007ffffffd8e0000007ffffffffffffffffff800000',
  '00000003fffffff800000003fffe1f9fffffffffff000000',
  '00000003ffffffe800000003edfc0f3ffffffffffe300000',
  '00000007ffffffc00000003f867c071ffffffffff0600000',
  '00000007ffffff000000003e11f7ffdfffffffffe0400000',
  '00000003fffffe000000003e0127ff9ffffffff860400000',
  '00000001fffffe0000000008f802bffffffffffe21800000',
  '00000001fffffc000000000ff800bffffffffffc07000000',
  '000000007ffff8000000003ffc207ffffffffffe18000000',
  '000000001ffff0000000003fff3ffffffffffffe00000000',
  '000000000ff810000000007fffffff3ffffffffe00000000',
  '0000000017f01800000000ffffffbf9ffffffffe00000000',
  '0000000003f00800000001ffffff9fc93ffffffc00000000',
  '0000000001e00000000003ffffffdffc1ffffffa00000000',
  '0000000001f08400000003ffffffeffc0ff8ff4000000000',
  '0000000001f180c0000003ffffffe7f807f0fe8000000000',
  '00000000007f0000000003ffffffe7f003e07e0100000000',
  '0000000000036000000003fffffff3e003801f0200000000',
  '000000000001e000000003fffffffb0003801f8100000000',
  '0000000000006000000003fffffffc000180178000000000',
  '00000000000021fe000001ffffffffc00180020000000000',
  '0000000000000bff000000ffffffff8000401000c0000000',
  '00000000000003ff8000007fffffff800040080800000000',
  '00000000000003fff00000002fffff0000002c1800000000',
  '00000000000003fff00000000ffffe000000143800000000',
  '00000000000007fff00000000ffffc000000187ba0000000',
  '0000000000000ffffe0000000ffff80000000c7b0c000000',
  '00000000000007ffffc000000ffff0000000063315c00000',
  '0000000000000ffffff0000007fff0000000020201f00000',
  '00000000000007fffff8000003fff000000001c000f80000',
  '00000000000007fffff0000003fff0000000000040680000',
  '00000000000003fffff0000003fff0000000000000000800',
  '00000000000003ffffe0000003fff000000000000e200000',
  '00000000000001ffffc0000007fff080000000007e200000',
  '00000000000000ffffc0000007fff38000000000ff300104',
  '000000000000003fffc0000007ffc38000000001fff00000',
  '000000000000003fffc0000003ff838000000003fff80000',
  '000000000000003fff80000001ffc3000000001ffffc0000',
  '000000000000003ffe00000001ffc3000000001ffffe0000',
  '000000000000003ff800000001ff00000000001fffff0000',
  '000000000000003ff800000001ff00000000001fffff0000',
  '000000000000007ff800000000fe00000000000fffff0000',
  '000000000000007ff0000000007e00000000000fefff0000',
  '000000000000007fe0000000007800000000000f02fe0000',
  '000000000000007f80000000000000000000000000fc0020',
  '00000000000000ff800000000000000000000000007c0010',
  '00000000000000fc00000000000000000000000000000010',
  '00000000000000fc00000000000000000000000000180010',
  '000000000000007800000000000000000000000000080040',
  '00000000000000f000000000000000000000000000000180',
  '00000000000001f000000000000000000000000000000000',
  '00000000000001f000000000000000000000000000000000',
  '00000000000001e000000000000000000000000000000000',
  '00000000000000c000000000000000000000000000000000',
  '000000000000007000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000',
];

/** Land as a flat list: land[y * MAP_COLS + x] is 1 when that dot is land. */
export const LAND: Uint8Array = (() => {
  const out = new Uint8Array(MAP_COLS * MAP_ROWS);
  LAND_HEX.forEach((row, y) => {
    for (let x = 0; x < MAP_COLS; x++) {
      out[y * MAP_COLS + x] = (parseInt(row[x >> 2], 16) >> (3 - (x & 3))) & 1;
    }
  });
  return out;
})();

/** Sample offices, used when you pass none. Replace them with your own. */
export const DEFAULT_OFFICES: MapOffice[] = [
  {name: 'San Francisco, USA', address: ['500 Howard Street', 'San Francisco CA 94105'], lat: 37.77, lon: -122.42},
  {name: 'Los Angeles, USA', address: ['350 S Grand Avenue', 'Los Angeles CA 90071'], lat: 34.05, lon: -118.24},
  {name: 'Toronto, Canada', address: ['100 King Street W', 'Toronto ON M5X 1A9'], lat: 43.65, lon: -79.38},
  {name: 'Washington DC, USA', address: ['1200 K Street NW', 'Washington DC 20005'], lat: 38.9, lon: -77.04},
  {name: 'Mexico City, Mexico', address: ['Paseo de la Reforma 250', '06600 CDMX'], lat: 19.43, lon: -99.13},
  {name: 'São Paulo, Brazil', address: ['Avenida Paulista 1374', '01310-100 São Paulo'], lat: -23.55, lon: -46.63},
  {name: 'Buenos Aires, Argentina', address: ['Av. Corrientes 800', 'C1043 Buenos Aires'], lat: -34.6, lon: -58.38},
  {name: 'London, UK', address: ['1 Poultry', 'London EC2R 8EJ'], lat: 51.51, lon: -0.12},
  {name: 'Madrid, Spain', address: ['Paseo de la Castellana 81', '28046 Madrid'], lat: 40.42, lon: -3.7},
  {name: 'Berlin, Germany', address: ['Friedrichstraße 68', '10117 Berlin'], lat: 52.52, lon: 13.4},
  {name: 'Milan, Italy', address: ['Via Torino 21', '20123 Milano'], lat: 45.46, lon: 9.19},
  {name: 'Istanbul, Türkiye', address: ['Büyükdere Caddesi 185', '34394 Şişli'], lat: 41.06, lon: 28.99},
  {name: 'Moscow, Russia', address: ['Tverskaya Street 16', '125009 Moscow'], lat: 55.76, lon: 37.62},
  {name: 'Cairo, Egypt', address: ['Corniche El Nile 1', 'Cairo 11511'], lat: 30.04, lon: 31.24},
  {name: 'Lagos, Nigeria', address: ['Adeola Odeku Street', 'Victoria Island, Lagos'], lat: 6.43, lon: 3.42},
  {name: 'Nairobi, Kenya', address: ['Waiyaki Way 14', 'Nairobi 00100'], lat: -1.29, lon: 36.82},
  {name: 'Johannesburg, South Africa', address: ['11 Alice Lane', 'Sandton 2196'], lat: -26.1, lon: 28.05},
  {name: 'Dubai, UAE', address: ['Sheikh Zayed Road', 'Dubai'], lat: 25.2, lon: 55.27},
  {name: 'Mumbai, India', address: ['Bandra Kurla Complex', 'Mumbai 400051'], lat: 19.07, lon: 72.87},
  {name: 'Bengaluru, India', address: ['MG Road 22', 'Bengaluru 560001'], lat: 12.97, lon: 77.59},
  {name: 'Singapore', address: ['8 Marina Boulevard', 'Singapore 018981'], lat: 1.28, lon: 103.85},
  {name: 'Hong Kong', address: ['88 Queensway', 'Admiralty'], lat: 22.28, lon: 114.16},
  {name: 'Shanghai, China', address: ['100 Century Avenue', 'Pudong 200120'], lat: 31.23, lon: 121.47},
  {name: 'Seoul, South Korea', address: ['152 Teheran-ro', 'Gangnam-gu, Seoul'], lat: 37.5, lon: 127.03},
  {name: 'Tokyo, Japan', address: ['1-1 Marunouchi', 'Chiyoda-ku, Tokyo'], lat: 35.68, lon: 139.76},
  {name: 'Sydney, Australia', address: ['1 Martin Place', 'Sydney NSW 2000'], lat: -33.87, lon: 151.21},
  {name: 'Melbourne, Australia', address: ['100 Smith Street', 'Collingwood VIC 3066 AU'], lat: -37.8, lon: 144.96},
  {name: 'Auckland, New Zealand', address: ['12 Queen Street', 'Auckland 1010'], lat: -36.85, lon: 174.76},
];