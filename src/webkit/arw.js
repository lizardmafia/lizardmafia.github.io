//#region Constants
const ELNINO_SALT = (typeof window !== 'undefined' && Number(window.__ELNINO_SALT)) || 1;
const FACE_CARRIER_COUNT = 2000 + (ELNINO_SALT - 1) * 64;   // 2000 … 2384
const STREAM_PAIR_COUNT = 1700 + (ELNINO_SALT - 1) * 32;    // 1700 … 1892
const STRING_CHAR_COUNT = 60;
const HASH_TABLE_OFFSET = 28;
const HASH_TABLE_SIZE = 0x00400000;
const EARLY_STRING_INDEX = GEOMETRY.early_string_index;
const EARLY_DASH_INDEX = GEOMETRY.early_dash_index;
const WINNER_ANCHOR = GEOMETRY.winner_anchor;
const STAGE_BIAS_CELLS = GEOMETRY.stage_bias_cells;
const PAGE_SIZE = 0x4000;
const CHUNK_SIZE = 0x100000;
const MARKER_OFFSET = 40;
const FACE_REF_OFFSET = 0;
const PROPERTY_POINTER_OFFSET = 8;
const PROPERTY_TAG_OFFSET = 16;
const FAMILY_OFFSET = 24;
const RANGE_POINTER_OFFSET = 32;
const RANGE_CAPACITY_OFFSET = 40;
const RANGE_SIZE_OFFSET = 44;
const LOAD_BEHAVIOR_OFFSET = 64;
const SOURCE_POINTER_OFFSET = 72;
const SOURCE_CAPACITY_OFFSET = 80;
const SOURCE_SIZE_OFFSET = 84;
const TABLE_OFFSET = 88;
const OP_COUNT_OFFSET = 96;
const MAX_OP_OFFSET = 100;
const WRAPPER_OFFSET = 104;
const STATUS_OFFSET = 130;
const OVERRIDE_OFFSET = 135;
const ID_OFFSET = 168;
const PACK_NODE_A = 80;
const PACK_NODE_C = 104;
const PACK_NODE_V = 120;
const PACK_NODE_B = 136;
const PACK_REGION_END = 156;
const SPLIT_LEN = 16;
const SPLIT_FLAGS = 0x00100004;
const STAGE_MARKERS = [
  0x000a1101, 0x000a2202, 0x000a3303, 0x000a4404, 0x000a5505, 0x000a6606,
  0x000a7707, 0x000a8808, 0x000a9909, 0x000aaa0a, 0x000abb0b, 0x000acc0c,
];
const STAGE_MARKERS_2 = [
  0x000f4454, 0x000f7757, 0x000f6656, 0x000f1151, 0x000f2252, 0x000f3353,
  0x000f8858, 0x000f9959, 0x000faa5a, 0x000fbb5b, 0x000fcc5c, 0x000fdd5d,
];
const STAGE_NAMES = ['SV1','SC1','SA1','SV2','SC2','SA2','DV1','DC1','DA1','DV2','DC2','DA2'];
const BIT_BUFFER = new ArrayBuffer(8);
const BIT_U32 = new Uint32Array(BIT_BUFFER);
const BIT_F64 = new Float64Array(BIT_BUFFER);
const KEY_NONCE = (((Date.now() >>> 0) & 0x7ff) << 1) >>> 0;
const BASE0_LOW = 0x00000000;
const BASE0_HIGH = (0x00100000 + KEY_NONCE) >>> 0;
const HIT0_LOW = 0x00000000;
const HIT0_HIGH = (BASE0_HIGH + 1) >>> 0;
const BASE1_LOW = 0x00000000;
const BASE1_HIGH = 0x00400000;
const DASH = [
  float64_from_bits(BASE0_LOW, BASE0_HIGH),
  float64_from_bits(BASE1_LOW, BASE1_HIGH),
  0, 0,
  float64_from_bits(BASE0_LOW, BASE0_HIGH),
  float64_from_bits(BASE1_LOW, BASE1_HIGH),
  0, 0, 0, 0,
];
const FAKE_PROPERTIES = [float64_from_bits(0x00000100, 0x00100008), 0, 0, 0, 0, 0, 0, 0, 0, 0];
const BEACON_CAPACITY = 128;
const PROBE_SEND = typeof window !== 'undefined' && typeof window.PROBE_SEND === 'boolean'
  ? window.PROBE_SEND : false;

// … de rest van het bestand (vanaf //#region State) is identiek aan de originele arw.js …