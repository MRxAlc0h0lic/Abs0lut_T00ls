// Default catalog for Abs0lut T00ls.
// Images are served by the API from /catalog (server/public/catalog).

const COMPLIANCE =
    'Sold for authorized RF lab testing, education and security research only. ' +
    'Operating jamming or interference equipment outside a shielded lab or without written authorization is illegal in most countries, including Egypt. ' +
    'The buyer is solely responsible for legal compliance.';

const categories = [
    { name: 'wireless & rf tools', image: '/catalog/cat-wireless.svg' },
    { name: 'multi-tools', image: '/catalog/cat-multitools.svg' },
    { name: 'signal & jamming hardware', image: '/catalog/cat-signal.svg' },
    { name: 'expansion modules', image: '/catalog/cat-expansion.svg' }
];

const products = [
    {
        name: 'Flipper Zero',
        price: 11500,
        stock: 15,
        category: 'multi-tools',
        image: '/catalog/flipper-zero.svg',
        rating: 4.9,
        rating_count: 128,
        tags: ['sub-ghz', 'nfc', 'rfid', 'infrared', 'gpio', 'pentest'],
        description:
            'The portable multi-tool for pentesters and hardware hackers. Read, emulate and analyze Sub-GHz radio, 125 kHz RFID, NFC, infrared and iButton signals from a pocket-sized device with a built-in screen, GPIO header and open firmware.',
        specs: {
            'Processor': 'STM32WB55RG, Cortex-M4 64 MHz + Cortex-M0+ 32 MHz',
            'Sub-1 GHz radio': 'CC1101 transceiver, 300-928 MHz',
            'RFID / NFC': '125 kHz RFID and 13.56 MHz NFC',
            'Wireless': 'Bluetooth LE 5.4, infrared TX/RX',
            'Display': '1.4" monochrome LCD, 128 x 64',
            'Expansion': '18-pin GPIO header, 1-Wire (iButton), microSD slot',
            'Battery': '2000 mAh Li-Po, USB-C charging',
            'Firmware': 'Open source, supports community apps'
        }
    },
    {
        name: 'Flipper Zero + NRF Module',
        price: 13900,
        stock: 8,
        category: 'expansion modules',
        image: '/catalog/flipper-zero-nrf.svg',
        rating: 4.8,
        rating_count: 64,
        tags: ['bundle', 'nrf24', '2.4ghz', 'flipper zero', 'expansion'],
        description:
            'Flipper Zero bundled with an NRF24L01+ 2.4 GHz transceiver add-on board that plugs into the GPIO header. Adds 2.4 GHz protocol research and analysis capability to the Flipper for wireless peripheral and IoT security assessments on devices you are authorized to test.',
        specs: {
            'Bundle': 'Flipper Zero + NRF24L01+ GPIO add-on board',
            'Add-on radio': 'NRF24L01+ 2.4 GHz transceiver (external antenna)',
            'Connection': 'Direct to Flipper GPIO header, no soldering',
            'Flipper radios': 'Sub-1 GHz, NFC, 125 kHz RFID, BLE 5.4, IR',
            'Battery': '2000 mAh Li-Po (Flipper), USB-C charging',
            'In the box': 'Flipper Zero, NRF module, antenna, quick-start card'
        }
    },
    {
        name: 'BlueJam',
        price: 2450,
        stock: 22,
        category: 'signal & jamming hardware',
        image: '/catalog/bluejam.svg',
        rating: 4.5,
        rating_count: 31,
        tags: ['bluetooth', 'ble', '2.4ghz', 'lab testing', 'esp32'],
        description:
            'A compact ESP32-based 2.4 GHz test board for evaluating how Bluetooth and BLE devices behave under interference. Built for shielded-lab resilience testing and wireless security coursework. ' + COMPLIANCE,
        specs: {
            'Controller': 'ESP32 dual-core, 240 MHz',
            'Band': '2.4 GHz ISM (Bluetooth / BLE)',
            'Power': 'USB-C 5V or 3.7V Li-Po (not included)',
            'Form factor': 'Open PCB, 70 x 45 mm, SMA antenna',
            'Intended use': 'Shielded-lab testing and education'
        }
    },
    {
        name: 'MicroJam',
        price: 1650,
        stock: 30,
        category: 'signal & jamming hardware',
        image: '/catalog/microjam.svg',
        rating: 4.4,
        rating_count: 19,
        tags: ['pocket', 'usb', 'lab testing', 'compact'],
        description:
            'A pocket-sized USB interference test unit for classroom demos and RF-resilience experiments in a controlled, shielded environment. ' + COMPLIANCE,
        specs: {
            'Form factor': 'USB stick, 62 x 24 x 11 mm',
            'Power': 'USB-A, 5V',
            'Indicators': '3 status LEDs',
            'Housing': 'Anodized aluminium',
            'Intended use': 'Shielded-lab testing and education'
        }
    },
    {
        name: 'SignalJam',
        price: 4900,
        stock: 6,
        category: 'signal & jamming hardware',
        image: '/catalog/signaljam.svg',
        rating: 4.6,
        rating_count: 12,
        tags: ['multi-band', 'bench unit', 'lab testing', 'antenna array'],
        description:
            'A bench-top, multi-band interference test unit with four swappable antennas and a status display, designed for RF engineering labs and security training environments. ' + COMPLIANCE,
        specs: {
            'Antennas': '4 x SMA, swappable',
            'Display': 'Status LCD with per-band indicators',
            'Power': '12V DC adapter (included)',
            'Housing': 'Metal enclosure with cooling vents',
            'Intended use': 'Shielded-lab testing and training'
        }
    },
    {
        name: 'RTL-SDR v4 Receiver Kit',
        price: 2200,
        stock: 18,
        category: 'wireless & rf tools',
        image: '/catalog/rtl-sdr.svg',
        rating: 4.7,
        rating_count: 40,
        tags: ['sdr', 'receiver', 'spectrum', 'radio'],
        description:
            'Receive-only software-defined radio for exploring the RF spectrum: monitor sensors, aviation and amateur bands, and analyze signals alongside your Flipper Zero. A great first RF tool for students.',
        specs: {
            'Type': 'Receive-only USB SDR',
            'Frequency range': 'Approx. 0.5 - 1766 MHz',
            'Interface': 'USB-A',
            'Connector': 'SMA antenna input',
            'In the box': 'Receiver, telescopic antenna, mounting base'
        }
    }
];

module.exports = { categories, products, COMPLIANCE };
