// Default catalog for Abs0lut T00ls (customer-facing data only: name, copy, specs, retail price).
// Images are served by the API from /catalog (server/public/catalog); product photos live in
// /catalog/photos. `replaces` lists older seed product names, so an existing database is
// migrated in place (same id) instead of deleted and re-created. See seedCatalog() in db.js.

const CATALOG_VERSION = '2026-12-v2';

const COMPLIANCE =
    'Sold for authorized RF lab testing, education and security research only. ' +
    'Operating jamming or interference equipment outside a shielded lab or without written authorization is illegal in most countries, including Egypt. ' +
    'The buyer is solely responsible for legal compliance.';

const PRIVACY_NOTE =
    'Intended for protecting your own conversations in spaces you control. Respect local laws and the privacy of others.';

const categories = [
    { name: 'multi-tools', image: '/catalog/cat-multitools.svg' },
    { name: 'wireless & rf tools', image: '/catalog/cat-wireless.svg' },
    { name: 'signal & jamming hardware', image: '/catalog/cat-signal.svg' },
    { name: 'audio & privacy', image: '/catalog/photos/mini-speaker.jpg', replaces: 'expansion modules' }
];

const products = [
    {
        name: 'Abs0lut 0.1',
        price: 5690,
        stock: 10,
        category: 'multi-tools',
        image: '/catalog/photos/abs0lut-0-1.jpg',
        replaces: ['Flipper Zero + NRF Module'],
        tags: ['dual-rf', 'sub-ghz', '2.4ghz', 'infrared', 'oled', 'microsd', 'custom firmware'],
        description:
            'Our own compact Dual-RF multi-tool, running custom Abs0lut firmware. Explore Sub-GHz and 2.4 GHz radio, ' +
            'capture and replay infrared remotes, and save your captures and logs to MicroSD. All from a pocket-sized handheld with a crisp OLED screen. ' +
            'A great all-rounder for students, makers and security researchers learning wireless protocols on devices they own or are authorized to test.',
        specs: {
            'Radios': 'Dual-RF: Sub-GHz + 2.4 GHz',
            'Infrared': 'IR transceiver (learn, send and replay remotes)',
            'Display': 'OLED screen with on-device menus',
            'Storage': 'MicroSD card slot for captures and logs',
            'Firmware': 'Custom Abs0lut firmware, updatable',
            'Power': 'Rechargeable battery, USB Type-C charging',
            'Build': 'Custom protective enclosure',
            'Great for': 'Learning RF and IR protocols, IoT security labs, maker projects'
        }
    },
    {
        name: 'CYD Module',
        price: 5490,
        stock: 8,
        category: 'wireless & rf tools',
        image: '/catalog/photos/cyd-module.jpg',
        replaces: [],
        tags: ['touchscreen', 'multi-rf', 'sub-ghz', '2.4ghz', 'nfc', 'rfid', 'gps', 'infrared', 'field kit'],
        description:
            'An all-in-one Multi-RF field testing kit with a 2.8" touchscreen. It brings Sub-GHz, 2.4 GHz, NFC/RFID, GPS and infrared together on one board, ' +
            'so you can survey, read and log from a single device instead of carrying a bag of modules. Logs are written to MicroSD, and the rechargeable battery keeps it ready for work in the field.',
        specs: {
            'Display': '2.8" color touchscreen',
            'Radios': 'Sub-GHz + 2.4 GHz',
            'NFC / RFID': 'Read and analyze NFC / RFID tags',
            'GPS': 'Built-in GPS for location-tagged logs',
            'Infrared': 'IR transmit / receive',
            'Storage': 'MicroSD logging',
            'Power': 'Rechargeable battery',
            'Great for': 'Field surveys, wireless audits, RF and NFC coursework'
        }
    },
    {
        name: 'Bluetooth jam',
        price: 2590,
        stock: 15,
        category: 'signal & jamming hardware',
        image: '/catalog/photos/bluetooth-jam.jpg',
        replaces: ['BlueJam'],
        tags: ['bluetooth', 'ble', '2.4ghz', 'lab testing', 'portable'],
        description:
            'A compact 2.4 GHz / BLE wireless testing and signal management module. Use it to check how Bluetooth and BLE devices behave when the band gets busy, ' +
            'in shielded-lab resilience tests and wireless security coursework. It runs on a rechargeable battery with USB Type-C charging and comes in a protective 3D-printed enclosure. ' +
            COMPLIANCE,
        specs: {
            'Band': '2.4 GHz ISM (Bluetooth / BLE)',
            'Power': 'Rechargeable battery, USB Type-C charging',
            'Enclosure': 'Protective 3D-printed case',
            'Form factor': 'Compact and portable',
            'Intended use': 'Shielded-lab testing and education'
        }
    },
    {
        name: 'signals jam',
        price: 1390,
        stock: 20,
        category: 'signal & jamming hardware',
        image: '/catalog/photos/signals-jam.jpg',
        replaces: ['MicroJam'],
        tags: ['rf', 'signal generator', 'tester', 'tunable', 'pocket'],
        description:
            'A pocket-sized RF signal generator and tester module with tunable frequency adjustment. Generate a reference signal to check receivers, antennas and RF projects on your bench, ' +
            'then take it anywhere thanks to portable battery power. ' +
            COMPLIANCE,
        specs: {
            'Function': 'RF signal generator / tester',
            'Frequency': 'Tunable frequency adjustment',
            'Power': 'Portable battery power',
            'Form factor': 'Pocket-sized module',
            'Intended use': 'Bench testing, education and authorized lab work'
        }
    },
    {
        name: 'Microphone jam',
        price: 5490,
        stock: 6,
        category: 'audio & privacy',
        image: '/catalog/photos/microphone-jam.jpg',
        replaces: ['SignalJam'],
        tags: ['privacy', 'ultrasonic', 'anti-recording', 'acoustic', 'portable'],
        description:
            'A portable 25 kHz ultrasonic acoustic privacy blocker that helps protect your conversations from unauthorized audio recording. ' +
            'An array of ultrasonic emitters, inaudible to people, makes nearby microphones record noise. It is powered by a rechargeable lithium battery pack and built into a compact handheld enclosure, ' +
            'so it is easy to bring to meetings and private discussions. ' +
            PRIVACY_NOTE,
        specs: {
            'Technology': '25 kHz ultrasonic emitter array',
            'Purpose': 'Blocks unauthorized audio recording',
            'Audibility': 'Inaudible to the human ear',
            'Power': 'Rechargeable lithium battery pack',
            'Form factor': 'Compact handheld enclosure',
            'Great for': 'Meetings, interviews, private discussions'
        }
    },
    {
        name: 'Mini speaker',
        price: 1290,
        stock: 25,
        category: 'audio & privacy',
        image: '/catalog/photos/mini-speaker.jpg',
        replaces: [],
        tags: ['audio', 'speaker', 'class-d', 'portable', 'usb-c'],
        description:
            'A compact, portable digital audio speaker unit with clear Class-D amplification. It is small enough for a desk, a backpack or your next maker project. ' +
            'The rechargeable battery and USB Type-C charging keep the music going without hunting for cables.',
        specs: {
            'Amplifier': 'Digital Class-D amplification',
            'Sound': 'Clear, efficient audio from a compact driver',
            'Power': 'Rechargeable battery, USB Type-C charging',
            'Form factor': 'Compact and portable',
            'Great for': 'Desk audio, maker and IoT audio projects, on the go'
        }
    }
];

// Older seed products that are no longer sold. The one-time migration removes them, but only if
// they still carry these exact seed names (products an admin created are never touched).
const retired = ['Flipper Zero', 'RTL-SDR v4 Receiver Kit'];

module.exports = { CATALOG_VERSION, categories, products, retired, COMPLIANCE };
