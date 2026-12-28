// PS5 firmware 14.42 calibration.
// GOT_OFFSET is arithmetic, not a measurement: wk_errno_got (0x336a3c0) minus the
// errno slot bias 0x2950 = 0x3367a70. Slot offsets are relative to GOT_OFFSET.
// The four ARW keys are inert on the native (fr_*) path — start_exploit/scan is
// never entered from fontranges_main — but they are numeric so a stray read is
// deterministic.
//#region 14.42
const GEOMETRY = {
  firmware: '14.42',
  calibrated: true,

  FR_V_RVA: 0x3198de8,               // yields a 0x4000-aligned module base
  GOT_OFFSET: 0x3367a70,

  slot_setjmp: 0x3de0,
  slot_longjmp: 0x27b0,
  slot_mprotect: 0x33d0,
  mprotect_target: 0x1cb80,          // libkernel_web-relative

  // ARW seeds (old path only)
  early_string_index: 0,
  early_dash_index: 1,
  winner_anchor: 0,
  stage_bias_cells: 0,

  // fastMalloc region upper bound; 14.4x places buckets above the old 0x1010000000
  heap_ceiling: 0x1080000000,

  // module region for is_module_base
  module_lo: 0x800000000,
  module_hi: 0x900000000,
  module_align: 0x4000,
};
// alias: boot.fast.js may read either name
window.CALIBRATION = GEOMETRY;
//#endregion