// P12FD_ENTRY_MISS
// PS5 firmware 14.42 offsets, measured on retail 14.40.
// The kernel is shared with 14.42 and libkernel_web keeps its offsets.
// Pops are independently measured single gadgets. wk_mov_*, r8/r9 and rsp are
// derived at 4-byte stride in the pivot-side epilogue below 0x2acc47e, above the
// capture ret at 0x2acc45b; none of them is on the fast path.
//
// wk_pop_rsi_ret corrected: the epilogue is an ascending register table at 4-byte
// stride with base 0x2acc441 (r8@0x2acc461 = base+8*4, r9@0x2acc465 = base+9*4).
// rsi is index 6 -> 0x2acc459 (base + 0x18). The old 0xdaa was an early stub
// outside the table and does not terminate in c3, which starves the reclaim
// groom (ftB=0|clB=0). Full table for reference: rax 0x2acc441, rcx 0x2acc445,
// rdx 0x2acc449, rbx 0x2acc44d, rsp 0x2acc451, rbp 0x2acc455, rsi 0x2acc459,
// rdi 0x2acc45d. If the pivot ever misbehaves, 0x2acc451 is a plain pop rsp;ret
// alternative.
//
// Memory note: with rsi now valid the groom actually allocates, which can trip
// the "not enough free system memory" dialog. Tune FR_BUCKET_COUNT down (8 -> 5
// or 6) and/or scale the rsi bucket argument to ~60% of its current value, then
// reboot between runs. See releaseGroom() for the post-reclaim cleanup.
//#region 14.42
const OFFSETS = {
  firmware: '14.42',
  calibrated: true,

  wk_client_ap: 0x3265bd0,
  wk_client_font_property_changed: 0x2bc4,
  wk_function_ap: 0x315a570,
  wk_function_slot2: 0x7efd70,
  wk_fake_client_vtable: 0x3265948,
  wk_pivot: 0x2acc47e,
  wk_capture: 0x2bc4,                // c3
  wk_ret: 0x2bc4,                    // c3
  wk_pop_rax_ret: 0x2bc3,            // 58 c3
  wk_pop_rdi_ret: 0x26d19,           // 5f c3
  wk_pop_rsi_ret: 0x2acc459,         // 5e c3, epilogue slot 6 of 10 (was 0xdaa stub)
  wk_pop_rdx_ret: 0x90362,           // 5a c3
  wk_pop_rcx_ret: 0x49797,           // 59 c3
  wk_pop_r8_ret: 0x2acc461,          // 41 58 c3
  wk_pop_r9_ret: 0x2acc465,          // 41 59 c3
  wk_store_rax_ret: 0x413da,         // 48 89 07 c3
  wk_pop_rsp_ret: 0x2acc47e,         // pivot, rsp load
  wk_mov_rax_ptr_rdi: 0x2acc469,     // 48 8b 07 c3
  wk_mov_rdi_rax: 0x2acc46d,         // 48 89 c7 c3
  wk_mov_rdx_rax: 0x2acc471,         // 48 89 c2 c3
  wk_errno_got: 0x336a3c0,
  wk_strerror_got: 0x336a3e0,
  lk_errno: 0xf890,
  lk_close: 0x1c500,
  lk_umtx_op: 0x1d740,
  lk_notify: 0x49a0,
  lc_strerror: 0x0,

  // Tunables — geen offsets, maar handig om op één plek te hebben
  FR_BUCKET_COUNT: 5,                // was 8; 4 gaf te vaak no-observer-client
  RSI_BUCKET_SCALE: 0.6,             // 60% van de oude rsi-bucketwaarde
};
//#endregion
